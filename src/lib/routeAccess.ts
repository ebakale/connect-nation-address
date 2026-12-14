import type { UserRole } from '@/hooks/useUserRole';

type Role = NonNullable<UserRole>;

/**
 * Which roles may open each role-restricted page. A user passes if they hold
 * any of the listed roles (not just their highest-priority one).
 *
 * Used by the route guard in App.tsx and by the pages' own checks, so the two
 * always agree. The database's row-level security still decides what data each
 * role can read; this only controls which screens are shown.
 */
export const ROUTE_ROLES = {
  police: ['police_operator', 'police_dispatcher', 'police_supervisor', 'police_admin'],
  postal: ['postal_clerk', 'postal_agent', 'postal_dispatcher', 'postal_supervisor', 'admin'],
  unitsProfiles: ['admin', 'police_supervisor', 'police_admin'],
} as const satisfies Record<string, readonly Role[]>;
