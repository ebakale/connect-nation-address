// Shifts of emergency staff. While a staff page is open it gives a sign of life
// every minute; signing out ends the shift. Someone silent for 5 minutes counts
// as off duty (migration 20270110120000).
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const BEAT_MS = 60_000;
let onDuty = false;

/** Opens the person's shift or keeps it alive; null for people without one */
export const heartbeat = async () => {
  const { data, error } = await supabase.rpc('duty_heartbeat');
  if (error) throw error;
  const shift = data?.[0] ?? null;
  onDuty = !!shift;
  return shift;
};

/** Ends the shift, without holding up signing out when there is no connection */
export const endDuty = async () => {
  if (!onDuty) return;
  onDuty = false;
  await Promise.race([
    Promise.resolve(supabase.rpc('end_duty')).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 2_000)),
  ]);
};

/** Keeps the shift alive while the page is open */
export const useDutyHeartbeat = (enabled: boolean) => {
  useEffect(() => {
    if (!enabled) return;
    const beat = () => { heartbeat().catch((error) => console.error('Sign of life not sent:', error)); };
    beat();
    const timer = window.setInterval(beat, BEAT_MS);
    // A sleeping tab catches up as soon as it is looked at again
    const onVisible = () => { if (document.visibilityState === 'visible') beat(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled]);
};
