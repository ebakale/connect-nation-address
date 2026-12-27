// What a caller said, how to reach them and where they are: emergency reports
// store these only encrypted, and police staff read them through the
// decrypt-incident-data function, which checks their role and logs each read.
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface IncidentSensitiveData {
  message: string | null;
  contact_info: string | null;
  /** The caller's account name, for reports sent from the app */
  reporter_name?: string | null;
  reporter_email?: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
}


// Each incident is read (and logged) once per session, not on every refresh
const cache = new Map<string, IncidentSensitiveData>();
const inFlight = new Set<string>();
const listeners = new Set<() => void>();
const BATCH = 100;

async function load(ids: string[]): Promise<void> {
  for (let start = 0; start < ids.length; start += BATCH) {
    const batch = ids.slice(start, start + BATCH);
    batch.forEach((id) => inFlight.add(id));
    try {
      const { data, error } = await supabase.functions.invoke('decrypt-incident-data', { body: { incidentIds: batch } });
      if (error) throw error;
      const incidents = (data?.incidents ?? {}) as Record<string, IncidentSensitiveData>;
      Object.entries(incidents).forEach(([id, value]) => cache.set(id, value));
    } catch (error) {
      console.error('Could not read incident details:', error);
    } finally {
      batch.forEach((id) => inFlight.delete(id));
      listeners.forEach((notify) => notify());
    }
  }
}

/**
 * The readable details of these incidents, by id, as they arrive. Use it where
 * someone opens an incident, not for whole lists: every read is logged.
 * Screens may load incidents without the encrypted columns, so the function is
 * always asked.
 */
export function useIncidentSensitiveData(incidents: readonly { id: string }[]): Record<string, IncidentSensitiveData> {
  const [, setVersion] = useState(0);
  const key = incidents.map((i) => i.id).join(',');

  // Refresh whenever any read finishes, including one another screen started
  useEffect(() => {
    const notify = () => setVersion((v) => v + 1);
    listeners.add(notify);
    return () => { listeners.delete(notify); };
  }, []);

  useEffect(() => {
    const missing = key ? key.split(',').filter((id) => !cache.has(id) && !inFlight.has(id)) : [];
    if (missing.length > 0) void load(missing);
  }, [key]);

  const result: Record<string, IncidentSensitiveData> = {};
  incidents.forEach((i) => {
    const value = cache.get(i.id);
    if (value) result[i.id] = value;
  });
  return result;
}
