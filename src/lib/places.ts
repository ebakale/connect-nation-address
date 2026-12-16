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
