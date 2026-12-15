// Short address codes people can say aloud, e.g. MAL-4821-7: the town's three
// letters, four (in busy towns five) digits and a check digit. The database
// gives each address one (see the address_short_codes migration); this file
// reads them the same way, so a mistyped code is caught before any search.

const DAMM: readonly (readonly number[])[] = [
  [0, 3, 1, 7, 5, 9, 8, 6, 4, 2],
  [7, 0, 9, 2, 1, 5, 4, 8, 6, 3],
  [4, 2, 0, 6, 8, 7, 1, 3, 5, 9],
  [1, 7, 5, 0, 9, 8, 3, 4, 2, 6],
  [6, 1, 2, 3, 0, 4, 5, 9, 7, 8],
  [3, 6, 7, 4, 2, 0, 9, 5, 8, 1],
  [5, 8, 6, 9, 7, 2, 0, 1, 3, 4],
  [8, 9, 4, 5, 3, 6, 2, 0, 1, 7],
  [9, 4, 3, 8, 6, 1, 7, 2, 0, 5],
  [2, 5, 8, 1, 4, 3, 6, 7, 9, 0],
];

/** Damm check digit; a number followed by its check digit gives 0 */
export function dammCheckDigit(digits: string): number | null {
  if (!/^[0-9]+$/.test(digits)) return null;
  let interim = 0;
  for (const ch of digits) interim = DAMM[interim][Number(ch)];
  return interim;
}

const stripAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

export type ShortCodeReading =
  /** Not shaped like a short code (it may be a full code or words) */
  | { kind: 'other' }
  /** Shaped like one but a digit is wrong */
  | { kind: 'invalid' }
  /** A valid short code; `town` is three letters or, if a town name was typed, that name */
  | { kind: 'valid'; code: string | null; town: string; number: string; check: string };

/**
 * Reads a short code as typed or heard: "mal 48 21 7", "MAL48217",
 * "Malabo 4821-7". `code` is the standard form when the town was given as
 * three letters; with a town name the database works out the letters.
 */
export function readShortCode(text: string): ShortCodeReading {
  const compact = stripAccents(text.toUpperCase()).replace(/[^A-Z0-9]/g, '');
  const m = /^([A-Z]{3,})([0-9]{5,6})$/.exec(compact);
  if (!m) return { kind: 'other' };
  const digits = m[2];
  if (dammCheckDigit(digits) !== 0) return { kind: 'invalid' };
  const number = digits.slice(0, -1);
  const check = digits.slice(-1);
  const town = m[1];
  return { kind: 'valid', code: town.length === 3 ? `${town}-${number}-${check}` : null, town, number, check };
}

/** How to say a code: "Malabo · 48 21 · 7" (the town's name when known) */
export function spokenShortCode(code: string, city?: string | null): string {
  const m = /^([A-Z]{3})-([0-9]{4,5})-([0-9])$/.exec(code);
  if (!m) return code;
  const [, letters, number, check] = m;
  const townName = city && stripAccents(city).toUpperCase().replace(/[^A-Z]/g, '').startsWith(letters) ? city : letters;
  const pairs = number.length === 4 ? `${number.slice(0, 2)} ${number.slice(2)}` : `${number.slice(0, 3)} ${number.slice(3)}`;
  return `${townName} · ${pairs} · ${check}`;
}
