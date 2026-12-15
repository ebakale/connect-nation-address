// The rule check of an address request, as the auto-verify-address function
// stores it in address_requests.auto_verification_analysis. It sorts a request
// for the reviewer and never decides anything itself.

export type CheckStatus = 'pass' | 'warn' | 'fail';
export type CheckLevel = 'ok' | 'review' | 'problem';

export interface Check {
  id: string;
  status: CheckStatus;
  params?: Record<string, number | string>;
}

export interface AddressCheck {
  method: 'rules';
  version: number;
  level: CheckLevel;
  checks: Check[];
  checkedAt: string;
  checkedBy: string | null;
  duplicateCheck?: unknown;
}

const LEVELS: CheckLevel[] = ['ok', 'review', 'problem'];
const STATUSES: CheckStatus[] = ['pass', 'warn', 'fail'];

/** The stored rule check, or null when there is none (or only an old AI analysis) */
export function readAddressCheck(value: unknown): AddressCheck | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<AddressCheck>;
  if (v.method !== 'rules' || !LEVELS.includes(v.level as CheckLevel) || !Array.isArray(v.checks)) return null;
  const checks = v.checks.filter((c): c is Check => !!c && typeof c.id === 'string' && STATUSES.includes(c.status));
  return { ...(v as AddressCheck), checks };
}

/**
 * Whether an analysis was written by the old automatic check (an OpenAI score
 * and "fraud risk", or its fallback). Those are kept in the database but no
 * longer shown.
 */
export function isOldAutoCheck(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const method = (value as { method?: unknown }).method;
  return method === 'ai_analysis' || method === 'basic_rules';
}

/** Problems first, then things to look at, then what passed */
export function sortedChecks(check: AddressCheck): Check[] {
  const order: Record<CheckStatus, number> = { fail: 0, warn: 1, pass: 2 };
  return [...check.checks].sort((a, b) => order[a.status] - order[b.status]);
}
