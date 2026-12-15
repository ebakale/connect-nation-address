// Search for the staff top bar: menu sections, addresses, and the records of
// the areas the person works in. Each result is a page address; records open
// in their side panel. Row-level security still decides what each person may read.
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { StaffMenuArea } from '@/lib/staffMenu';
import { formatPlace } from '@/lib/addressPlace';

export type StaffSearchKind = 'address' | 'order' | 'pickup' | 'incident';

export interface StaffSearchResult {
  kind: StaffSearchKind;
  id: string;
  title: string;
  detail: string;
  to: string;
}

/** Records are searched from this many characters on */
export const MIN_SEARCH_LENGTH = 2;
const PER_KIND = 5;
const DELAY_MS = 250;

/** Where each kind of record opens, given the person's menu (null: not theirs to search) */
export const searchTargets = (areas: StaffMenuArea[]) => {
  const ids = new Set(areas.flatMap((a) => a.items.map((i) => i.id)));
  const incidentTab = ids.has('emergency:dispatch') ? 'dispatch' : ids.has('emergency:coordination') ? 'coordination' : null;
  return {
    order: ids.has('postal:overview') ? (id: string) => `/postal?tab=overview&order=${id}` : null,
    pickup: ids.has('postal:pickups') ? (id: string) => `/postal?tab=pickups&pickup=${id}` : null,
    incident: incidentTab ? (id: string) => `/police?tab=${incidentTab}&incident=${id}` : null,
    address: (uac: string) => `/dashboard?view=address-search&address=${encodeURIComponent(uac)}`,
  };
};

const humanize = (value: string) => value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Characters that would break a PostgREST filter */
const clean = (text: string) => text.replace(/[,()*%\\]/g, ' ').trim();

const searchRecords = async (text: string, areas: StaffMenuArea[]): Promise<StaffSearchResult[]> => {
  const q = clean(text);
  if (q.length < MIN_SEARCH_LENGTH) return [];
  const like = `%${q}%`;
  const targets = searchTargets(areas);

  const searches: Promise<StaffSearchResult[]>[] = [];

  if (targets.order) {
    const to = targets.order;
    searches.push(
      Promise.resolve(
        supabase
          .from('delivery_orders')
          .select('id, order_number, recipient_name, status')
          .or(`order_number.ilike.${like},recipient_name.ilike.${like}`)
          .order('created_at', { ascending: false })
          .limit(PER_KIND),
      ).then(({ data }) => (data ?? []).map((o) => ({
        kind: 'order' as const, id: o.id, title: o.order_number, detail: o.recipient_name, to: to(o.id),
      }))),
    );
  }

  if (targets.pickup) {
    const to = targets.pickup;
    searches.push(
      Promise.resolve(
        supabase
          .from('pickup_requests')
          .select('id, request_number, contact_name, status')
          .or(`request_number.ilike.${like},contact_name.ilike.${like}`)
          .order('created_at', { ascending: false })
          .limit(PER_KIND),
      ).then(({ data }) => (data ?? []).map((p) => ({
        kind: 'pickup' as const, id: p.id, title: p.request_number, detail: p.contact_name, to: to(p.id),
      }))),
    );
  }

  if (targets.incident) {
    const to = targets.incident;
    searches.push(
      Promise.resolve(
        supabase
          .from('emergency_incidents')
          .select('id, incident_number, emergency_type, city')
          .ilike('incident_number', like)
          .order('reported_at', { ascending: false })
          .limit(PER_KIND),
      ).then(({ data }) => (data ?? []).map((i) => ({
        kind: 'incident' as const,
        id: i.id,
        title: i.incident_number,
        detail: [humanize(i.emergency_type), i.city].filter(Boolean).join(' · '),
        to: to(i.id),
      }))),
    );
  }

  // The same search citizens use, so it only finds what anyone may look up
  searches.push(
    Promise.resolve(supabase.rpc('search_addresses_safely', { search_query: q })).then(({ data }) =>
      (data ?? []).slice(0, PER_KIND).map((a) => ({
        kind: 'address' as const,
        id: a.uac,
        title: a.uac,
        detail: [a.short_code, formatPlace(a), a.city].filter(Boolean).join(', '),
        to: targets.address(a.uac),
      })),
    ),
  );

  // One area failing (offline, no access) must not hide the others
  const settled = await Promise.allSettled(searches);
  return settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
};

/** Records matching the text, searched a moment after typing stops */
export const useStaffSearch = (text: string, areas: StaffMenuArea[]) => {
  const [results, setResults] = useState<StaffSearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (clean(text).length < MIN_SEARCH_LENGTH) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      searchRecords(text, areas).then((found) => {
        if (cancelled) return;
        setResults(found);
        setLoading(false);
      });
    }, DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [text, areas]);

  return { results, loading };
};
