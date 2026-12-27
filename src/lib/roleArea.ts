// The area a person works in, taken from the roles of one kind of work only.
//
// A person can hold roles in several areas of work, each with its own scope: a
// police dispatcher for Bata who is also a verifier for Bioko Norte. Each
// screen must use the scope of the roles it serves; reading "the first city of
// any role" gave the dispatch board the verifier's area, or the review screens
// the dispatcher's city. Reviewers have their own rule (src/lib/reviewScope.ts).
// Areas are returned as the place list spells them (src/lib/places.ts).
import { canonicalCity, canonicalRegion, citiesOf } from '@/lib/places';

export const POLICE_ROLES = ['police_dispatcher', 'police_supervisor', 'police_operator'] as const;
export const POSTAL_ROLES = ['postal_clerk', 'postal_agent', 'postal_dispatcher', 'postal_supervisor'] as const;
export const REGISTRY_ROLES = ['verifier', 'registrar'] as const;
export const FIELD_AGENT_ROLES = ['field_agent'] as const;

export interface RoleScope {
  scope_type: string;
  scope_value: string;
}

type ScopesByRole = Partial<Record<string, readonly RoleScope[]>>;
const PLACE_TYPES = ['city', 'region', 'province', 'geographic'];

/** user_roles rows (role, user_role_metadata) as scopes by role */
export const scopesFromRows = (rows: readonly { role: string; user_role_metadata?: readonly RoleScope[] | null }[] | null | undefined): ScopesByRole => {
  const out: Record<string, RoleScope[]> = {};
  for (const r of rows ?? []) out[r.role] = [...(out[r.role] ?? []), ...(r.user_role_metadata ?? [])];
  return out;
};

// One object per area, so screens that re-read data when the area changes
// (effects that depend on it) do not re-read on every render
const known = new Map<string, RoleScope>();
const spelled = (m: RoleScope): RoleScope => {
  const value = (m.scope_type === 'city' ? canonicalCity(m.scope_value) : canonicalRegion(m.scope_value))
    ?? canonicalCity(m.scope_value) ?? canonicalRegion(m.scope_value) ?? m.scope_value;
  const key = `${m.scope_type}|${value}`;
  if (!known.has(key)) known.set(key, { scope_type: m.scope_type, scope_value: value });
  return known.get(key)!;
};

/**
 * The place scope of the first of these roles that has one (a city, region,
 * province or "geographic" place), or null: no place scope means the whole
 * country, as does a "national" scope on any of them.
 */
export const areaOfRoles = (byRole: ScopesByRole, roles: readonly string[], types: readonly string[] = PLACE_TYPES): RoleScope | null => {
  const scopes = roles.flatMap((r) => byRole[r] ?? []);
  if (scopes.some((m) => m.scope_type === 'national')) return null;
  const found = scopes.find((m) => types.includes(m.scope_type) && m.scope_value);
  return found ? spelled(found) : null;
};

/** The city of the first of these roles that has one */
export const cityOfRoles = (byRole: ScopesByRole, roles: readonly string[]): string | null =>
  areaOfRoles(byRole, roles, ['city'])?.scope_value ?? null;

/** Every place scope of these roles (none when any of them is national) */
export const areasOfRoles = (byRole: ScopesByRole, roles: readonly string[], types: readonly string[] = PLACE_TYPES): string[] => {
  const scopes = roles.flatMap((r) => byRole[r] ?? []);
  if (scopes.some((m) => m.scope_type === 'national')) return [];
  return [...new Set(scopes.filter((m) => types.includes(m.scope_type) && m.scope_value).map((m) => spelled(m).scope_value))];
};

/** The towns of an area: the city itself, or those of the region; null for no area */
export const citiesInArea = (area: RoleScope | null | undefined): string[] | null => {
  if (!area) return null;
  const towns = citiesOf(area.scope_value);
  return towns.length ? [...towns] : [area.scope_value];
};

/** Whether someone with these areas works anywhere within (or around) another area */
export const areasMeet = (theirs: readonly RoleScope[] | null | undefined, area: RoleScope): boolean => {
  if (area.scope_type === 'national' || !theirs?.length || theirs.some((m) => m.scope_type === 'national')) return true;
  const mine = citiesInArea(spelled(area)) ?? [];
  return theirs.some((m) => (citiesInArea(spelled(m)) ?? []).some((c) => mine.includes(c)));
};
