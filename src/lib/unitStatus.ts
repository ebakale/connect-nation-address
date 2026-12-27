// A unit's status, position and steps with an incident.
//
// Units change their own status and position; the steps of an incident (on the
// way, at the scene, finished) go through unit_step(), which records the time
// and keeps the unit's and the incident's status right (migration 20270112120000).
import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';

type UnitChanges = Database['public']['Tables']['emergency_units']['Update'];

/**
 * Saves changes to a unit. The database skips a change it does not allow
 * without an error, so nothing changed counts as a failure here.
 */
export const updateUnit = async (unitId: string, changes: UnitChanges) => {
  const { data, error } = await supabase.from('emergency_units').update(changes).eq('id', unitId).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('The unit was not changed');
};

/** What a person sets by hand; the rest follows the unit's incidents */
export const MANUAL_UNIT_STATUSES = ['available', 'busy', 'out_of_service', 'off_duty'] as const;

/** Statuses of units that cannot be sent */
export const OUT_OF_SERVICE = ['offline', 'unavailable', 'out_of_service', 'maintenance', 'off_duty'];

export const UNIT_STEPS = ['responding', 'on_scene', 'resolved'] as const;
export type UnitStep = (typeof UNIT_STEPS)[number];
/** Where a unit is with an incident: sent, or the last step it took */
export type UnitStage = 'dispatched' | UnitStep;

interface Incident {
  status: string;
  assigned_units?: string[] | null;
  unit_progress?: Json | null;
}

/** When a unit took each step */
export const stepsOf = (incident: Incident, unitCode: string): Partial<Record<UnitStep, string>> =>
  (incident.unit_progress as Record<string, Partial<Record<UnitStep, string>>> | null | undefined)?.[unitCode] ?? {};

export const stageOf = (incident: Incident, unitCode: string): UnitStage => {
  if (['resolved', 'closed'].includes(incident.status)) return 'resolved';
  const steps = stepsOf(incident, unitCode);
  const last = [...UNIT_STEPS].reverse().find((step) => steps[step]);
  if (last) return last;
  // The only unit on it: a status set for the whole incident is its own
  const alone = (incident.assigned_units ?? []).length <= 1;
  return alone && (incident.status === 'responding' || incident.status === 'on_scene') ? incident.status : 'dispatched';
};

/** The one thing to do next, or null when finished */
export const nextStep = (stage: string): UnitStep | null =>
  stage === 'resolved' || stage === 'closed' ? null
    : stage === 'on_scene' ? 'resolved'
    : stage === 'responding' ? 'on_scene'
    : 'responding';

/** Tells whoever reported the incident that its status changed; the step itself is already saved */
export const tellReporter = async (incidentId: string, before: string, after: string) => {
  if (before === after) return;
  try {
    const { error } = await supabase.functions.invoke('police-incident-actions', {
      body: { action: 'notifyStatus', incidentId, data: { oldStatus: before } },
    });
    if (error) throw error;
  } catch (error) {
    console.error('The reporter was not told:', error);
  }
};

/** Records a unit's step. Null when the incident no longer belongs to the unit. */
export const takeStep = async (incidentId: string, unitCode: string, step: UnitStep, note?: string) => {
  const { data, error } = await supabase.rpc('unit_step', {
    p_incident: incidentId, p_unit: unitCode, p_step: step, p_note: note ?? null,
  });
  if (error) throw error;
  const result = data?.[0];
  if (!result) throw new Error('No confirmation');
  if (!result.applied) return null;
  void tellReporter(incidentId, result.previous_status, result.incident_status);
  return result.incident_status;
};
