// Mail from abroad: international (UPU S10) tracking numbers, country names,
// and when an item has waited at customs too long.

/** Tidies a typed tracking number: capitals, no spaces */
export const normalizeS10 = (code: string) => code.toUpperCase().replace(/\s+/g, '');

/** Two letters, eight digits, a check digit, two letters (e.g. RR473124829FR) */
export const isValidS10 = (raw: string): boolean => {
  const code = normalizeS10(raw);
  if (!/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code)) return false;
  const weights = [8, 6, 4, 2, 3, 5, 9, 7];
  const sum = weights.reduce((s, w, i) => s + w * Number(code[2 + i]), 0);
  let check = 11 - (sum % 11);
  if (check === 10) check = 0;
  else if (check === 11) check = 5;
  return check === Number(code[10]);
};

/** The country an S10 number says the item comes from, when it is a real one */
export const countryFromS10 = (raw: string): string | null => {
  const suffix = normalizeS10(raw).slice(-2);
  return COUNTRY_CODES.includes(suffix) && suffix !== 'GQ' ? suffix : null;
};

// ISO 3166-1 country codes, except Equatorial Guinea itself
export const COUNTRY_CODES = (
  'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ ' +
  'CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR ' +
  'GA GB GD GE GH GM GN GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI ' +
  'KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU ' +
  'MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA ' +
  'SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA ' +
  'UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW'
).split(' ');

const regionNames = new Map<string, Intl.DisplayNames>();
/** "France", "Francia"… in the reader's language */
export const countryName = (code: string, language?: string): string => {
  const lang = language || 'en';
  let names = regionNames.get(lang);
  if (!names) {
    try {
      names = new Intl.DisplayNames([lang], { type: 'region' });
    } catch {
      return code;
    }
    regionNames.set(lang, names);
  }
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
};

/** After this many days at customs, supervisors are asked to decide */
export const CUSTOMS_OVERDUE_DAYS = 30;

export const daysSince = (iso: string, now = new Date()) =>
  Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));

export const isOverdueAtCustoms = (receivedAt: string, now = new Date()) =>
  daysSince(receivedAt, now) > CUSTOMS_OVERDUE_DAYS;
