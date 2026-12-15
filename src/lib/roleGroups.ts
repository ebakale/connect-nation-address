// Every role's work area and level (ConEG redesign, step 3). The database has
// the same table, public.role_groups, with has_area_level() for access rules;
// scripts/check-role-groups.mjs fails CI if the two differ. Change both together.
//
// Levels within a staff area: field < desk < supervisor. Citizen and partner
// roles are "member": they have no staff level.
import type { UserRole } from '@/hooks/useUserRole';

type Role = NonNullable<UserRole>;

export type RoleArea = 'citizen' | 'partner' | 'registry' | 'emergency' | 'postal' | 'administration';
export type RoleLevel = 'member' | 'field' | 'desk' | 'supervisor';

export const ROLE_GROUPS = {
  citizen:            { area: 'citizen',        level: 'member' },
  property_claimant:  { area: 'citizen',        level: 'member' },
  user:               { area: 'citizen',        level: 'member' },
  partner:            { area: 'partner',        level: 'member' },
  field_agent:        { area: 'registry',       level: 'field' },
  verifier:           { area: 'registry',       level: 'desk' },
  registrar:          { area: 'registry',       level: 'desk' },
  ndaa_admin:         { area: 'registry',       level: 'supervisor' },
  // Retired: now verifiers for the citizen registry and NDAA admins; kept because
  // the database type still lists them
  car_verifier:       { area: 'registry',       level: 'desk' },
  residency_verifier: { area: 'registry',       level: 'desk' },
  car_admin:          { area: 'registry',       level: 'supervisor' },
  police_operator:    { area: 'emergency',      level: 'field' },
  police_dispatcher:  { area: 'emergency',      level: 'desk' },
  police_supervisor:  { area: 'emergency',      level: 'supervisor' },
  // Retired: now a police_supervisor with a national scope; kept because the database type still lists it
  police_admin:       { area: 'emergency',      level: 'supervisor' },
  postal_agent:       { area: 'postal',         level: 'field' },
  postal_clerk:       { area: 'postal',         level: 'desk' },
  postal_dispatcher:  { area: 'postal',         level: 'desk' },
  postal_supervisor:  { area: 'postal',         level: 'supervisor' },
  support:            { area: 'administration', level: 'desk' },
  data_steward:       { area: 'administration', level: 'desk' },
  auditor:            { area: 'administration', level: 'desk' },
  moderator:          { area: 'administration', level: 'desk' },
  admin:              { area: 'administration', level: 'supervisor' },
} as const satisfies Record<Role, { area: RoleArea; level: RoleLevel }>;

const RANK: Record<RoleLevel, number> = { member: 0, field: 1, desk: 2, supervisor: 3 };

/** The roles of an area at or above a level, e.g. rolesIn('emergency', 'desk') */
export const rolesIn = (area: RoleArea, minLevel: RoleLevel = 'field'): Role[] =>
  (Object.keys(ROLE_GROUPS) as Role[]).filter(
    (role) => ROLE_GROUPS[role].area === area && RANK[ROLE_GROUPS[role].level] >= RANK[minLevel],
  );

/** Like the database's has_area_level(): whether any of the roles is in the area at or above the level */
export const hasAreaLevel = (roles: readonly Role[], area: RoleArea, minLevel: RoleLevel = 'field') =>
  roles.some((role) => {
    const group = ROLE_GROUPS[role];
    return group?.area === area && RANK[group.level] >= RANK[minLevel];
  });
