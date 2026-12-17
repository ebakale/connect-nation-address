// Addresses a field agent captures without a connection. The request, its GPS
// position and its photo are kept on the phone (IndexedDB, src/lib/offlineStorage.ts)
// and sent as soon as the connection is back. Each request keeps the id it got on
// the phone, so one sent twice (the phone lost the answer) is not created twice.
import { supabase } from '@/integrations/supabase/client';
import { offlineStorage, type OfflineAddress } from '@/lib/offlineStorage';
import { registerOfflineSyncHandler } from '@/hooks/useOffline';

export interface CaptureInput {
  country: string;
  region: string;
  city: string;
  street: string | null;
  neighbourhood: string | null;
  landmark: string | null;
  building: string | null;
  address_type: string;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
}

/** True when the error means "no connection", not a refusal by the server. */
export const isNetworkError = (error: unknown): boolean => {
  if (!navigator.onLine) return true;
  const message = String((error as { message?: string })?.message ?? error ?? '');
  return error instanceof TypeError || /failed to fetch|network|load failed|fetch failed/i.test(message);
};

const readAsDataUrl = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => (await fetch(dataUrl)).blob();

const listeners = new Set<() => void>();
/** Called whenever the queue changes (a capture saved or sent). */
export const onCaptureQueueChange = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};
const changed = () => listeners.forEach((fn) => fn());

/** Keep a capture on the phone until it can be sent. */
export const queueCapture = async (userId: string, input: CaptureInput, photo: File | null): Promise<OfflineAddress> => {
  const entry: OfflineAddress = {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    synced: false,
    sync_retry_count: 0,
    last_sync_attempt: null,
    user_id: userId,
    country: input.country,
    region: input.region,
    city: input.city,
    street: input.street,
    neighbourhood: input.neighbourhood,
    landmark: input.landmark,
    building: input.building ?? undefined,
    address_type: input.address_type,
    latitude: input.latitude ?? NaN,
    longitude: input.longitude ?? NaN,
    description: input.description ?? undefined,
    photo_data: photo ? await readAsDataUrl(photo) : undefined,
  };
  await offlineStorage.saveAddress(entry);
  changed();
  return entry;
};

/** Captures of this user still waiting on the phone. */
export const waitingCaptures = async (userId?: string): Promise<OfflineAddress[]> => {
  try {
    return (await offlineStorage.getUnsyncedAddresses()).filter((a) => !userId || a.user_id === userId);
  } catch {
    return [];
  }
};

const sendOne = async (entry: OfflineAddress): Promise<void> => {
  let photoUrl: string | null = null;
  if (entry.photo_data) {
    const blob = await dataUrlToBlob(entry.photo_data);
    const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    // The same name on every try: a photo already sent is replaced, not added again
    const path = `${entry.user_id}/${entry.id}.${ext}`;
    const { error } = await supabase.storage.from('address-photos').upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) throw error;
    photoUrl = supabase.storage.from('address-photos').getPublicUrl(path).data.publicUrl;
  }
  const num = (n: number) => (Number.isFinite(n) ? n : null);
  const { error } = await supabase.from('address_requests').insert({
    id: entry.id,
    requester_id: entry.user_id,
    country: entry.country,
    region: entry.region,
    city: entry.city,
    street: entry.street,
    neighbourhood: entry.neighbourhood ?? null,
    landmark: entry.landmark ?? null,
    building: entry.building || null,
    address_type: entry.address_type,
    latitude: num(entry.latitude),
    longitude: num(entry.longitude),
    photo_url: photoUrl,
    description: entry.description || null,
    status: 'pending',
    justification: `Field agent address capture (captured without a connection on ${entry.created_at})`,
    request_type: 'create_address',
    claimant_type: 'field_agent',
  });
  // 23505: this request was already sent and only the answer was lost
  if (error && error.code !== '23505') throw error;
};

let running: Promise<number> | null = null;

/** Send every capture waiting on the phone. Returns how many were sent. */
export const sendWaitingCaptures = (): Promise<number> => {
  if (running) return running;
  running = (async () => {
    if (!navigator.onLine) return 0;
    let sent = 0;
    for (const entry of await waitingCaptures()) {
      try {
        await sendOne(entry);
        await offlineStorage.markAddressSynced(entry.id);
        sent++;
      } catch (error) {
        await offlineStorage.saveAddress({
          ...entry,
          last_sync_attempt: new Date().toISOString(),
          sync_retry_count: (entry.sync_retry_count ?? 0) + 1,
        });
        if (isNetworkError(error)) break; // the connection went again: try later
      }
    }
    if (sent) changed();
    return sent;
  })().finally(() => { running = null; });
  return running;
};

// Sent when the app comes back online (src/hooks/useOffline.tsx)
registerOfflineSyncHandler(async () => { await sendWaitingCaptures(); });
