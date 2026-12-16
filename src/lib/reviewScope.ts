// The area whose address requests a reviewer (verifier or registrar) decides.
//
// It comes only from the reviewing roles' own scopes: a person who is also a
// police dispatcher for Bata does not review Bata's addresses only because of
// that. A reviewing role with no area (or "national") covers the whole country.
// Admins and registry admins see everything; they oversee the reviews.
// The database applies the same rule (reviewer_covers_area in the migration
// 20261228120000), so these filters only keep the screens in step with it.
import { useMemo } from 'react';
import { useUserRole, type RoleMetadata, type UserRole } from '@/hooks/useUserRole';
import { canonicalCity, canonicalRegion, samePlace } from '@/lib/places';

export interface ReviewArea {
  kind: 'region' | 'city';
  value: string;
}

/** null: the whole country. Otherwise the regions and cities covered. */
export type ReviewScope = ReviewArea[] | null;

const REVIEW_ROLES = ['verifier', 'registrar'] as const;

export const reviewScope = (
  roles: readonly string[],
  scopesByRole: Partial<Record<NonNullable<UserRole>, RoleMetadata[]>>,
): ReviewScope => {
  if (roles.includes('admin') || roles.includes('ndaa_admin')) return null;
  const areas: ReviewArea[] = [];
  for (const role of REVIEW_ROLES) {
    if (!roles.includes(role)) continue;
    const places = (scopesByRole[role] ?? []).filter((m) =>
      ['region', 'province', 'city', 'national', 'geographic'].includes(m.scope_type));
    // A reviewing role without an area, or with a national one, covers everything
    if (places.length === 0 || places.some((m) => m.scope_type === 'national')) return null;
    for (const m of places) {
      if (!m.scope_value) continue;
      // "geographic" names a place that may be a city or a region
      // Areas are written as the place list spells them (src/lib/places.ts)
      const asCity = canonicalCity(m.scope_value) ?? m.scope_value;
      const asRegion = canonicalRegion(m.scope_value) ?? m.scope_value;
      if (m.scope_type === 'geographic') areas.push({ kind: 'city', value: asCity }, { kind: 'region', value: asRegion });
      else if (m.scope_type === 'city') areas.push({ kind: 'city', value: asCity });
      else areas.push({ kind: 'region', value: asRegion });
    }
  }
  return areas.length ? areas : null;
};

/**
 * The signed-in reviewer's area (see reviewScope), and whether the roles it
 * comes from have loaded. Each useUserRole call loads on its own, so lists
 * must wait for this `ready`, not another call's, before reading requests.
 */
export const useReviewScope = (): { scope: ReviewScope; ready: boolean } => {
  const { roles, scopesByRole, loading, rolesReady } = useUserRole();
  const scope = useMemo(() => reviewScope(roles, scopesByRole), [roles, scopesByRole]);
  return { scope, ready: !loading && rolesReady };
};

/** Quotes a value for a PostgREST or= filter */
const quote = (value: string) => `"${value.replace(/["\\]/g, '\\$&')}"`;

/**
 * The PostgREST filter for requests in the area, for query.or(...): region or
 * city equal to one of the areas, ignoring case. null for the whole country.
 */
export const reviewScopeFilter = (scope: ReviewScope): string | null =>
  scope ? scope.map((a) => `${a.kind}.ilike.${quote(a.value)}`).join(',') : null;

/** Whether a request is in the area (for lists already loaded) */
export const inReviewScope = (scope: ReviewScope, place: { region?: string | null; city?: string | null }) =>
  !scope || scope.some((a) => samePlace(place[a.kind], a.value));
