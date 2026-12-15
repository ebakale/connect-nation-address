// Rule-based checks for an address request.
//
// The checks only sort a request for the reviewer: "ok" (nothing found),
// "review" (something to look at) or "problem" (something is wrong). They never
// approve or reject anything; a verifier, registrar or administrator always
// decides. Each check has an id the review screens translate, so the
// results read the same in English, Spanish and French.

export type CheckStatus = 'pass' | 'warn' | 'fail';
export type CheckLevel = 'ok' | 'review' | 'problem';

export interface Check {
  id: string;
  status: CheckStatus;
  /** Numbers shown in the message, such as how many duplicates */
  params?: Record<string, number | string>;
}

export interface AddressCheck {
  method: 'rules';
  version: 1;
  level: CheckLevel;
  checks: Check[];
  checkedAt: string;
  checkedBy: string | null;
}

export interface RequestFields {
  street?: string | null;
  landmark?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  justification?: string | null;
  description?: string | null;
}

export interface DuplicateCheck {
  has_duplicates?: boolean;
  coordinate_duplicates?: { count?: number } | null;
  address_duplicates?: { count?: number } | null;
}

type Area = 'bioko' | 'mainland' | 'annobon';

// Coarse boxes around the three parts of the country, with a margin of a few
// kilometres. Good enough to tell an island from the mainland, or a position
// outside the country; not a border check.
const AREAS: Record<Area, { minLat: number; maxLat: number; minLng: number; maxLng: number }> = {
  bioko: { minLat: 3.15, maxLat: 3.85, minLng: 8.35, maxLng: 9.0 },
  // Río Muni, with Corisco and the Elobey islands
  mainland: { minLat: 0.8, maxLat: 2.4, minLng: 9.2, maxLng: 11.4 },
  annobon: { minLat: -1.55, maxLat: -1.3, minLng: 5.55, maxLng: 5.7 },
};

const REGION_AREA: Record<string, Area> = {
  'bioko norte': 'bioko',
  'bioko sur': 'bioko',
  annobon: 'annobon',
  litoral: 'mainland',
  'centro sur': 'mainland',
  'kie ntem': 'mainland',
  'wele nzas': 'mainland',
  djibloho: 'mainland',
};

// Accents, case, dashes and extra spaces do not matter: "Kié-Ntem" = "Kie Ntem"
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-\s]+/g, ' ').trim();
const filled = (s: unknown) => typeof s === 'string' && s.trim() !== '';
const num = (v: unknown) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function areaOf(lat: number, lng: number): Area | null {
  for (const [area, b] of Object.entries(AREAS) as [Area, (typeof AREAS)[Area]][]) {
    if (lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng) return area;
  }
  return null;
}

export function regionArea(region: string | null | undefined): Area | null {
  return region ? REGION_AREA[plain(region)] ?? null : null;
}

const COUNTRY_NAMES = ['equatorial guinea', 'guinea ecuatorial', 'guinee equatoriale', 'gq'];

export function checkRequest(request: RequestFields, duplicates: DuplicateCheck | null, checkedBy: string | null, now = new Date()): AddressCheck {
  const checks: Check[] = [];
  const add = (id: string, status: CheckStatus, params?: Check['params']) => checks.push(params ? { id, status, params } : { id, status });

  // Where it is: a street, or a landmark when the street has no name
  add('place', filled(request.street) || filled(request.landmark) ? 'pass' : 'fail');
  add('town', filled(request.city) ? 'pass' : 'fail');

  const area = regionArea(request.region);
  if (!filled(request.region)) add('region', 'fail');
  else if (area) add('region', 'pass');
  else add('region', 'warn', { region: String(request.region).trim() });

  add('country', filled(request.country) && COUNTRY_NAMES.includes(plain(request.country as string)) ? 'pass' : 'fail');

  const lat = num(request.latitude);
  const lng = num(request.longitude);
  if (lat === null || lng === null || (lat === 0 && lng === 0)) {
    add('gps', 'fail');
  } else {
    const at = areaOf(lat, lng);
    if (!at) {
      add('gps', 'fail');
    } else {
      add('gps', 'pass');
      // The position is on the island or mainland its region belongs to
      if (area) add('gpsRegion', at === area ? 'pass' : 'fail', at === area ? undefined : { at });
    }
  }

  const near = duplicates?.coordinate_duplicates?.count ?? 0;
  const same = duplicates?.address_duplicates?.count ?? 0;
  // The duplicate search can fail; then say it was not done rather than "none found"
  if (!duplicates) add('duplicatesUnchecked', 'warn');
  else add('duplicates', near > 0 || same > 0 ? 'warn' : 'pass', { near, same });

  add('reason', filled(request.justification) || filled(request.description) ? 'pass' : 'warn');

  const level: CheckLevel = checks.some((c) => c.status === 'fail') ? 'problem' : checks.some((c) => c.status === 'warn') ? 'review' : 'ok';
  return { method: 'rules', version: 1, level, checks, checkedAt: now.toISOString(), checkedBy };
}
