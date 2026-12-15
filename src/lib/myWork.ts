// "My work": the queues of things waiting for a staff member. Which queues a
// person sees follows their menu (src/lib/staffMenu.ts), so it comes from every
// role they hold. Each queue counts what is waiting and lists the oldest or most
// urgent few, which open in their side panel where the area has one.
// Row-level security still decides what each person may read.
import { AlertTriangle, MapPin, Package, PackageCheck, ShieldCheck, Truck, type LucideIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { StaffMenuArea } from '@/lib/staffMenu';
import { formatPlace } from '@/lib/addressPlace';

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

/** The queues for this person's menu, in the order they are shown */
export const buildWorkQueues = (areas: StaffMenuArea[]): WorkQueue[] => {
  const menu = new Map(areas.flatMap((a) => a.items.map((i) => [i.id, i.to] as const)));
  const has = (id: string) => menu.has(id);
  const queues: WorkQueue[] = [];

  const incidentTab = has('emergency:dispatch') ? 'dispatch' : has('emergency:coordination') ? 'coordination' : null;
  if (incidentTab) {
    queues.push({
      id: 'incidents-unassigned',
      title: 'myWork.incidentsUnassigned',
      empty: 'myWork.incidentsUnassignedEmpty',
      icon: AlertTriangle,
      seeAll: `/police?tab=${incidentTab}`,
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
            to: `/police?tab=${incidentTab}&incident=${i.id}`,
          })),
        };
      },
    });
  }

  if (has('postal:overview')) {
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

  if (has('postal:assignments')) {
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
        // Assigning happens on the assignments page; the order itself opens from the list
        const open = (id: string) => (has('postal:overview') ? `/postal?tab=overview&order=${id}` : '/postal?tab=assignments');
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

  if (has('postal:pickups')) {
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
            to: `/postal?tab=pickups&pickup=${p.id}`,
          })),
        };
      },
    });
  }

  if (has('postal:my-deliveries')) {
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
            priority: o.priority_level, to: '/postal?tab=my-deliveries',
          })),
        };
      },
    });
  }

  const requestsView = has('registry:verification-queue') ? 'registry:verification-queue'
    : has('registry:registrar-dashboard') ? 'registry:registrar-dashboard' : null;
  if (requestsView) {
    const to = menu.get(requestsView)!;
    queues.push({
      id: 'address-requests',
      title: 'myWork.addressRequests',
      empty: 'myWork.addressRequestsEmpty',
      icon: MapPin,
      seeAll: to,
      load: async () => {
        const { list, count } = rows(await supabase
          .from('address_requests')
          .select('id, street, neighbourhood, landmark, city, region, created_at', { count: 'exact' })
          .eq('status', 'pending')
          .order('created_at', { ascending: true })
          .limit(SHOWN));
        return {
          count,
          items: list.map((r) => ({
            id: r.id, title: formatPlace(r), detail: [r.city, r.region].filter(Boolean).join(', '), since: r.created_at, to,
          })),
        };
      },
    });
  }

  if (has('registry:residency-verification')) {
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

