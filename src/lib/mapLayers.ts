// The layers of the shared map (src/components/map/SharedMap.tsx). Which
// layers a person may switch on follows their staff menu, so it comes from
// every role they hold. Each point links to its record, which opens in its
// side panel. Row-level security still decides what each person may read.
import { supabase } from '@/integrations/supabase/client';
import type { StaffMenuArea } from '@/lib/staffMenu';
import { formatPlace } from '@/lib/addressPlace';

export type MapLayerKey = 'incidents' | 'units' | 'deliveries' | 'addresses';

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  title: string;
  detail?: string;
  /** Overrides the layer's colour, e.g. by priority */
  color?: string;
  /** Where the point's record opens */
  to?: string;
}

export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface MapLayerContext {
  /** The city a dispatcher covers, if their role has one */
  city: string | null;
  bounds: MapBounds | null;
  zoom: number;
}

export interface MapLayer {
  key: MapLayerKey;
  /** Translation key, in the common namespace */
  label: string;
  color: string;
  /** Points move: reload them every so often */
  live: boolean;
  /** The layer only loads from this zoom level on (addresses are many) */
  minZoom?: number;
  load: (ctx: MapLayerContext) => Promise<MapPoint[]>;
}

/** Address points load from this zoom level on */
export const ADDRESS_MIN_ZOOM = 14;
const MAX_POINTS = 400;
const ACTIVE_INCIDENT = ['reported', 'dispatched', 'responding', 'on_scene'];
const ACTIVE_DELIVERY = ['ready_for_assignment', 'assigned', 'out_for_delivery'] as const;
// Urgency colours, as the incident lists use them
const PRIORITY_COLORS: Record<number, string> = { 1: '#dc2626', 2: '#ea580c', 3: '#ca8a04', 4: '#2563eb', 5: '#64748b' };

const humanize = (value: string) => value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const located = (lat: unknown, lng: unknown) =>
  typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

const fail = (error: unknown) => {
  if (error) throw error;
};

/** The layers this person may switch on, in drawing order (last on top) */
export const buildMapLayers = (areas: StaffMenuArea[]): MapLayer[] => {
  const ids = new Set(areas.flatMap((a) => a.items.map((i) => i.id)));
  const inArea = (key: string) => areas.some((a) => a.key === key);
  const layers: MapLayer[] = [];

  // Everyone with staff work can look up addresses
  layers.push({
    key: 'addresses',
    label: 'sharedMap.layers.addresses',
    color: '#0A3776',
    live: false,
    minZoom: ADDRESS_MIN_ZOOM,
    load: async ({ bounds, zoom }) => {
      if (!bounds || zoom < ADDRESS_MIN_ZOOM) return [];
      const { data, error } = await supabase
        .from('addresses')
        .select('uac, street, neighbourhood, landmark, city, latitude, longitude, verified')
        .gte('latitude', bounds.south).lte('latitude', bounds.north)
        .gte('longitude', bounds.west).lte('longitude', bounds.east)
        .limit(MAX_POINTS);
      fail(error);
      return (data ?? []).filter((a) => located(a.latitude, a.longitude)).map((a) => ({
        id: a.uac,
        lat: a.latitude,
        lng: a.longitude,
        title: a.uac,
        detail: [formatPlace(a), a.city].filter(Boolean).join(', '),
        color: a.verified ? '#0A3776' : '#64748b',
        to: `/dashboard?view=address-search&address=${encodeURIComponent(a.uac)}`,
      }));
    },
  });

  if (ids.has('postal:overview') || ids.has('postal:assignments')) {
    layers.push({
      key: 'deliveries',
      label: 'sharedMap.layers.deliveries',
      color: '#7c3aed',
      live: true,
      load: async () => {
        const { data: orders, error } = await supabase
          .from('delivery_orders')
          .select('id, order_number, recipient_name, recipient_address_uac, status')
          .in('status', [...ACTIVE_DELIVERY])
          .limit(MAX_POINTS);
        fail(error);
        const uacs = [...new Set((orders ?? []).map((o) => o.recipient_address_uac).filter((uac): uac is string => !!uac))];
        if (uacs.length === 0) return [];
        // Orders carry the address code; its position is on the address
        const { data: places, error: placeError } = await supabase
          .from('addresses')
          .select('uac, latitude, longitude')
          .in('uac', uacs);
        fail(placeError);
        const where = new Map((places ?? []).map((p) => [p.uac, p]));
        const open = ids.has('postal:overview');
        return (orders ?? []).flatMap((o) => {
          const place = o.recipient_address_uac ? where.get(o.recipient_address_uac) : undefined;
          if (!place || !located(place.latitude, place.longitude)) return [];
          return [{
            id: o.id,
            lat: place.latitude,
            lng: place.longitude,
            title: o.order_number,
            detail: `${o.recipient_name} · ${humanize(o.status)}`,
            to: open ? `/postal?tab=overview&order=${o.id}` : '/postal?tab=assignments',
          }];
        });
      },
    });
  }

  if (inArea('emergency')) {
    layers.push({
      key: 'units',
      label: 'sharedMap.layers.units',
      color: '#0f766e',
      live: true,
      load: async () => {
        const { data, error } = await supabase
          .from('emergency_units')
          .select('id, unit_code, unit_name, unit_type, status, location_latitude, location_longitude')
          .not('location_latitude', 'is', null)
          .limit(MAX_POINTS);
        fail(error);
        return (data ?? []).filter((u) => located(u.location_latitude, u.location_longitude)).map((u) => ({
          id: u.id,
          lat: u.location_latitude as number,
          lng: u.location_longitude as number,
          title: u.unit_code,
          detail: [u.unit_name, humanize(u.status ?? '')].filter(Boolean).join(' · '),
          color: u.status === 'available' ? '#0f766e' : '#64748b',
          to: ids.has('emergency:units-staff') ? '/units-profiles?tab=units' : undefined,
        }));
      },
    });
  }

  const incidentTab = ids.has('emergency:dispatch') ? 'dispatch' : ids.has('emergency:coordination') ? 'coordination' : null;
  if (incidentTab) {
    layers.push({
      key: 'incidents',
      label: 'sharedMap.layers.incidents',
      color: '#dc2626',
      live: true,
      load: async ({ city }) => {
        let query = supabase
          .from('emergency_incidents')
          .select('id, incident_number, emergency_type, priority_level, status, location_latitude, location_longitude')
          .in('status', ACTIVE_INCIDENT)
          .not('location_latitude', 'is', null)
          .limit(MAX_POINTS);
        // Dispatchers work their own city, as on the dispatch page
        if (city) query = query.eq('city', city);
        const { data, error } = await query;
        fail(error);
        return (data ?? []).filter((i) => located(i.location_latitude, i.location_longitude)).map((i) => ({
          id: i.id,
          lat: i.location_latitude as number,
          lng: i.location_longitude as number,
          title: i.incident_number,
          detail: `P${i.priority_level} · ${humanize(i.emergency_type)} · ${humanize(i.status)}`,
          color: PRIORITY_COLORS[i.priority_level] ?? '#dc2626',
          to: `/police?tab=${incidentTab}&incident=${i.id}`,
        }));
      },
    });
  }

  return layers;
};
