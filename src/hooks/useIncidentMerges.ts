// Several reports of one emergency: suggestions, merging and undoing.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface DuplicateSuggestion {
  id: string;
  incident_number: string;
  emergency_type: string;
  status: string;
  priority_level: number;
  reported_at: string;
  location_address: string | null;
  distance_m: number;
}

export interface MergedReport {
  id: string;
  incident_number: string;
  reported_at: string;
  incident_message: string | null;
  location_address: string | null;
  reporter_contact_info: string | null;
}

export interface MergeTarget {
  id: string;
  incident_number: string;
  status: string;
  merged_at: string | null;
  reason: string | null;
}

const OPEN = (status: string) => status !== 'resolved' && status !== 'closed';

export const useIncidentMerges = (incident: { id: string; status: string; merged_into_id?: string | null }) => {
  const [canMerge, setCanMerge] = useState(false);
  const [mergedInto, setMergedInto] = useState<MergeTarget | null>(null);
  const [mergedReports, setMergedReports] = useState<MergedReport[]>([]);
  const [suggestions, setSuggestions] = useState<DuplicateSuggestion[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const { data: may } = await supabase.rpc('can_merge_incidents');
    const allowed = may === true;
    setCanMerge(allowed);

    if (incident.merged_into_id) {
      const [{ data: main }, { data: merge }] = await Promise.all([
        supabase.from('emergency_incidents').select('id, incident_number, status').eq('id', incident.merged_into_id).maybeSingle(),
        supabase.from('emergency_incident_merges').select('merged_at, reason')
          .eq('duplicate_id', incident.id).is('undone_at', null).maybeSingle(),
      ]);
      setMergedInto(main ? { ...main, merged_at: merge?.merged_at ?? null, reason: merge?.reason ?? null } : null);
      setMergedReports([]);
      setSuggestions([]);
    } else {
      setMergedInto(null);
      const { data: reports } = await supabase.from('emergency_incidents')
        .select('id, incident_number, reported_at, incident_message, location_address, reporter_contact_info')
        .eq('merged_into_id', incident.id)
        .order('reported_at');
      setMergedReports((reports ?? []) as MergedReport[]);
      if (allowed && OPEN(incident.status)) {
        const { data: near } = await supabase.rpc('possible_duplicate_incidents', { p_incident_id: incident.id });
        setSuggestions((near ?? []) as DuplicateSuggestion[]);
      } else {
        setSuggestions([]);
      }
    }
    setLoaded(true);
  }, [incident.id, incident.status, incident.merged_into_id]);

  useEffect(() => { refresh(); }, [refresh]);

  /** Merge the duplicate into the main incident, then tell the duplicate's reporter */
  const merge = async (duplicateId: string, mainId: string, reason: string) => {
    const { error } = await supabase.rpc('merge_incidents', {
      p_duplicate_id: duplicateId, p_main_id: mainId, p_reason: reason.trim() || undefined,
    });
    if (error) throw error;
    const { error: notifyError } = await supabase.functions.invoke('police-incident-actions', {
      body: { action: 'notifyMerged', incidentId: duplicateId },
    });
    if (notifyError) console.error('The reporter was not told about the merge:', notifyError);
  };

  const unmerge = async (duplicateId: string) => {
    const { error } = await supabase.rpc('unmerge_incident', { p_duplicate_id: duplicateId });
    if (error) throw error;
  };

  /** An open incident by its number, to merge into */
  const findOpenIncident = async (incidentNumber: string) => {
    const { data } = await supabase.from('emergency_incidents')
      .select('id, incident_number, status, merged_into_id')
      .eq('incident_number', incidentNumber.trim().toUpperCase())
      .maybeSingle();
    return data;
  };

  return { canMerge, mergedInto, mergedReports, suggestions, loaded, refresh, merge, unmerge, findOpenIncident };
};
