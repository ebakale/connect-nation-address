// What the dispatch centre manager's page reads (migration 20270110120000).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { regionOfCity, samePlace } from '@/lib/places';

const LIVE_MS = 30_000;
const unwrap = <T,>({ data, error }: { data: T | null; error: unknown }): T => {
  if (error) throw error;
  return data as T;
};

export interface Dispatcher {
  user_id: string;
  full_name: string | null;
  /** Cities or regions; empty for the whole country */
  places: string[];
  duty: string;
  since: string | null;
  last_seen: string | null;
  open_incidents: number;
}

export interface FigureRow { name: string | null; incidents: number; closed: number; median_minutes: number | null }
export interface CentreFigures {
  incidents: number;
  sent: number;
  median_minutes: number | null;
  over_5: number;
  by_dispatcher: FigureRow[];
  by_city: FigureRow[];
  by_service: FigureRow[];
  backup: { requests: number; late: number; median_minutes: number | null };
}

/** Whether a dispatcher answers for a town; an incident without one concerns them all */
export const covers = (d: Pick<Dispatcher, 'places'>, city: string | null | undefined) =>
  !city || d.places.length === 0 || d.places.some((p) => samePlace(p, city) || samePlace(p, regionOfCity(city)));

export const minutesSince = (when: string) => Math.max(0, Math.floor((Date.now() - new Date(when).getTime()) / 60_000));

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

export const useDispatchers = () => useQuery({
  queryKey: ['centre', 'dispatchers'],
  queryFn: async (): Promise<Dispatcher[]> => unwrap(await supabase.rpc('centre_dispatchers')),
  refetchInterval: LIVE_MS,
});

export const useCentreUnits = () => useQuery({
  queryKey: ['centre', 'units'],
  queryFn: async () => unwrap(await supabase
    .from('emergency_units').select('id, unit_code, unit_name, status, service, coverage_city, location_latitude, location_longitude, location_updated_at').order('unit_code')),
  refetchInterval: LIVE_MS,
});

export const useCentreFigures = (days: number) => useQuery({
  queryKey: ['centre', 'figures', days],
  queryFn: async () => unwrap(await supabase.rpc('centre_figures', { p_from: daysAgo(days) })) as unknown as CentreFigures | null,
});

export const useAccessLog = (days: number) => useQuery({
  queryKey: ['centre', 'access', days],
  queryFn: async () => unwrap(await supabase.rpc('centre_access_log', { p_from: daysAgo(days) })),
});

export const useCentreMessages = () => useQuery({
  queryKey: ['centre', 'messages'],
  queryFn: async () => unwrap(await supabase.rpc('centre_messages')),
  refetchInterval: LIVE_MS,
});

export const useReassign = (onDone: () => void) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (v: { incidents: string[]; dispatcher: string; title: string; message: string }) => unwrap(await supabase.rpc('reassign_incidents', {
      p_incidents: v.incidents, p_dispatcher: v.dispatcher, p_title: v.title, p_message: v.message,
    })),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['centre'] }); onDone(); },
  });
};

export const useSendMessage = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (v: { message: string; dispatcher?: string; title: string }) => unwrap(await supabase.rpc('send_dispatcher_message', {
      p_message: v.message, p_dispatcher: v.dispatcher, p_title: v.title,
    })),
    onSuccess: () => client.invalidateQueries({ queryKey: ['centre', 'messages'] }),
  });
};
