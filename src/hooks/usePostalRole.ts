import { useUserRole } from './useUserRole';
import { ROUTE_ROLES } from '@/lib/routeAccess';

export type PostalRole = 'postal_clerk' | 'postal_agent' | 'postal_dispatcher' | 'postal_supervisor' | null;

export const usePostalRole = () => {
  const { role, loading, roleMetadata, hasAnyRole, isPostalClerk, isPostalAgent, isPostalDispatcher, isPostalSupervisor, isAdmin } = useUserRole();
  
  // Postal role flags count any role the user holds (see useUserRole)
  
  // Any postal role or admin, not just the highest-priority role (see ROUTE_ROLES)
  const hasPostalAccess = hasAnyRole(ROUTE_ROLES.postal);
  
  // Permission checks. The day's work (taking parcels in, assigning, delivering)
  // is for the staff whose job it is; supervisors and admins oversee it from My
  // work and may reassign there (src/lib/workRoles.ts).
  const canCreateOrders = isPostalClerk || isPostalDispatcher;
  const canViewOrders = hasPostalAccess;
  const canAssignOrders = isPostalDispatcher;
  /** Sees the orders waiting to be assigned (supervisors without assigning them) */
  const canSeeAssignments = isPostalDispatcher || isPostalSupervisor || isAdmin;
  const canUpdateOrderStatus = isPostalClerk || isPostalDispatcher || isPostalAgent;
  const canViewReports = isPostalDispatcher || isPostalSupervisor || isAdmin;
  const canManageAgents = isPostalDispatcher || isPostalSupervisor || isAdmin;
  const canCaptureProof = isPostalAgent || isPostalDispatcher;
  /** Counter work (PO box mail, mail from abroad): clerks and dispatchers */
  const isCounterStaff = isPostalClerk || isPostalDispatcher;
  
  // Get postal role for display
  const getPostalRole = (): PostalRole => {
    if (isPostalSupervisor) return 'postal_supervisor';
    if (isPostalDispatcher) return 'postal_dispatcher';
    if (isPostalAgent) return 'postal_agent';
    if (isPostalClerk) return 'postal_clerk';
    return null;
  };
  
  return {
    role,
    postalRole: getPostalRole(),
    loading,
    roleMetadata,
    
    // Role checks
    isPostalClerk,
    isPostalAgent,
    isPostalDispatcher,
    isPostalSupervisor,
    isAdmin,
    hasPostalAccess,
    
    // Permission checks
    canCreateOrders,
    canViewOrders,
    canAssignOrders,
    canSeeAssignments,
    isCounterStaff,
    canUpdateOrderStatus,
    canViewReports,
    canManageAgents,
    canCaptureProof,
  };
};
