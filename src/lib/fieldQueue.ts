// Field mode's offline store: the day's list and the updates made on this
// phone, kept in localStorage per user, and the code that sends the updates
// once there is a connection (src/hooks/useFieldWork.ts drives it).
//
// An update is never lost: it stays on the phone until the server confirms
// it. Each one only applies if the record is still in a state it may move
// from, so an order cancelled at the office while the agent was offline is not
// marked delivered; that update is kept and shown as "changed at the office".
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { formatUnit } from '@/lib/units';
import i18n from '@/i18n/config';
import { stageOf, tellReporter } from '@/lib/unitStatus';

type DeliveryStatus = Database['public']['Enums']['delivery_status'];

export type FieldKind = 'delivery' | 'incident';

export interface FieldItem {
  kind: FieldKind;
  /** The order's or incident's id */
  id: string;
  /** Address code for a stop, incident number for an incident */
  title: string;
  subtitle: string;
  /** Delivery instructions or the dispatcher's notes */
  note: string | null;
  /** Dangers to the crew marked on an incident */
  warning?: string | null;
  status: string;
  priority: number;
  lat: number | null;
  lng: number | null;
  /** Why this stop needs the full delivery screen (signature, ID, cash), if it does */
  needsFullScreen: 'signature' | 'id' | 'cash' | null;
  /** The unit that attends an incident: a person can be in several */
  unit?: FieldUnit;
  /** What asking for backup needs to know (src/components/AskBackup.tsx) */
  backup?: {
    id: string;
    priority_level: number;
    location_address: string | null;
    backup_requested: boolean | null;
    backup_request_status: string | null;
    backup_service: string | null;
    backup_requested_at: string | null;
    backup_denied_reason: string | null;
  };
}

export interface FieldUnit {
  id: string;
  code: string;
  name: string;
  service?: string | null;
}

export interface FieldSnapshot {
  /** The kinds of field work loaded, so the list can show without a connection */
  kinds: FieldKind[];
  items: FieldItem[];
  unit: FieldUnit | null;
  /** When the list was last loaded from the server */
  savedAt: string;
}

export interface FieldAction {
  /** Unique, so the same update is never sent twice */
  id: string;
  kind: FieldKind;
  recordId: string;
  /** The record's status when the person acted, and the one they set */
  from: string;
  to: string;
  /** When the person acted, not when it was sent */
  at: string;
  reason?: string;
  receivedBy?: string;
  note?: string;
  unit?: FieldUnit | null;
  /** The status change itself is saved; only the record of it is left */
  statusSaved?: boolean;
  /** Set when the server refused it for good */
  problem?: 'changed' | 'refused';
}

export const DELIVERY_DONE = ['delivered', 'in_po_box', 'failed_delivery', 'address_not_found', 'returned_to_sender', 'cancelled'];
export const INCIDENT_DONE = ['resolved', 'closed', 'cancelled'];
export const isDone = (item: Pick<FieldItem, 'kind' | 'status'>) =>
  (item.kind === 'delivery' ? DELIVERY_DONE : INCIDENT_DONE).includes(item.status);

/** The states each update may move a record from */
const ALLOWED_FROM: Record<string, string[]> = {
  'delivery:delivered': ['assigned', 'out_for_delivery', 'failed_delivery'],
  'delivery:failed_delivery': ['assigned', 'out_for_delivery'],
  'delivery:address_not_found': ['assigned', 'out_for_delivery', 'failed_delivery'],
};

// ---- Storage, per user --------------------------------------------------------

const snapshotKey = (userId: string) => `coneg-field:${userId}`;
const outboxKey = (userId: string) => `coneg-field-outbox:${userId}`;

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const loadSnapshot = (userId: string) => readJson<FieldSnapshot | null>(snapshotKey(userId), null);
export const saveSnapshot = (userId: string, snapshot: FieldSnapshot) =>
  window.localStorage.setItem(snapshotKey(userId), JSON.stringify(snapshot));

export const loadOutbox = (userId: string) => readJson<FieldAction[]>(outboxKey(userId), []);
export const saveOutbox = (userId: string, actions: FieldAction[]) =>
  window.localStorage.setItem(outboxKey(userId), JSON.stringify(actions));

/** The list as the person sees it: the last loaded list with their unsent updates on top */
export const withPending = (items: FieldItem[], outbox: FieldAction[]) =>
  items.map((item) => {
    const mine = outbox.filter((a) => a.kind === item.kind && a.recordId === item.id && !a.problem);
    return mine.length ? { ...item, status: mine[mine.length - 1].to } : item;
  });

// ---- Loading the day's list ---------------------------------------------------

const today = () => new Date().toISOString().slice(0, 10);

