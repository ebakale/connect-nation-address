// The team view of My work, for supervisors and admins (src/lib/workRoles.ts).
// It shows what is waiting for whom: work given to a person or unit is grouped by
// that person or unit; work that any of a team may pick up (a shared pool) is
// grouped by city, office or region. Supervisors do not do the work here; they
// may hand work already given to someone to someone else (reassign).
// Row-level security still decides what each person may read.
import { AlertTriangle, MapPin, Package, PackageCheck, ShieldCheck, Truck, Users, type LucideIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { WorkRoles } from '@/lib/workRoles';
import { agentServes } from '@/hooks/usePostalAgents';

/** At most this many records are read per group; enough for a team overview */
const READ_LIMIT = 1000;
const ACTIVE_INCIDENT = ['reported', 'dispatched', 'responding', 'on_scene'];
const OPEN_RESIDENCY = ['pending', 'document_review', 'field_verification', 'legal_review'] as const;

/** A record that a supervisor can hand to someone else */
export interface TeamItem {
  id: string;
  kind: 'incident' | 'delivery' | 'pickup';
  title: string;
  detail?: string;
  since?: string;
  /** For deliveries: the office that delivers it, whose agents may take it */
  officeId?: string | null;
}

export interface TeamRow {
  key: string;
  /** A person, unit, city, office or region */
  label: string;
  count: number;
  /** ISO date of the longest-waiting record */
  oldest?: string;
  /** Records that can be reassigned; only for work given to someone */
  items?: TeamItem[];
}

export interface TeamGroup {
  id: string;
  /** Translation keys, in the common namespace */
  title: string;
  help: string;
  empty: string;
  icon: LucideIcon;
  /** 'person' rows can be reassigned; 'pool' rows are shared work */
  kind: 'person' | 'pool';
  load: (ctx: { label: (key: string, fallback: string) => string }) => Promise<TeamRow[]>;
}

const fail = (error: unknown) => { if (error) throw error; };

/** Groups records by key, counting them and keeping the oldest date */
const groupBy = <T,>(list: T[], key: (r: T) => string, label: (k: string) => string, date: (r: T) => string | null | undefined) => {
  const rows = new Map<string, TeamRow>();
  for (const r of list) {
    const k = key(r);
    const row = rows.get(k) ?? { key: k, label: label(k), count: 0 };
    row.count += 1;
    const d = date(r);
    if (d && (!row.oldest || d < row.oldest)) row.oldest = d;
    rows.set(k, row);
  }
  // Longest waiting first
  return [...rows.values()].sort((a, b) => (a.oldest ?? '').localeCompare(b.oldest ?? ''));
};

const NONE = '__none__';

const names = async (ids: string[]) => {
  if (!ids.length) return new Map<string, string>();
  // profiles.user_id is the person; profiles.id is the profile record's own id
  const { data, error } = await supabase.from('profiles').select('user_id, full_name, email').in('user_id', ids);
  fail(error);
  return new Map((data ?? []).map((p) => [p.user_id, p.full_name || p.email || p.user_id.slice(0, 8)]));
};

const offices = async () => {
  const { data, error } = await supabase.from('post_offices').select('id, name, code');
  fail(error);
  return new Map((data ?? []).map((o) => [o.id, `${o.name} (${o.code})`]));
};

export const buildTeamGroups = (work: WorkRoles): TeamGroup[] => {
  const groups: TeamGroup[] = [];

  if (work.overseesPolice) {
    groups.push({
      id: 'team-incidents-unassigned',
      title: 'myWork.team.incidentsUnassigned',
      help: 'myWork.team.incidentsUnassignedHelp',
      empty: 'myWork.team.incidentsUnassignedEmpty',
      icon: AlertTriangle,
      kind: 'pool',
      load: async ({ label }) => {
        const { data, error } = await supabase
          .from('emergency_incidents')
          .select('id, city, reported_at')
          .in('status', ACTIVE_INCIDENT)
          .or('assigned_units.is.null,assigned_units.eq.{}')
          .limit(READ_LIMIT);
        fail(error);
        return groupBy(data ?? [], (i) => i.city || NONE, (k) => (k === NONE ? label('myWork.team.noCity', 'No city') : k), (i) => i.reported_at);
      },
    });
    groups.push({
      id: 'team-incidents-units',
      title: 'myWork.team.incidentsByUnit',
      help: 'myWork.team.incidentsByUnitHelp',
      empty: 'myWork.team.incidentsByUnitEmpty',
      icon: Users,
      kind: 'person',
      load: async () => {
        const [{ data, error }, units] = await Promise.all([
          supabase
            .from('emergency_incidents')
            .select('id, incident_number, emergency_type, city, reported_at, assigned_units')
            .in('status', ACTIVE_INCIDENT)
            .not('assigned_units', 'is', null)
            .limit(READ_LIMIT),
          supabase.from('emergency_units').select('unit_code, unit_name'),
        ]);
        fail(error); fail(units.error);
        const unitName = new Map((units.data ?? []).map((u) => [u.unit_code, `${u.unit_name} (${u.unit_code})`]));
        // An incident given to two units counts for each of them
        const pairs = (data ?? []).flatMap((i) => (i.assigned_units ?? []).map((code) => ({ code, i })));
        const rows = groupBy(pairs, (p) => p.code, (code) => unitName.get(code) ?? code, (p) => p.i.reported_at);
        for (const row of rows) {
          // The unit of another service attending the same incident: shown, but only that service moves it
          if (!work.reassignsUnits || !unitName.has(row.key)) continue;
          row.items = pairs.filter((p) => p.code === row.key).map(({ i }) => ({
            id: i.id, kind: 'incident' as const, title: i.incident_number,
            detail: [i.emergency_type, i.city].filter(Boolean).join(' · '), since: i.reported_at,
          }));
        }
        return rows;
      },
    });
  }

  if (work.overseesPostal) {
    groups.push({
      id: 'team-intake',
      title: 'myWork.team.intake',
      help: 'myWork.team.intakeHelp',
      empty: 'myWork.team.intakeEmpty',
      icon: Package,
      kind: 'pool',
      load: async ({ label }) => {
        const [{ data, error }, office] = await Promise.all([
          supabase.from('delivery_orders').select('id, origin_office_id, created_at').eq('status', 'pending_intake').limit(READ_LIMIT),
          offices(),
        ]);
        fail(error);
        return groupBy(data ?? [], (o) => o.origin_office_id || NONE,
          (k) => office.get(k) ?? label('myWork.team.noOffice', 'No office'), (o) => o.created_at);
      },
    });
    groups.push({
      id: 'team-to-assign',
      title: 'myWork.team.toAssign',
      help: 'myWork.team.toAssignHelp',
      empty: 'myWork.team.toAssignEmpty',
      icon: PackageCheck,
      kind: 'pool',
      load: async ({ label }) => {
        const [orders, pickups, office] = await Promise.all([
          supabase.from('delivery_orders').select('id, delivery_office_id, updated_at').eq('status', 'ready_for_assignment').limit(READ_LIMIT),
          supabase.from('pickup_requests').select('id, created_at').eq('status', 'pending').limit(READ_LIMIT),
          offices(),
        ]);
        fail(orders.error); fail(pickups.error);
        const rows = groupBy(orders.data ?? [], (o) => o.delivery_office_id || NONE,
          (k) => office.get(k) ?? label('myWork.team.noOffice', 'No office'), (o) => o.updated_at);
        // Pickups are not tied to an office: one line for all of them
        const pickupRows = groupBy(pickups.data ?? [], () => 'pickups', () => label('myWork.team.pickupsToAssign', 'Pickups to assign'), (p) => p.created_at);
        return [...rows, ...pickupRows];
      },
    });
    groups.push({
      id: 'team-agents',
      title: 'myWork.team.agents',
      help: 'myWork.team.agentsHelp',
      empty: 'myWork.team.agentsEmpty',
      icon: Truck,
      kind: 'person',
      load: async () => {
        const [deliveries, pickups] = await Promise.all([
          supabase
            .from('delivery_assignments')
            .select('agent_id, assigned_at, delivery_orders!inner(id, order_number, recipient_name, status, delivery_office_id)')
            .in('delivery_orders.status', ['assigned', 'out_for_delivery'])
            .limit(READ_LIMIT),
          supabase
            .from('pickup_requests')
            .select('id, request_number, contact_name, assigned_agent_id, assigned_at, created_at')
            .in('status', ['assigned', 'en_route'])
            .not('assigned_agent_id', 'is', null)
            .limit(READ_LIMIT),
        ]);
        fail(deliveries.error); fail(pickups.error);
        const work = [
          ...(deliveries.data ?? []).map((a) => {
            const o = a.delivery_orders as unknown as { id: string; order_number: string; recipient_name: string; delivery_office_id: string | null };
            return { agent: a.agent_id, since: a.assigned_at, item: { id: o.id, kind: 'delivery' as const, title: o.order_number, detail: o.recipient_name, since: a.assigned_at, officeId: o.delivery_office_id } };
          }),
          ...(pickups.data ?? []).map((p) => ({
            agent: p.assigned_agent_id as string, since: p.assigned_at ?? p.created_at,
            item: { id: p.id, kind: 'pickup' as const, title: p.request_number, detail: p.contact_name ?? undefined, since: p.assigned_at ?? p.created_at },
          })),
        ];
        const who = await names([...new Set(work.map((w) => w.agent))]);
        const rows = groupBy(work, (w) => w.agent, (id) => who.get(id) ?? id.slice(0, 8), (w) => w.since);
        for (const row of rows) row.items = work.filter((w) => w.agent === row.key).map((w) => w.item);
        return rows;
      },
    });
  }

  if (work.overseesRegistry) {
    groups.push({
      id: 'team-address-requests',
      title: 'myWork.team.addressRequests',
      help: 'myWork.team.addressRequestsHelp',
      empty: 'myWork.team.addressRequestsEmpty',
      icon: MapPin,
      kind: 'pool',
      load: async ({ label }) => {
        const { data, error } = await supabase.from('address_requests').select('id, region, created_at').eq('status', 'pending').limit(READ_LIMIT);
        fail(error);
        return groupBy(data ?? [], (r) => r.region || NONE, (k) => (k === NONE ? label('myWork.team.noRegion', 'No region') : k), (r) => r.created_at);
      },
    });
    groups.push({
      id: 'team-field-visits',
      title: 'myWork.team.fieldVisits',
      help: 'myWork.team.fieldVisitsHelp',
      empty: 'myWork.team.fieldVisitsEmpty',
      icon: MapPin,
      kind: 'pool',
      load: async ({ label }) => {
        const [requests, homes] = await Promise.all([
          supabase
            .from('address_requests')
            .select('id, region, field_visit_requested_at')
            .eq('field_visit_status', 'requested')
            .limit(READ_LIMIT),
          supabase.rpc('home_visits_for_agent', { p_team: true }),
        ]);
        fail(requests.error);
        fail(homes.error);
        const visits = [
          ...(requests.data ?? []),
          ...(homes.data ?? []).map((h) => ({ id: h.id, region: h.region, field_visit_requested_at: h.requested_at })),
        ];
        return groupBy(visits, (r) => r.region || NONE, (k) => (k === NONE ? label('myWork.team.noRegion', 'No region') : k), (r) => r.field_visit_requested_at);
      },
    });
    groups.push({
      id: 'team-residency',
      title: 'myWork.team.residency',
      help: 'myWork.team.residencyHelp',
      empty: 'myWork.team.residencyEmpty',
      icon: ShieldCheck,
      kind: 'pool',
      load: async ({ label }) => {
        const { data, error } = await supabase
          .from('residency_ownership_verifications')
          .select('id, status, created_at')
          .in('status', [...OPEN_RESIDENCY])
          .limit(READ_LIMIT);
        fail(error);
        return groupBy(data ?? [], (v) => v.status, (k) => label(`admin:${k}`, k.replace(/_/g, ' ')), (v) => v.created_at);
      },
    });
  }

  return groups;
};

/** Who a record can be handed to */
export interface ReassignTarget {
  id: string;
  label: string;
  /** For agents: the office they work at; null if not placed at one */
  officeId?: string | null;
}

/**
 * The targets that may take this record: for an incident any unit the person sees
 * (their own service's; every service's for admins), any agent for
 * a pickup, and for a delivery only agents of the office that delivers it (or
 * placed at no office), as the database requires (check_agent_office).
 */
export const targetsFor = (item: TeamItem, targets: ReassignTarget[]) =>
  item.kind === 'delivery'
    ? targets.filter((x) => agentServes({ post_office_id: x.officeId ?? null }, item.officeId ? [item.officeId] : []))
    : targets;

export const loadReassignTargets = async (kind: TeamItem['kind']): Promise<ReassignTarget[]> => {
  if (kind === 'incident') {
    const { data, error } = await supabase.from('emergency_units').select('unit_code, unit_name, status').order('unit_code');
    fail(error);
    return (data ?? []).map((u) => ({ id: u.unit_code, label: `${u.unit_name} (${u.unit_code}) · ${u.status}` }));
  }
  const { data: roles, error } = await supabase.from('user_roles').select('user_id').eq('role', 'postal_agent');
  fail(error);
  const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
  if (!ids.length) return [];
  const [who, places] = await Promise.all([
    names(ids),
    supabase.from('postal_staff_offices').select('user_id, post_office_id').in('user_id', ids),
  ]);
  fail(places.error);
  const officeOf = new Map((places.data ?? []).map((p) => [p.user_id, p.post_office_id]));
  return ids
    .map((id) => ({ id, label: who.get(id) ?? id.slice(0, 8), officeId: officeOf.get(id) ?? null }))
    .sort((a, b) => a.label.localeCompare(b.label));
};

/**
 * Hands a record from one unit or agent to another. Only who does it changes:
 * the record keeps its status.
 */
export const reassign = async (item: TeamItem, from: string, to: string, byUserId: string) => {
  if (item.kind === 'incident') {
    const { data, error } = await supabase.from('emergency_incidents').select('assigned_units').eq('id', item.id).single();
    fail(error);
    const units = (data?.assigned_units ?? []).map((c) => (c === from ? to : c));
    const unique = [...new Set(units.includes(to) ? units : [...units, to])];
    const { error: updateError } = await supabase.from('emergency_incidents').update({ assigned_units: unique }).eq('id', item.id);
    fail(updateError);
    // Its crew hears of it; the move itself is saved either way
    const { error: noticeError } = await supabase.functions.invoke('notify-unit-assignment', { body: { incidentId: item.id, unitCode: to } });
    if (noticeError) console.error('Crew not warned:', to, noticeError);
    return;
  }
  if (item.kind === 'delivery') {
    const { error } = await supabase
      .from('delivery_assignments')
      .update({ agent_id: to, assigned_by: byUserId, assigned_at: new Date().toISOString() })
      .eq('order_id', item.id)
      .eq('agent_id', from);
    fail(error);
    return;
  }
  const { error } = await supabase
    .from('pickup_requests')
    .update({ assigned_agent_id: to, assigned_by: byUserId, assigned_at: new Date().toISOString() })
    .eq('id', item.id);
  fail(error);
};

