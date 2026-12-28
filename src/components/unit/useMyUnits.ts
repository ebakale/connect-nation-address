// The units the person belongs to, first the one they lead. Someone can be in
// more than one.
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface MyUnit {
  id: string;
  unit_code: string;
  unit_name: string;
  status: string;
  service: string | null;
  radio_frequency: string | null;
  /** The town the unit works in */
  coverage_city: string | null;
  coverage_region: string | null;
  /** Whether the person leads it */
  isLead: boolean;
}

export const useMyUnits = (userId: string | undefined) => useQuery({
  queryKey: ['my-units', userId],
  enabled: !!userId,
  queryFn: async (): Promise<MyUnit[]> => {
    const { data, error } = await supabase
      .from('emergency_unit_members')
      .select('is_lead, emergency_units(id, unit_code, unit_name, status, service, radio_frequency, coverage_city, coverage_region)')
      .eq('officer_id', userId!)
      .order('is_lead', { ascending: false });
    if (error) throw error;
    const units = new Map<string, MyUnit>();
    for (const m of data ?? []) {
      const u = m.emergency_units as unknown as Omit<MyUnit, 'isLead'> | null;
      if (u) units.set(u.id, { ...u, isLead: !!m.is_lead || !!units.get(u.id)?.isLead });
    }
    return [...units.values()];
  },
  refetchInterval: 30_000,
});
