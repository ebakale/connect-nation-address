// Homes and premises inside a building. A building entrance has one address
// code (UAC); each apartment, shop or office inside it is a floor and a door,
// kept as a short text: "3-B" (floor 3, door B), "0-B" (ground floor), "5"
// (door 5, no floors). The database reads it the same way
// (normalize_unit_code, migration 20270102120000).
import type { TFunction } from 'i18next';

const UNIT = /^(?:(-?[0-9]{1,2})-)?([A-Z0-9]{1,6})$/;

/** Floors offered when choosing one: two basements, ground floor, 30 floors */
export const FLOORS = Array.from({ length: 33 }, (_, i) => i - 2);

/** "03 - b" → "3-B"; null when it is not a floor and door */
export const normalizeUnit = (text: string | null | undefined): string | null => {
  const m = UNIT.exec((text ?? '').toUpperCase().replace(/\s/g, ''));
  if (!m) return null;
  const door = m[2].replace(/^0+(?=[0-9])/, '');
  return m[1] === undefined ? door : `${Number(m[1])}-${door}`;
};

/** The unit from its two parts; the floor is null in a building without floors */
export const unitFrom = (floor: number | null, door: string): string | null => {
  const clean = door.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean ? normalizeUnit(floor === null ? clean : `${floor}-${clean}`) : null;
};

export const parseUnit = (unit: string | null | undefined): { floor: number | null; door: string } | null => {
  const m = UNIT.exec(unit ?? '');
  return m ? { floor: m[1] === undefined ? null : Number(m[1]), door: m[2] } : null;
};

export const floorName = (floor: number, t: TFunction) =>
  floor === 0 ? t('address:units.groundFloor') : floor < 0 ? t('address:units.basement', { floor: -floor }) : t('address:units.floor', { floor });

/** "Planta 3, puerta B"; a text written before units existed is shown as it is */
export const formatUnit = (unit: string | null | undefined, t: TFunction): string => {
  if (!unit) return '';
  const parsed = parseUnit(unit);
  if (!parsed) return unit;
  const door = t('address:units.door', { door: parsed.door });
  return parsed.floor === null ? door.charAt(0).toUpperCase() + door.slice(1) : `${floorName(parsed.floor, t)}, ${door}`;
};
