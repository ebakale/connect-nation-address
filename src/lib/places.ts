// The regions and towns of Equatorial Guinea, spelled one way for the whole app.
//
// Review and field-visit areas are matched against the region and city of each
// request (src/lib/reviewScope.ts, migration 20261228120000), so the same place
// must be written the same way everywhere. Forms pick places from this list,
// and placeKey() makes a spelling that differs only in accents, dashes, case or
// spaces count as the same place ("Kie Ntem" = "Kié-Ntem"). The database
// applies the same comparison (normalize_place, migration 20261229120000).
//
// These names are the ones the address codes use (src/lib/uacGenerator.ts).

export const CITIES_BY_REGION = {
  'Annobón': ['San Antonio de Palé'],
  'Bioko Norte': ['Malabo', 'Rebola', 'Baney'],
  'Bioko Sur': ['Luba', 'Riaba', 'Moca'],
  'Centro Sur': ['Evinayong', 'Acurenam', 'Niefang'],
  'Djibloho': ['Ciudad de la Paz'],
  'Kié-Ntem': ['Ebebiyín', 'Mikomeseng', 'Ncue', 'Nsork Nsomo'],
  'Litoral': ['Bata', 'Mbini', 'Kogo', 'Acalayong'],
  'Wele-Nzas': ['Mongomo', 'Añisoc', 'Aconibe', 'Nsok'],
} as const satisfies Record<string, readonly string[]>;

export type Region = keyof typeof CITIES_BY_REGION;
export const REGIONS = Object.keys(CITIES_BY_REGION) as Region[];

/** Spellings seen in older lists and data, and the place they mean */
const ALIASES: Record<string, string> = {
  'nsonk nsomo': 'Nsork Nsomo',
  'nsok nsomo': 'Nsork Nsomo',
  'nsork': 'Nsok',
  'micomeseng': 'Mikomeseng',
  'anisok': 'Añisoc',
  'ciudad de la paz oyala': 'Ciudad de la Paz',
  'oyala': 'Ciudad de la Paz',
};

/** A place name reduced for comparing: no accents, dashes, case or extra spaces */
export const placeKey = (name: string | null | undefined) =>
  (name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[-_.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const REGION_BY_KEY = new Map(REGIONS.map((r) => [placeKey(r), r]));
const CITY_BY_KEY = new Map(
  Object.values(CITIES_BY_REGION).flat().map((c) => [placeKey(c), c as string]),
);

/** The list's spelling of a region, or null if it is not one */
export const canonicalRegion = (name: string | null | undefined): Region | null =>
  REGION_BY_KEY.get(placeKey(name)) ?? null;

/** The list's spelling of a town, or null if it is not one */
export const canonicalCity = (name: string | null | undefined): string | null => {
  const key = placeKey(name);
  return CITY_BY_KEY.get(key) ?? (ALIASES[key] ? ALIASES[key] : null);
};

/** The region a town is in */
export const regionOfCity = (city: string | null | undefined): Region | null => {
  const town = canonicalCity(city);
  if (!town) return null;
  return REGIONS.find((r) => (CITIES_BY_REGION[r] as readonly string[]).includes(town)) ?? null;
};

/** The towns of a region (none for an unknown region) */
export const citiesOf = (region: string | null | undefined): readonly string[] => {
  const r = canonicalRegion(region);
  return r ? CITIES_BY_REGION[r] : [];
};

/** Whether two names mean the same place */
export const samePlace = (a: string | null | undefined, b: string | null | undefined) => {
  if (!a || !b) return false;
  const ka = placeKey(canonicalCity(a) ?? canonicalRegion(a) ?? a);
  const kb = placeKey(canonicalCity(b) ?? canonicalRegion(b) ?? b);
  return ka === kb;
};

/**
 * Where each town is (its centre, approximately: enough to open a map on it).
 * A region opens on the average of its towns.
 */
const TOWN_CENTERS: Record<string, { lat: number; lng: number }> = {
  'San Antonio de Palé': { lat: -1.407, lng: 5.632 },
  'Malabo': { lat: 3.752, lng: 8.774 },
  'Rebola': { lat: 3.716, lng: 8.835 },
  'Baney': { lat: 3.700, lng: 8.913 },
  'Luba': { lat: 3.457, lng: 8.553 },
  'Riaba': { lat: 3.392, lng: 8.766 },
  'Moca': { lat: 3.344, lng: 8.661 },
  'Evinayong': { lat: 1.437, lng: 10.567 },
  'Acurenam': { lat: 1.033, lng: 10.650 },
  'Niefang': { lat: 1.833, lng: 10.233 },
  'Ciudad de la Paz': { lat: 1.583, lng: 10.817 },
  'Ebebiyín': { lat: 2.151, lng: 11.335 },
  'Mikomeseng': { lat: 2.136, lng: 10.613 },
  'Ncue': { lat: 2.033, lng: 10.917 },
  'Nsork Nsomo': { lat: 1.950, lng: 11.117 },
  'Bata': { lat: 1.863, lng: 9.767 },
  'Mbini': { lat: 1.574, lng: 9.614 },
  'Kogo': { lat: 1.083, lng: 9.700 },
  'Acalayong': { lat: 1.083, lng: 10.033 },
  'Mongomo': { lat: 1.627, lng: 11.317 },
  'Añisoc': { lat: 1.866, lng: 10.766 },
  'Aconibe': { lat: 1.300, lng: 10.933 },
  'Nsok': { lat: 1.133, lng: 11.267 },
};

/** The centre of a town or region on the list, or null */
export const placeCenter = (name: string | null | undefined): { lat: number; lng: number } | null => {
  const town = canonicalCity(name);
  if (town && TOWN_CENTERS[town]) return TOWN_CENTERS[town];
  const towns = citiesOf(name).map((c) => TOWN_CENTERS[c]).filter(Boolean);
  if (!towns.length) return null;
  return {
    lat: towns.reduce((sum, p) => sum + p.lat, 0) / towns.length,
    lng: towns.reduce((sum, p) => sum + p.lng, 0) / towns.length,
  };
};

/** The town nearest to a position, to suggest it; null when none on the list is within 40 km */
export const nearestTown = (lat: number, lng: number): { city: string; region: Region } | null => {
  let best: { city: string; km: number } | null = null;
  for (const [city, at] of Object.entries(TOWN_CENTERS)) {
    const km = 111 * Math.hypot(at.lat - lat, (at.lng - lng) * Math.cos((lat * Math.PI) / 180));
    if (km <= 40 && (!best || km < best.km)) best = { city, km };
  }
  const region = best && regionOfCity(best.city);
  return best && region ? { city: best.city, region } : null;
};
