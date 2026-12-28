// How long units take to reach an emergency.
import type { Json } from '@/integrations/supabase/types';
import { stepsOf } from './unitStatus';

interface Attended {
  status: string;
  assigned_units?: string[] | null;
  unit_progress?: Json | null;
  dispatched_at?: string | null;
  responded_at?: string | null;
}

/**
 * Minutes from the first unit being sent to this unit's arrival; null when it is
 * not known. Incidents from before each unit had its own steps have one arrival,
 * which is the unit's if it went alone.
 */
export const arrivalMinutes = (incident: Attended, unitCode: string): number | null => {
  const alone = (incident.assigned_units ?? []).length === 1;
  const arrived = stepsOf(incident, unitCode).on_scene ?? (alone ? incident.responded_at : null);
  if (!arrived || !incident.dispatched_at) return null;
  const minutes = (new Date(arrived).getTime() - new Date(incident.dispatched_at).getTime()) / 60_000;
  return minutes >= 0 ? minutes : null;
};

/** The middle value, to one decimal; null without any */
export const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return Math.round(value * 10) / 10;
};