const loadDeliveries = async (userId: string): Promise<FieldItem[]> => {
  const { data, error } = await supabase
    .from('delivery_assignments')
    .select('route_sequence, order:delivery_orders(id, recipient_name, recipient_address_uac, recipient_unit, status, priority_level, special_instructions, notes, requires_signature, requires_id_verification, cod_required, completed_at)')
    .eq('agent_id', userId)
    .order('route_sequence', { ascending: true, nullsFirst: false });
  if (error) throw error;

  type Order = {
    id: string; recipient_name: string; recipient_address_uac: string; recipient_unit: string | null; status: string; priority_level: number;
    special_instructions: string | null; notes: string | null; requires_signature: boolean;
    requires_id_verification: boolean; cod_required: boolean; completed_at: string | null;
  };
  // Open stops, and the ones finished today
  const orders = (data ?? [])
    .map((row) => row.order as unknown as Order | null)
    .filter((o): o is Order => !!o && (!DELIVERY_DONE.includes(o.status) || !!o.completed_at?.startsWith(today())))
    .filter((o) => o.status !== 'cancelled' && o.status !== 'pending_intake' && o.status !== 'ready_for_assignment');

  // Orders carry the address code; its position is on the address
  const uacs = [...new Set(orders.map((o) => o.recipient_address_uac).filter(Boolean))];
  const where = new Map<string, { latitude: number; longitude: number }>();
  if (uacs.length) {
    const { data: places } = await supabase.from('addresses').select('uac, latitude, longitude').in('uac', uacs);
    for (const p of places ?? []) where.set(p.uac, p);
  }

  return orders.map((o) => ({
    kind: 'delivery' as const,
    id: o.id,
    title: o.recipient_address_uac,
    subtitle: [formatUnit(o.recipient_unit, i18n.t), o.recipient_name].filter(Boolean).join(' · '),
    note: o.special_instructions || o.notes,
    status: o.status,
    priority: o.priority_level ?? 3,
    lat: where.get(o.recipient_address_uac)?.latitude ?? null,
    lng: where.get(o.recipient_address_uac)?.longitude ?? null,
    needsFullScreen: o.cod_required ? 'cash' : o.requires_id_verification ? 'id' : o.requires_signature ? 'signature' : null,
  }));
};

const loadIncidents = async (userId: string): Promise<{ items: FieldItem[]; unit: FieldUnit | null }> => {
  const { data: memberships, error } = await supabase
    .from('emergency_unit_members')
    .select('emergency_units(id, unit_code, unit_name, service)')
    .eq('officer_id', userId)
    .order('is_lead', { ascending: false });
  if (error) throw error;
  const units: FieldUnit[] = (memberships ?? [])
    .map((m) => m.emergency_units as unknown as { id: string; unit_code: string; unit_name: string; service?: string | null } | null)
    .filter((u) => !!u)
    .map((u) => ({ id: u.id, code: u.unit_code, name: u.unit_name, service: u.service }));
  if (units.length === 0) return { items: [], unit: null };

  const { data: incidents, error: incidentError } = await supabase
    .from('emergency_incidents')
    .select('*')
    .overlaps('assigned_units', units.map((u) => u.code))
    .order('priority_level', { ascending: true })
    .order('dispatched_at', { ascending: true });
  if (incidentError) throw incidentError;

  const items = (incidents ?? [])
    .filter((i) => !INCIDENT_DONE.includes(i.status) || !!i.resolved_at?.startsWith(today()))
    .map((i) => ({ i, unit: units.find((u) => i.assigned_units?.includes(u.code)) ?? units[0] }))
    .map(({ i, unit }) => ({
      kind: 'incident' as const,
      id: i.id,
      title: i.incident_number,
      subtitle: [i18n.t(`emergency:emergencyTypeLabels.${i.emergency_type}`, { defaultValue: i.emergency_type.replace(/_/g, ' ') }), i.location_address, formatUnit(i.incident_unit, i18n.t)].filter(Boolean).join(' · '),
      note: i.dispatcher_notes,
      warning: i.hazards?.length ? i.hazards.map((h) => i18n.t(`emergency:responseServices.hazardNames.${h}`)).join(' · ') : null,
      // Where this unit is with it; the incident may still be open for others
      status: stageOf(i, unit.code),
      priority: i.priority_level,
      lat: i.location_latitude,
      lng: i.location_longitude,
      needsFullScreen: null,
      unit,
      backup: {
        id: i.id,
        priority_level: i.priority_level,
        location_address: i.location_address,
        backup_requested: i.backup_requested,
        backup_request_status: i.backup_request_status,
        backup_service: i.backup_service,
        backup_requested_at: i.backup_requested_at,
        backup_denied_reason: i.backup_denied_reason,
      },
    }));
  return { items, unit: units[0] };
};

