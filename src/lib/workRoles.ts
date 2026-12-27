// Who does which staff work, and who oversees it, from the roles a person holds.
//
// Staff do the work of their role. Supervisors and admins oversee it: they see
// what is waiting for whom (My work, team view) and may hand assigned work to
// someone else, but the buttons that do the work itself are for the staff whose
// job it is. Someone holding both a staff role and a supervisor role does both.
// Database rules are unchanged; this decides what the app offers.
import { useMemo } from 'react';
import { useUserRole, type UserRole } from '@/hooks/useUserRole';

type Role = NonNullable<UserRole>;

export interface WorkRoles {
  /** Police dispatcher: sends units to incidents in their city */
  dispatch: boolean;
  /** Police officer in a unit: works the incidents given to the unit */
  field: boolean;
  /** Field agent: visits places when a reviewer asks (and captures new addresses) */
  fieldVisits: boolean;
  /** Postal clerk: takes parcels in at the counter */
  intake: boolean;
  /** Postal dispatcher: gives ready parcels and pickups to agents */
  assignParcels: boolean;
  /** Postal agent: delivers parcels and collects pickups */
  deliver: boolean;
  /** Registrar: publishes addresses (decides requests in the registrar dashboard) */
  registrar: boolean;
  /** NAR verifier or registrar: decides address requests */
  reviewAddressRequests: boolean;
  /** CAR verifier or registrar: decides residency and ownership requests */
  reviewResidency: boolean;
  /** Emergency supervisor (any service), dispatch centre manager or admin */
  overseesPolice: boolean;
  /** May move incidents between units: not the centre manager, who oversees only */
  reassignsUnits: boolean;
  /** Postal supervisor or admin */
  overseesPostal: boolean;
  /** Registry admin or admin */
  overseesRegistry: boolean;
}

export interface WorkRolesInput {
  roles: readonly Role[] | readonly string[];
  verifierDomains?: { nar: boolean; car: boolean };
  centreManager?: boolean;
}

export const workRoles = ({ roles, verifierDomains = { nar: true, car: true }, centreManager = false }: WorkRolesInput): WorkRoles => {
  const has = (r: Role) => (roles as readonly string[]).includes(r);
  const admin = has('admin');
  const verifier = has('verifier');
  const registrar = has('registrar');
  return {
    dispatch: has('police_dispatcher'),
    field: has('police_operator'),
    fieldVisits: has('field_agent'),
    intake: has('postal_clerk'),
    assignParcels: has('postal_dispatcher'),
    deliver: has('postal_agent'),
    registrar,
    reviewAddressRequests: registrar || (verifier && verifierDomains.nar),
    reviewResidency: registrar || (verifier && verifierDomains.car),
    overseesPolice: has('police_supervisor') || admin,
    reassignsUnits: (has('police_supervisor') && !centreManager) || admin,
    overseesPostal: has('postal_supervisor') || admin,
    overseesRegistry: has('ndaa_admin') || admin,
  };
};

/** True when the person oversees any area */
export const oversees = (w: WorkRoles) => w.overseesPolice || w.overseesPostal || w.overseesRegistry;

/** What the signed-in person does and oversees (see workRoles) */
export const useWorkRoles = (): WorkRoles => {
  const { role, roles, canVerifyNAR, canVerifyCAR, isCentreManager } = useUserRole();
  return useMemo(
    () => workRoles({ roles: roles.length ? roles : role ? [role] : [], verifierDomains: { nar: canVerifyNAR, car: canVerifyCAR }, centreManager: isCentreManager }),
    [role, roles, canVerifyNAR, canVerifyCAR, isCentreManager],
  );
};
