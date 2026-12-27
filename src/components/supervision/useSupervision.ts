// What a supervisor's page reads: the units of their area with their leads, and
// the backup requests that wait for their answer.
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

const LIVE_MS = 15_000;
const OPEN = ['reported', 'dispatched', 'responding', 'on_scene'];
/** Requests nobody has decided yet */
const UNDECIDED = ['pending', 'acknowledged', 'escalated'];
const DAY_MS = 86_400_000;

export type Incident = Database['public']['Tables']['emergency_incidents']['Row'];

export interface AreaUnit {
  id: string;
  unit_code: string;
  unit_name: string;
  status: string | null;
  service: string | null;
  coverage_city: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  location_updated_at: string | null;
  emergency_unit_members: { is_lead: boolean | null; profiles: { full_name: string | null; phone: string | null } | null }[];
}

/** The units the person may see: row-level security leaves out other services */
export const useAreaUnits = () => useQuery({
  queryKey: ['supervision', 'units'],
  queryFn: async (): Promise<AreaUnit[]> => {
    const { data, error } = await supabase
      .from('emergency_units')
      .select(`id, unit_code, unit_name, status, service, coverage_city, location_latitude, location_longitude, location_updated_at,
        emergency_unit_members(is_lead, profiles!emergency_unit_members_officer_id_fkey(full_name, phone))`)
      .order('unit_code');
    if (error) throw error;
    return (data ?? []) as unknown as AreaUnit[];
  },
  refetchInterval: LIVE_MS,
});

export interface Decision {
  /** 'decide': a request to answer; 'review': a dispatcher already sent the unit, lives being at risk */
  kind: 'decide' | 'review';
  key: string;
  incident: Incident;
  since: string;
  reason: string | null;
  /** Notices about it, marked as read once it is dealt with */
  notices: string[];
}

interface Notice { id: string; incident_id: string | null; type: string; read: boolean | null; created_at: string; metadata: { reason?: string } | null }

/**
 * Requests asked of the person's services: those they were told about, and any
 * other on an incident of their area.
 */
export const useDecisions = (userId: string | undefined, services: readonly string[] | null, areaIncidentIds: string[]) => useQuery({
  queryKey: ['supervision', 'decisions', userId, services, [...areaIncidentIds].sort()],
  enabled: !!userId,
  placeholderData: (before) => before,
  queryFn: async (): Promise<Decision[]> => {
    const { data, error } = await supabase
      .from('emergency_notifications')
      .select('id, incident_id, type, read, created_at, metadata')
      .eq('user_id', userId!)
      .in('type', ['backup_request', 'backup_escalated', 'backup_sent_for_review'])
      .gte('created_at', new Date(Date.now() - DAY_MS).toISOString())
      .order('created_at', { ascending: false });
    if (error) throw error;
    const notices = (data ?? []) as unknown as Notice[];
    const ids = [...new Set([...notices.map((n) => n.incident_id), ...areaIncidentIds].filter((id): id is string => !!id))];
    if (ids.length === 0) return [];
    const { data: rows, error: incidentError } = await supabase.from('emergency_incidents').select('*').in('id', ids);
    if (incidentError) throw incidentError;

    const decisions: Decision[] = [];
    for (const incident of rows ?? []) {
      const about = notices.filter((n) => n.incident_id === incident.id);
      const requests = about.filter((n) => n.type !== 'backup_sent_for_review');
      if (
        OPEN.includes(incident.status) && incident.backup_requested
        && UNDECIDED.includes(incident.backup_request_status ?? 'pending')
        && (!services || services.includes(incident.backup_service ?? 'police'))
      ) {
        decisions.push({
          kind: 'decide', key: incident.id, incident, since: incident.backup_requested_at ?? incident.reported_at,
          reason: requests[0]?.metadata?.reason || null, notices: requests.map((n) => n.id),
        });
      }
      for (const n of about) {
        if (n.type === 'backup_sent_for_review' && !n.read) {
          decisions.push({ kind: 'review', key: n.id, incident, since: n.created_at, reason: null, notices: [n.id] });
        }
      }
    }
    // Requests first, then what waits longest
    return decisions.sort((a, b) => a.kind.localeCompare(b.kind) || a.since.localeCompare(b.since));
  },
  refetchInterval: LIVE_MS,
});
