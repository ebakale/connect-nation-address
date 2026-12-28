// Sending units to an incident: assigns them, warns their crews, and makes the
// incident the sender's. Which units to suggest is decided here too.
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { functionErrorMessage } from '@/lib/functionError';
import { serviceOf, servicesFor, sortUnitsFor, type EmergencyService } from '@/lib/emergencyServices';
import { samePlace } from '@/lib/places';

export interface DispatchableUnit {
  id: string;
  unit_code: string;
  unit_name: string;
  unit_type: string;
  service: string | null;
  status: string;
  coverage_city: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  /** Who is in it, when it was read: an empty list has nobody to warn */
  emergency_unit_members?: { officer_id: string }[] | null;
}

export interface DispatchIncident {
  id: string;
  emergency_type: string;
  status: string;
  city?: string | null;
  location_latitude?: number | null;
  location_longitude?: number | null;
  assigned_units?: string[] | null;
  backup_requested?: boolean | null;
  backup_request_status?: string | null;
  backup_service?: string | null;
}

/** The service whose backup was approved and still has to be sent */
export const backupToSend = (i: Pick<DispatchIncident, 'backup_requested' | 'backup_request_status' | 'backup_service'>) =>
  (i.backup_requested && i.backup_request_status === 'approved' ? serviceOf({ service: i.backup_service ?? 'police' }) : null);

/** Backup asked for, or approved and not sent yet: every dispatcher of the area sees it, whoever has the case */
export const backupIsOpen = (i: Pick<DispatchIncident, 'backup_requested' | 'backup_request_status'>) =>
  !!i.backup_requested && ['pending', 'acknowledged', 'escalated', 'approved'].includes(i.backup_request_status ?? 'pending');

/** Straight-line kilometres from a unit to the incident; null when either position is unknown */
export const distanceKm = (unit: DispatchableUnit, incident: DispatchIncident): number | null => {
  const [a, b, c, d] = [unit.location_latitude, unit.location_longitude, incident.location_latitude, incident.location_longitude];
  if (a == null || b == null || c == null || d == null) return null;
  const rad = Math.PI / 180;
  const h = Math.sin(((c - a) * rad) / 2) ** 2
    + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/**
 * The free units for an incident, best first: the services it calls for, then
 * the nearest. `suggested` holds one unit for each service it still needs, and
 * `missing` the needed services with no free unit. Approved backup comes first.
 */
export const unitsFor = (incident: DispatchIncident, units: DispatchableUnit[], everywhere: boolean) => {
  const sent = incident.assigned_units ?? [];
  const isSent = (u: DispatchableUnit) => sent.includes(u.unit_code) || sent.includes(u.id);
  const near = (u: DispatchableUnit) => distanceKm(u, incident) ?? Infinity;
  const free = units
    .filter((u) => u.status === 'available' && !isSent(u))
    .filter((u) => everywhere || !incident.city || samePlace(u.coverage_city, incident.city))
    .sort((a, b) => (near(a) === near(b) ? 0 : near(a) - near(b)));
  const backup = backupToSend(incident);
  const sorted = sortUnitsFor(free, incident.emergency_type);
  const choices = backup ? [...sorted.filter((u) => serviceOf(u) === backup), ...sorted.filter((u) => serviceOf(u) !== backup)] : sorted;

  const attending = units.filter(isSent).map(serviceOf);
  const needed = backup ? [backup] : servicesFor(incident.emergency_type).filter((s) => !attending.includes(s));
  const suggested: string[] = [];
  const missing: EmergencyService[] = [];
  for (const service of needed) {
    const best = choices.find((u) => serviceOf(u) === service);
    if (best) suggested.push(best.unit_code); else missing.push(service);
  }
  return { choices, suggested, missing };
};

/** A unit that was sent but whose crew heard nothing in the app: call them by radio */
export interface NotWarned {
  unitCode: string;
  /** 'noCrew': nobody belongs to the unit in ConEG; 'failed': the notice could not be sent */
  reason: 'noCrew' | 'failed';
  detail?: string;
}

const warnCrew = async (incidentId: string, unitCode: string): Promise<NotWarned | null> => {
  const { data, error } = await supabase.functions.invoke('notify-unit-assignment', { body: { incidentId, unitCode } });
  if (error) {
    const detail = (await functionErrorMessage(error)) ?? undefined;
    console.error('Crew not warned:', unitCode, detail ?? error);
    return { unitCode, reason: 'failed', detail };
  }
  if (data?.recipients !== 0) return null;
  return data.crew > 0 ? { unitCode, reason: 'failed', detail: data.problem } : { unitCode, reason: 'noCrew' };
};

/** Tells the dispatcher which crews to call, and why the app did not reach them */
export const showNotWarned = (list: NotWarned[], t: TFunction) => {
  for (const reason of ['noCrew', 'failed'] as const) {
    const some = list.filter((n) => n.reason === reason);
    if (some.length === 0) continue;
    const detail = [...new Set(some.map((n) => n.detail).filter(Boolean))].join(' · ');
    toast.warning(t(reason === 'noCrew' ? 'emergency:dispatchUnits.noCrewSent' : 'emergency:dispatchUnits.useRadio', { units: some.map((n) => n.unitCode).join(', ') }), {
      duration: 15_000, description: detail || undefined,
    });
  }
};

/** Sends the units. Returns those whose crew could not be warned in the app. */
export const sendUnits = async (
  incidentId: string, units: Pick<DispatchableUnit, 'unit_code' | 'unit_name'>[], senderId: string | undefined,
): Promise<NotWarned[]> => {
  // Read again: someone else may have sent a unit meanwhile
  const { data: now, error: readError } = await supabase
    .from('emergency_incidents').select('assigned_units, status').eq('id', incidentId).single();
  if (readError) throw readError;
  const codes = units.map((u) => u.unit_code);

  const { error } = await supabase.functions.invoke('police-incident-actions', {
    body: {
      action: 'assignUnits',
      incidentId,
      data: {
        units: [...new Set([...(now.assigned_units ?? []), ...codes])],
        unitCode: codes.join(', '),
        unitName: units.map((u) => u.unit_name).join(', '),
      },
    },
  });
  if (error) throw new Error((await functionErrorMessage(error)) ?? undefined);

  // The units are on their way: what follows must not read as "not sent"
  if (senderId) {
    const { error: ownerError } = await supabase.from('emergency_incidents').update({
      assigned_operator_id: senderId,
      ...(now.status === 'reported' ? { status: 'dispatched' } : {}),
    }).eq('id', incidentId);
    if (ownerError) console.error('The incident was not assigned to its sender:', ownerError);
  }
  const results = await Promise.all(codes.map((unitCode) => warnCrew(incidentId, unitCode)));
  return results.filter((r): r is NotWarned => r !== null);
};

/** Lives at risk: a unit of the service asked for backup leaves at once, and its supervisor reviews it later. Returns it when its crew could not be warned. */
export const sendBackupNow = async (incidentId: string, unitCode: string, title: string, message: string): Promise<NotWarned[]> => {
  const { error } = await supabase.rpc('send_backup_now', { p_incident: incidentId, p_unit_code: unitCode, p_title: title, p_message: message });
  if (error) throw error;
  const notWarned = await warnCrew(incidentId, unitCode);
  return notWarned ? [notWarned] : [];
};
