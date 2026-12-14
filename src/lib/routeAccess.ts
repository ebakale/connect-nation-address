import type { UserRole } from '@/hooks/useUserRole';
import { rolesIn } from './roleGroups';

type Role = NonNullable<UserRole>;

/**
 * Which roles may open each role-restricted page. A user passes if they hold
 * any of the listed roles (not just their highest-priority one).
 *
 * Used by the route guard in App.tsx and by the pages' own checks, so the two
 * always agree. The database's row-level security still decides what data each
 * role can read; this only controls which screens are shown.
 *
 * Built from the role groups (./roleGroups.ts), as the database's
 * has_area_level() is, so screens and access rules group roles the same way.
 */
export const ROUTE_ROLES = {
  /** Everyone in the emergency area */
  police: rolesIn('emergency'),
  /** Everyone in the postal area, and system admins */
  postal: [...rolesIn('postal'), 'admin'],
  /** Emergency supervisors, and system admins */
  unitsProfiles: ['admin', ...rolesIn('emergency', 'supervisor')],
} satisfies Record<string, readonly Role[]>;
