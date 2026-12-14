// The ConEG Work menu for the signed-in person (see src/lib/staffMenu.ts).
import { useMemo } from 'react';
import { useUserRole } from '@/hooks/useUserRole';
import { buildStaffMenu, type StaffMenuArea } from '@/lib/staffMenu';

/** The menu for the signed-in person, from every role they hold. */
export const useStaffMenu = (): StaffMenuArea[] => {
  const { role, roles, isNARAuthority, narAuthorityData, canVerifyNAR, canVerifyCAR } = useUserRole();
  return useMemo(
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
};
