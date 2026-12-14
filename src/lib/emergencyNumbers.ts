// Equatorial Guinea's emergency telephone numbers. Every screen that shows or
// dials one reads it from here, and texts take it as {{number}}, so changing
// a number here changes it everywhere.
//
// Confirmed by the project owner on 14 December 2026 (the numbers the public
// website already showed). Published lists disagree about these numbers, so
// confirm any change with the national authorities first.
export const EMERGENCY_NUMBERS = {
  police: '114',
  fire: '115',
  medical: '116',
} as const;

export type EmergencyService = keyof typeof EMERGENCY_NUMBERS;

/** In the order they are listed on screen */
export const EMERGENCY_SERVICES: readonly EmergencyService[] = ['police', 'fire', 'medical'];
