// The units and people a supervisor (or the centre manager) looks after.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useUserRole } from '@/hooks/useUserRole';
import { POLICE_ROLES, areasMeet, areasOfRoles, citiesInArea, type RoleScope } from '@/lib/roleArea';
import { samePlace } from '@/lib/places';
import { serviceOf, shownRole } from '@/lib/emergencyServices';

export interface StaffMember {
  id: string;
  officer_id: string;
  is_lead: boolean;
  profiles: { full_name: string | null; phone: string | null; email: string | null } | null;
}

export interface StaffUnit {
  id: string;
  unit_code: string;
  unit_name: string;
  unit_type: string;
  service: string | null;
  status: string;
  coverage_city: string | null;
  coverage_region: string | null;
  radio_frequency: string | null;
  vehicle_id: string | null;
  emergency_unit_members: StaffMember[];
}

export interface Person {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  /** What each role is called, by its service (emergency:responseServices.roles) */
  roles: string[];
  /** The service they respond for; null for those who do not go in a unit */
  respondsFor: string | null;
  units: { id: string; unit_code: string; unit_name: string; isLead: boolean }[];
}

/** The person's own towns; null for the whole country */
const useOwnCities = () => {
  const { isAdmin, scopesByRole } = useUserRole();
  return useMemo(() => {
    const areas = isAdmin ? [] : areasOfRoles(scopesByRole, ['police_supervisor']);
    return areas.length ? areas.flatMap((a) => citiesInArea({ scope_type: 'region', scope_value: a }) ?? []) : null;
  }, [isAdmin, scopesByRole]);
};

/** Units of the person's service and area, and those without a city, which nobody else would find */
export const useStaffUnits = () => {
  const { rolesReady } = useUserRole();
  const cities = useOwnCities();
  const query = useQuery({
    queryKey: ['staffing', 'units'],
    enabled: rolesReady,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('emergency_units')
        .select(`id, unit_code, unit_name, unit_type, service, status, coverage_city, coverage_region, radio_frequency, vehicle_id,
          emergency_unit_members(id, officer_id, is_lead, profiles!emergency_unit_members_officer_id_fkey(full_name, phone, email))`)
        .order('unit_code');
      if (error) throw error;
      return (data ?? []) as unknown as StaffUnit[];
    },
  });
  const units = useMemo(
    () => query.data?.filter((u) => !cities || !u.coverage_city || cities.some((c) => samePlace(c, u.coverage_city))),
    [query.data, cities],
  );
  return { ...query, units, allUnits: query.data };
};

/** Who works for the person's service in their area; for the centre manager, their dispatchers */
export const usePeople = () => {
  const { emergencyServices, isAdmin, isCentreManager, rolesReady, scopesByRole } = useUserRole();
  const { allUnits, units } = useStaffUnits();
  const query = useQuery({
    queryKey: ['staffing', 'people'],
    enabled: rolesReady,
    queryFn: async () => {
      const { data: roles, error } = await supabase
        .from('user_roles')
        .select('user_id, role, service, user_role_metadata!fk_user_role_metadata_user_role(scope_type, scope_value)')
        .in('role', [...POLICE_ROLES]);
      if (error) throw error;
      const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
      const profiles: { user_id: string; full_name: string | null; phone: string | null; email: string | null }[] = [];
      // In parts: the ids travel in the address
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error: profileError } = await supabase
          .from('profiles').select('user_id, full_name, phone, email').in('user_id', ids.slice(i, i + 100));
        if (profileError) throw profileError;
        profiles.push(...(data ?? []));
      }
      return { roles: roles ?? [], profiles };
    },
  });

  const people = useMemo((): Person[] | undefined => {
    if (!query.data || !allUnits || !units) return undefined;
    const mine = scopesByRole.police_supervisor ?? [];
    // Of several places, being in any of them is enough
    const near = (theirs: RoleScope[] | null | undefined) => isAdmin || mine.length === 0 || mine.some((m) => areasMeet(theirs, m));
    const ownUnits = new Set(units.map((u) => u.id));
    const profiles = new Map(query.data.profiles.map((p) => [p.user_id, p]));
    const found = new Map<string, Person>();
    for (const r of query.data.roles) {
      const wanted = isAdmin
        || (isCentreManager && r.role === 'police_dispatcher')
        || (r.role !== 'police_dispatcher' && (emergencyServices as string[]).includes(r.service ?? 'police'));
      const profile = profiles.get(r.user_id);
      if (!wanted || !profile) continue;
      const theirUnits = allUnits.flatMap((u) => u.emergency_unit_members
        .filter((m) => m.officer_id === r.user_id)
        .map((m) => ({ id: u.id, unit_code: u.unit_code, unit_name: u.unit_name, isLead: m.is_lead })));
      if (!(theirUnits.some((u) => ownUnits.has(u.id)) || near(r.user_role_metadata))) continue;
      const person = found.get(r.user_id) ?? {
        id: r.user_id, name: profile.full_name || profile.email || '—', phone: profile.phone, email: profile.email,
        roles: [], respondsFor: null, units: theirUnits,
      };
      person.roles.push(shownRole(r.role, r.service));
      if (r.role === 'police_operator') person.respondsFor = serviceOf(r);
      found.set(r.user_id, person);
    }
    // Those still without a unit come first: they are the ones to place
    const toPlace = (p: Person) => Number(!!p.respondsFor && p.units.length === 0);
    return [...found.values()].sort((a, b) => toPlace(b) - toPlace(a) || a.name.localeCompare(b.name));
  }, [query.data, allUnits, units, scopesByRole, isAdmin, isCentreManager, emergencyServices]);

  return { ...query, people };
};
