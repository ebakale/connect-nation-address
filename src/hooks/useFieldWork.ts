// Drives field mode: the day's list, kept on the phone, and the updates made
// on it, sent as soon as there is a connection (storage and sending:
// src/lib/fieldQueue.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  loadFieldWork, loadOutbox, loadSnapshot, saveOutbox, saveSnapshot, sendOutbox, withPending,
  type FieldAction, type FieldKind, type FieldSnapshot,
} from '@/lib/fieldQueue';

/** While online, waiting updates are retried and the list reloaded this often */
const REFRESH_MS = 30_000;

const useOnline = () => {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
};

export type NewFieldAction = Omit<FieldAction, 'id' | 'at'>;

export const useFieldWork = (userId: string | undefined, roleKinds: FieldKind[] | null) => {
  const online = useOnline();
  const [snapshot, setSnapshot] = useState<FieldSnapshot | null>(() => (userId ? loadSnapshot(userId) : null));
  const [outbox, setOutbox] = useState<FieldAction[]>(() => (userId ? loadOutbox(userId) : []));
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const sending = useRef(false);

  // Without a connection the roles may not load: use the kinds of work last loaded
  const kinds = useMemo(
    () => (roleKinds && roleKinds.length > 0 ? roleKinds : snapshot?.kinds ?? []),
    [roleKinds, snapshot?.kinds],
  );
  const kindsKey = kinds.join(',');

  useEffect(() => {
    if (!userId) return;
    setSnapshot(loadSnapshot(userId));
    setOutbox(loadOutbox(userId));
  }, [userId]);

  const keepOutbox = useCallback((next: FieldAction[]) => {
    if (!userId) return;
    saveOutbox(userId, next);
    setOutbox(next);
  }, [userId]);

  const reload = useCallback(async () => {
    if (!userId || kinds.length === 0 || !navigator.onLine) return;
    setLoading(true);
    try {
      const fresh = await loadFieldWork(userId, kinds);
      saveSnapshot(userId, fresh);
      setSnapshot(fresh);
      setLoadFailed(false);
    } catch {
      // Keep showing the list saved on the phone
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
    // kindsKey stands for kinds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, kindsKey]);

  /** Sends what is waiting, then reloads the list if anything went through */
  const send = useCallback(async () => {
    if (!userId || sending.current || !navigator.onLine) return;
    const waiting = loadOutbox(userId);
    if (!waiting.some((a) => !a.problem)) return;
    sending.current = true;
    try {
      const left = await sendOutbox(userId, waiting, keepOutbox);
      if (left.length < waiting.length) await reload();
    } finally {
      sending.current = false;
    }
  }, [userId, keepOutbox, reload]);

  // Load on opening, and send and reload whenever the connection comes back
  useEffect(() => {
    if (!online) return;
    void send().then(reload);
    const timer = window.setInterval(() => void send().then(reload), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [online, send, reload]);

  /** Saves an update on the phone first, then tries to send it */
  const act = useCallback((action: NewFieldAction) => {
    if (!userId) return;
    const full: FieldAction = { ...action, id: crypto.randomUUID(), at: new Date().toISOString() };
    keepOutbox([...loadOutbox(userId), full]);
    void send();
  }, [userId, keepOutbox, send]);

  /** Drops an update the server refused, once the person has seen it */
  const dismiss = useCallback((actionId: string) => {
    if (!userId) return;
    keepOutbox(loadOutbox(userId).filter((a) => a.id !== actionId));
  }, [userId, keepOutbox]);

  const items = useMemo(() => withPending(snapshot?.items ?? [], outbox), [snapshot, outbox]);

  return {
    online,
    kinds,
    items,
    unit: snapshot?.unit ?? null,
    savedAt: snapshot?.savedAt ?? null,
    waiting: outbox.filter((a) => !a.problem),
    problems: outbox.filter((a) => a.problem),
    loading: loading && !snapshot,
    loadFailed: loadFailed && !snapshot,
    act,
    dismiss,
    reload,
  };
};