/** Loads the day's stops and incidents for the kinds of field work the person does */
export const loadFieldWork = async (userId: string, kinds: FieldKind[]): Promise<FieldSnapshot> => {
  const [deliveries, incidents] = await Promise.all([
    kinds.includes('delivery') ? loadDeliveries(userId) : Promise.resolve([]),
    kinds.includes('incident') ? loadIncidents(userId) : Promise.resolve({ items: [], unit: null }),
  ]);
  return { kinds, items: [...incidents.items, ...deliveries], unit: incidents.unit, savedAt: new Date().toISOString() };
};

// ---- Sending updates ----------------------------------------------------------

/** No answer from the server, as opposed to an answer that says no */
export class OfflineError extends Error {}

type Failure = { code?: string; message?: string } | null;
const check = (error: Failure) => {
  if (!error) return;
  // Errors from the database carry a code; a failed connection does not
  if (!error.code) throw new OfflineError(error.message ?? 'offline');
  throw Object.assign(new Error(error.message), { refused: true });
};

/** Moves a parcel to its new status, unless it has moved on meanwhile. Returns false if it has. */
const applyDelivery = async (action: FieldAction, userId: string) => {
  const changes: Record<string, string> = { status: action.to, updated_at: action.at };
  if (DELIVERY_DONE.includes(action.to)) {
    changes.completed_at = action.at;
    changes.completed_by = userId;
  }
  const { data, error } = await supabase
    .from('delivery_orders')
    .update(changes)
    .eq('id', action.recordId)
    .in('status', (ALLOWED_FROM[`delivery:${action.to}`] ?? [action.from]) as DeliveryStatus[])
    .select('id');
  check(error);
  if (Array.isArray(data) && data.length > 0) return true;

  // Nothing changed: either this update already went through, or someone else moved the record on
  const { data: now, error: readError } = await supabase.from('delivery_orders').select('status').eq('id', action.recordId).maybeSingle();
  check(readError);
  if (!now || typeof now !== 'object' || !('status' in now)) throw new OfflineError('no answer');
  return now.status === action.to;
};

/**
 * Takes a step with an incident at the time it was pressed. unit_step() also
 * records it and updates the unit, and ignores a step it already has. False if
 * the incident is no longer this unit's.
 */
const applyStep = async (action: FieldAction) => {
  if (!action.unit) return false;
  const { data, error } = await supabase.rpc('unit_step', {
    p_incident: action.recordId, p_unit: action.unit.code, p_step: action.to, p_note: action.note ?? null, p_at: action.at,
  });
  check(error);
  const result = data?.[0];
  if (!result) throw new OfflineError('no answer');
  if (result.applied) void tellReporter(action.recordId, result.previous_status, result.incident_status);
  return result.applied;
};

const applyStatus = (action: FieldAction, userId: string) =>
  action.kind === 'incident' ? applyStep(action) : applyDelivery(action, userId);

/** Records what happened, as the full screens do (an incident's step records itself) */
const recordIt = async (action: FieldAction, userId: string) => {
  if (action.kind === 'delivery') {
    if (action.to === 'delivered') {
      // As the full delivery screen records it (src/components/postal/DeliveryProofCapture.tsx)
      const { error } = await supabase.from('delivery_proof').insert({
        order_id: action.recordId, captured_by: userId, proof_type: 'photo', captured_at: action.at,
        received_by_name: action.receivedBy ?? null, notes: action.note ?? null,
      });
      check(error);
    }
    const { error } = await supabase.from('delivery_status_logs').insert({
      order_id: action.recordId, previous_status: action.from as DeliveryStatus, new_status: action.to as DeliveryStatus,
      changed_by: userId, changed_at: action.at,
      reason: action.reason ?? null, notes: action.note ?? null,
    });
    check(error);
  }
};

/**
 * Sends the waiting updates in the order they were made. Stops at the first one
 * that gets no answer, so they keep their order; the rest wait for the next try.
 * `save` is called after every step, so a phone that dies halfway loses nothing.
 */
export const sendOutbox = async (userId: string, outbox: FieldAction[], save: (outbox: FieldAction[]) => void) => {
  let left = [...outbox];
  for (const action of outbox) {
    if (action.problem) continue;
    try {
      let current = action;
      if (!current.statusSaved) {
        const applied = await applyStatus(current, userId);
        if (!applied) {
          left = left.map((a) => (a.id === action.id ? { ...a, problem: 'changed' } : a));
          save(left);
          continue;
        }
        current = { ...current, statusSaved: true };
        left = left.map((a) => (a.id === action.id ? current : a));
        save(left);
      }
      await recordIt(current, userId);
      left = left.filter((a) => a.id !== action.id);
      save(left);
    } catch (error) {
      if (error instanceof OfflineError) return left;
      left = left.map((a) => (a.id === action.id ? { ...a, problem: 'refused' } : a));
      save(left);
    }
  }
  return left;
};
