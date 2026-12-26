// "My work": the queues of things waiting for a staff member to do. A person
// sees the queues of the work their roles do (src/lib/workRoles.ts), so a
// supervisor does not get their staff's work here; they get the team view
// (src/lib/teamWork.ts). Each queue counts what is waiting and lists the oldest
// or most urgent few. A row opens the task itself: the page opens on that item
// with its action ready (the dispatch controls, the request's decision, ...).
// Row-level security still decides what each person may read.
import { AlertTriangle, Building2, MapPin, Package, PackageCheck, ShieldCheck, Truck, type LucideIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { WorkRoles } from '@/lib/workRoles';
import { formatPlace } from '@/lib/addressPlace';
import { formatUnit } from '@/lib/units';
import i18n from '@/i18n/config';

export interface WorkItem {
  id: string;
  title: string;
  detail?: string;
  /** ISO date, shown as how long it has waited */
  since?: string;
  /** 1 is most urgent */
  priority?: number;
  to: string;
}

export interface WorkQueueResult {
  count: number;
  items: WorkItem[];
}

export interface WorkContext {
  userId: string;
  /** The city a dispatcher covers, if their role has one */
  city: string | null;
  /** Labels for records that have no number of their own */
  label: (key: string, fallback: string) => string;
  /** For reviewers: the PostgREST filter of their area (src/lib/reviewScope.ts); null for the whole country */
  reviewArea?: string | null;
}

export interface WorkQueue {
  id: string;
  /** Translation keys, in the common namespace */
  title: string;
  empty: string;
  icon: LucideIcon;
  /** The menu section with the full list */
  seeAll: string;
  load: (ctx: WorkContext) => Promise<WorkQueueResult>;
}

const SHOWN = 5;
const ACTIVE_INCIDENT = ['reported', 'dispatched', 'responding', 'on_scene'];
const OPEN_RESIDENCY = ['pending', 'document_review', 'field_verification', 'legal_review'] as const;

const humanize = (value: string) => value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Throws the query's error, so the card can say it could not load */
const rows = <T,>({ data, error, count }: { data: T[] | null; error: unknown; count: number | null }) => {
  if (error) throw error;
  return { list: data ?? [], count: count ?? data?.length ?? 0 };
};

/** The queues of the work this person does, in the order they are shown */
export const buildWorkQueues = (work: WorkRoles): WorkQueue[] => {
  const queues: WorkQueue[] = [];

  if (work.dispatch) {
    queues.push({
      id: 'incidents-unassigned',
      title: 'myWork.incidentsUnassigned',
      empty: 'myWork.incidentsUnassignedEmpty',
      icon: AlertTriangle,
      seeAll: '/police?tab=dispatch',
      load: async ({ city }) => {
        let query = supabase
          .from('emergency_incidents')
          .select('id, incident_number, emergency_type, city, priority_level, reported_at', { count: 'exact' })
          .in('status', ACTIVE_INCIDENT)
          .or('assigned_units.is.null,assigned_units.eq.{}')
          .order('priority_level', { ascending: true })
          .order('reported_at', { ascending: true })
          .limit(SHOWN);
        // Dispatchers work their own city, as on the dispatch page
        if (city) query = query.eq('city', city);
        const { list, count } = rows(await query);
        return {
          count,
          items: list.map((i) => ({
            id: i.id,
            title: i.incident_number,
            detail: [humanize(i.emergency_type), i.city].filter(Boolean).join(' · '),
            since: i.reported_at,
            priority: i.priority_level,
            // Opens the incident with the dispatch controls first
            to: `/police?tab=dispatch&incident=${i.id}&do=dispatch`,
          })),
        };
      },
    });
  }

  if (work.field) {
    queues.push({
      id: 'unit-incidents',
      title: 'myWork.unitIncidents',
      empty: 'myWork.unitIncidentsEmpty',
      icon: AlertTriangle,
      seeAll: '/police?tab=field',
      load: async ({ userId }) => {
        // The incidents given to the units this officer belongs to
        const { data: memberships, error } = await supabase
          .from('emergency_unit_members')
          .select('emergency_units(unit_code)')
          .eq('officer_id', userId);
        if (error) throw error;
        const codes = (memberships ?? [])
          .map((m) => (m.emergency_units as { unit_code?: string } | null)?.unit_code)
          .filter((c): c is string => !!c);
        if (!codes.length) return { count: 0, items: [] };
        const { list, count } = rows(await supabase
          .from('emergency_incidents')
          .select('id, incident_number, emergency_type, city, priority_level, reported_at', { count: 'exact' })
          .in('status', ACTIVE_INCIDENT)
          .overlaps('assigned_units', codes)
          .order('priority_level', { ascending: true })
          .order('reported_at', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((i) => ({
            id: i.id,
            title: i.incident_number,
            detail: [humanize(i.emergency_type), i.city].filter(Boolean).join(' · '),
            since: i.reported_at,
            priority: i.priority_level,
            to: `/police?tab=field&incident=${i.id}`,
          })),
        };
      },
    });
  }

  if (work.intake) {
    queues.push({
      id: 'orders-intake',
      title: 'myWork.ordersIntake',
      empty: 'myWork.ordersIntakeEmpty',
      icon: Package,
      seeAll: '/postal?tab=overview',
      load: async () => {
        const { list, count } = rows(await supabase
          .from('delivery_orders')
          .select('id, order_number, recipient_name, priority_level, created_at', { count: 'exact' })
          .eq('status', 'pending_intake')
          .order('priority_level', { ascending: true })
          .order('created_at', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((o) => ({
            id: o.id, title: o.order_number, detail: o.recipient_name, since: o.created_at,
            priority: o.priority_level, to: `/postal?tab=overview&order=${o.id}`,
          })),
        };
      },
    });
  }

  if (work.assignParcels) {
    queues.push({
      id: 'orders-to-assign',
      title: 'myWork.ordersToAssign',
      empty: 'myWork.ordersToAssignEmpty',
      icon: PackageCheck,
      seeAll: '/postal?tab=assignments',
      load: async () => {
        const { list, count } = rows(await supabase
          .from('delivery_orders')
          .select('id, order_number, recipient_name, priority_level, updated_at', { count: 'exact' })
          .eq('status', 'ready_for_assignment')
          .order('priority_level', { ascending: true })
          .order('updated_at', { ascending: true })
          .limit(SHOWN));
        // Opens the assignments page with this order chosen, ready to pick an agent
        const open = (id: string) => `/postal?tab=assignments&order=${id}`;
        return {
          count,
          items: list.map((o) => ({
            id: o.id, title: o.order_number, detail: o.recipient_name, since: o.updated_at,
            priority: o.priority_level, to: open(o.id),
          })),
        };
      },
    });
  }

  if (work.assignParcels) {
    queues.push({
      id: 'pickups-pending',
      title: 'myWork.pickupsPending',
      empty: 'myWork.pickupsPendingEmpty',
      icon: Truck,
      seeAll: '/postal?tab=pickups',
      load: async () => {
        const { list, count } = rows(await supabase
          .from('pickup_requests')
          .select('id, request_number, contact_name, preferred_date, created_at', { count: 'exact' })
          .eq('status', 'pending')
          .order('preferred_date', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((p) => ({
            id: p.id, title: p.request_number, detail: p.contact_name, since: p.created_at,
            // Opens the pickup with its agent choice ready
            to: `/postal?tab=pickups&assign=${p.id}`,
          })),
        };
      },
    });
  }

  if (work.deliver) {
    queues.push({
      id: 'my-deliveries',
      title: 'myWork.myDeliveries',
      empty: 'myWork.myDeliveriesEmpty',
      icon: Truck,
      seeAll: '/postal?tab=my-deliveries',
      load: async ({ userId }) => {
        const { list, count } = rows(await supabase
          .from('delivery_orders')
          .select('id, order_number, recipient_name, priority_level, updated_at, delivery_assignments!inner(agent_id)', { count: 'exact' })
          .eq('delivery_assignments.agent_id', userId)
          .in('status', ['assigned', 'out_for_delivery'])
          .order('priority_level', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((o) => ({
            id: o.id, title: o.order_number, detail: o.recipient_name, since: o.updated_at,
            priority: o.priority_level, to: `/postal?tab=my-deliveries&order=${o.id}`,
          })),
        };
      },
    });
    queues.push({
      id: 'my-pickups',
      title: 'myWork.myPickups',
      empty: 'myWork.myPickupsEmpty',
      icon: Truck,
      seeAll: '/postal?tab=my-deliveries',
      load: async ({ userId }) => {
        const { list, count } = rows(await supabase
          .from('pickup_requests')
          .select('id, request_number, contact_name, preferred_date, created_at', { count: 'exact' })
          .eq('assigned_agent_id', userId)
          .in('status', ['assigned', 'en_route'])
          .order('preferred_date', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((p) => ({
            id: p.id, title: p.request_number, detail: p.contact_name, since: p.created_at,
            to: `/postal?tab=my-deliveries&pickup=${p.id}`,
          })),
        };
      },
    });
  }

  if (work.reviewAddressRequests) {
    // Registrars decide requests in their dashboard's approval tab, NAR verifiers in their queue
    const to = work.registrar ? '/dashboard?view=registrar-dashboard&tab=approval' : '/dashboard?view=verification-queue';
    queues.push({
      id: 'address-requests',
      title: 'myWork.addressRequests',
      empty: 'myWork.addressRequestsEmpty',
      icon: MapPin,
      seeAll: to,
      load: async ({ reviewArea }) => {
        // Only the requests of the reviewer's own area (the database applies the same rule)
        let query = supabase
          .from('address_requests')
          .select('id, street, neighbourhood, landmark, city, region, created_at', { count: 'exact' })
          .eq('status', 'pending');
        if (reviewArea) query = query.or(reviewArea);
        const { list, count } = rows(await query
          .order('created_at', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((r) => ({
            id: r.id, title: formatPlace(r), detail: [r.city, r.region].filter(Boolean).join(', '), since: r.created_at,
            // Opens the request with its approve and reject buttons
            to: `${to}&request=${r.id}`,
          })),
        };
      },
    });
  }

  if (work.reviewAddressRequests) {
    const to = `${work.registrar ? '/dashboard?view=registrar-dashboard&tab=approval' : '/dashboard?view=verification-queue'}&units=1`;
    queues.push({
      id: 'address-units',
      title: 'address:units.tab',
      empty: 'address:units.nonePending',
      icon: Building2,
      seeAll: to,
      load: async () => {
        // The database gives a reviewer only the ones of their area
        const [units, homes] = await Promise.all([supabase.rpc('address_units_for_staff'), supabase.rpc('home_applicants_for_staff')]);
        if (units.error) throw units.error;
        if (homes.error) throw homes.error;
        // Those in a home not approved yet are counted with that home
        const waiting = homes.data.filter((h) => h.unit_status === 'approved');
        const data = [...units.data, ...waiting].sort((a, b) => a.created_at.localeCompare(b.created_at));
        return {
          count: data.length,
          items: data.slice(0, SHOWN).map((u) => ({
            id: u.id, title: formatUnit(u.unit, i18n.t), detail: [formatPlace(u), u.city].filter(Boolean).join(', '), since: u.created_at, to,
          })),
        };
      },
    });
  }

  if (work.fieldVisits) {
    queues.push({
      id: 'field-visits',
      title: 'myWork.fieldVisits',
      empty: 'myWork.fieldVisitsEmpty',
      icon: MapPin,
      seeAll: '/dashboard?view=field-visits',
      load: async () => {
        // The database shows an agent only the visits asked for in their area
        const [requests, homes] = await Promise.all([
          supabase
            .from('address_requests')
            .select('id, street, neighbourhood, landmark, city, region, field_visit_requested_at', { count: 'exact' })
            .eq('field_visit_status', 'requested')
            .order('field_visit_requested_at', { ascending: true })
            .limit(SHOWN),
          // Homes inside buildings
          supabase.rpc('home_visits_for_agent'),
        ]);
        const { list, count } = rows(requests);
        if (homes.error) throw homes.error;
        const visits = [
          ...list.map((r) => ({ ...r, title: formatPlace(r), since: r.field_visit_requested_at ?? undefined })),
          ...homes.data.map((h) => ({ ...h, title: [formatUnit(h.unit, i18n.t), formatPlace(h)].filter(Boolean).join(' · '), since: h.requested_at })),
        ].sort((a, b) => (a.since ?? '').localeCompare(b.since ?? ''));
        return {
          count: count + homes.data.length,
          items: visits.slice(0, SHOWN).map((v) => ({
            id: v.id, title: v.title, detail: [v.city, v.region].filter(Boolean).join(', '), since: v.since,
            // Opens the visit with its form
            to: `/dashboard?view=field-visits&request=${v.id}`,
          })),
        };
      },
    });
  }

  if (work.reviewResidency) {
    queues.push({
      id: 'residency-reviews',
      title: 'myWork.residencyReviews',
      empty: 'myWork.residencyReviewsEmpty',
      icon: ShieldCheck,
      seeAll: '/dashboard?view=residency-verification',
      load: async ({ label }) => {
        const { list, count } = rows(await supabase
          .from('residency_ownership_verifications')
          .select('id, verification_type, status, created_at', { count: 'exact' })
          .in('status', [...OPEN_RESIDENCY])
          .order('created_at', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((v) => ({
            id: v.id,
            title: label(`admin:verificationType.${v.verification_type}`, humanize(v.verification_type)),
            detail: label(`admin:${v.status}`, humanize(v.status)),
            since: v.created_at,
            to: `/dashboard?view=residency-verification&verification=${v.id}`,
          })),
        };
      },
    });
  }

  return queues;
};

