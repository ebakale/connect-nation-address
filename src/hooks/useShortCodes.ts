// Short codes for addresses known by their full code. Codes asked for in the
// same moment (a list of addresses, each showing its own) go in one request;
// codes never change, so answers are kept for the session.
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const known = new Map<string, string | null>();
const pending = new Map<string, Promise<void>>();
let queue: string[] = [];
let flush: Promise<void> | null = null;

function request(uacs: string[]): Promise<void> {
  queue.push(...uacs);
  if (!flush) {
    flush = new Promise<void>((resolve) => setTimeout(resolve, 0)).then(async () => {
      const batch = Array.from(new Set(queue));
      queue = [];
      flush = null;
      for (let i = 0; i < batch.length; i += 500) {
        const part = batch.slice(i, i + 500);
        const { data, error } = await supabase.rpc('address_short_codes_for', { p_uacs: part });
        if (error) continue; // shown without a short code; asked again next time
        const found = new Map((data ?? []).map((r) => [r.uac, r.short_code]));
        for (const u of part) known.set(u, found.get(u) ?? null);
      }
    });
  }
  const p = flush.finally(() => uacs.forEach((u) => pending.delete(u)));
  uacs.forEach((u) => pending.set(u, p));
  return p;
}

const norm = (u: string) => u.trim().toUpperCase();

/** The short code of each full code that has one; missing until loaded */
export function useShortCodes(uacs: readonly (string | null | undefined)[]): Record<string, string> {
  const wanted = Array.from(new Set(uacs.filter((u): u is string => !!u && !!u.trim()).map(norm)));
  const key = wanted.join('|');
  const [, setVersion] = useState(0);

  useEffect(() => {
    if (!key) return;
    const all = key.split('|');
    const missing = all.filter((u) => !known.has(u) && !pending.has(u));
    const waits = all.map((u) => pending.get(u)).filter((p): p is Promise<void> => !!p);
    if (missing.length) waits.push(request(missing));
    if (!waits.length) return;
    let live = true;
    Promise.all(waits).then(() => live && setVersion((v) => v + 1));
    return () => { live = false; };
  }, [key]);

  const out: Record<string, string> = {};
  for (const u of wanted) {
    const c = known.get(u);
    if (c) out[u] = c;
  }
  return out;
}

/** The short code of one address: the one it carries, else looked up */
export function useShortCode(uac: string | null | undefined, carried?: string | null): string | null {
  const looked = useShortCodes(carried ? [] : [uac]);
  if (carried) return carried;
  return uac ? looked[norm(uac)] ?? null : null;
}
