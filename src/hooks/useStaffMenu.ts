// The ConEG Work menu for the signed-in person (see src/lib/staffMenu.ts).
import { useMemo } from 'react';
import { useUserRole } from '@/hooks/useUserRole';
import { buildStaffMenu, type StaffMenuArea } from '@/lib/staffMenu';

/**
 * The menu, and whether the roles it comes from have loaded. Decisions such as
 * "this person has no staff work" must wait for `ready`: each useUserRole call
 * loads on its own, so another call's readiness says nothing about this menu.
 */
export const useStaffMenuState = (): { areas: StaffMenuArea[]; ready: boolean } => {
  const { role, roles, loading, rolesReady, isNARAuthority, narAuthorityData, canVerifyNAR, canVerifyCAR } = useUserRole();
  const areas = useMemo(
    () =>
      buildStaffMenu({
        // Offline only the cached highest role may be known
        roles: roles.length ? roles : role ? [role] : [],
        isNARAuthority,
        narAuthorityCanVerify: !!narAuthorityData?.can_verify_addresses,
        verifierDomains: { nar: canVerifyNAR, car: canVerifyCAR },
      }),
    [role, roles, isNARAuthority, narAuthorityData?.can_verify_addresses, canVerifyNAR, canVerifyCAR],
  );
  return { areas, ready: !loading && rolesReady };
};

/** The menu for the signed-in person, from every role they hold. */
export const useStaffMenu = (): StaffMenuArea[] => useStaffMenuState().areas;
