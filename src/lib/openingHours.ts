// A post office's opening hours, stored in one language-neutral form so they
// can be shown in each person's language:
//   "mon-fri 08:00-16:00; sat 09:00-13:00; sun closed"
// Hours saved before this form (free text) are shown as they were written.

export type DayGroup = 'mon-fri' | 'sat' | 'sun';
export const DAY_GROUPS: DayGroup[] = ['mon-fri', 'sat', 'sun'];

export interface DayHours {
  closed: boolean;
  open: string;   // HH:MM
  close: string;  // HH:MM
}
export type OpeningHours = Record<DayGroup, DayHours>;

export const DEFAULT_HOURS: OpeningHours = {
  'mon-fri': { closed: false, open: '08:00', close: '16:00' },
  sat: { closed: false, open: '09:00', close: '13:00' },
  sun: { closed: true, open: '09:00', close: '13:00' },
};

/** Every half hour from 06:00 to 22:00 */
export const TIME_STEPS: string[] = Array.from({ length: 33 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The stored form; null when the text is not in it (older free text) */
export const parseOpeningHours = (text: string | null | undefined): OpeningHours | null => {
  if (!text?.trim()) return null;
  const parts = text.split(';').map((p) => p.trim()).filter(Boolean);
  const out: Partial<OpeningHours> = {};
  for (const part of parts) {
    const m = part.match(/^(mon-fri|sat|sun)\s+(closed|(\d{2}:\d{2})-(\d{2}:\d{2}))$/);
    if (!m) return null;
    const group = m[1] as DayGroup;
    if (m[2] === 'closed') out[group] = { ...DEFAULT_HOURS[group], closed: true };
    else {
      if (!TIME.test(m[3]) || !TIME.test(m[4]) || m[3] >= m[4]) return null;
      out[group] = { closed: false, open: m[3], close: m[4] };
    }
  }
  if (!DAY_GROUPS.every((g) => out[g])) return null;
  return out as OpeningHours;
};

export const serializeOpeningHours = (hours: OpeningHours): string =>
  DAY_GROUPS.map((g) => (hours[g].closed ? `${g} closed` : `${g} ${hours[g].open}-${hours[g].close}`)).join('; ');

/**
 * The hours as people read them, in their language: "Mon–Fri 08:00–16:00 ·
 * Sat 09:00–13:00 · Sun closed". Older free text is shown as written.
 */
export const formatOpeningHours = (text: string | null | undefined, t: (key: string) => string): string => {
  const hours = parseOpeningHours(text);
  if (!hours) return text ?? '';
  return DAY_GROUPS.map((g) =>
    `${t(`postal:openingHours.days.${g}`)} ${hours[g].closed ? t('postal:openingHours.closed') : `${hours[g].open}–${hours[g].close}`}`,
  ).join(' · ');
};
