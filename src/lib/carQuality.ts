// The quality score of the citizen address register (CAR), in one place so
// every screen shows the same figure.
//
// 40% addresses confirmed, 30% addresses not rejected, 30% free of duplicate
// person records (each duplicate takes 5 points off that part). The parts are
// combined before rounding. With no citizen addresses there is no score: the
// screens say so rather than show a figure made from nothing.

export const QUALITY_WEIGHTS = { confirmed: 40, notRejected: 30, duplicateFree: 30 } as const;
export const POINTS_PER_DUPLICATE = 5;

export interface CarQualityCounts {
  totalCitizenAddresses: number;
  confirmedAddresses: number;
  rejectedAddresses: number;
  duplicatePersonRecords: number;
}

export interface CarQuality {
  /** Each part and the overall score, as whole percentages (0–100) */
  confirmed: number;
  notRejected: number;
  duplicateFree: number;
  overall: number;
  /** Share of addresses rejected, for showing the rate itself */
  rejected: number;
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

export function carQuality(counts: CarQualityCounts | null | undefined): CarQuality | null {
  if (!counts || !(counts.totalCitizenAddresses > 0)) return null;
  const total = counts.totalCitizenAddresses;
  const confirmed = clamp((counts.confirmedAddresses / total) * 100);
  const rejected = clamp((counts.rejectedAddresses / total) * 100);
  const notRejected = 100 - rejected;
  const duplicateFree = clamp(100 - Math.max(0, counts.duplicatePersonRecords) * POINTS_PER_DUPLICATE);
  const overall =
    confirmed * (QUALITY_WEIGHTS.confirmed / 100) +
    notRejected * (QUALITY_WEIGHTS.notRejected / 100) +
    duplicateFree * (QUALITY_WEIGHTS.duplicateFree / 100);
  return {
    confirmed: Math.round(confirmed),
    notRejected: Math.round(notRejected),
    duplicateFree: Math.round(duplicateFree),
    overall: Math.round(overall),
    rejected: Math.round(rejected),
  };
}
