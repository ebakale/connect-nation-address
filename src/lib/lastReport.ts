// The emergency report this phone sent last, kept so that closing the page does
// not lose it. The id opens only the report's progress (report_progress,
// migration 20270115120000); what was written and where is not kept here.
export interface SentReport {
  id: string;
  number: string;
  type: string;
  /** When it was sent (ms) */
  at: number;
  /** False when nobody was at their desk in the dispatch centre */
  attended: boolean;
}

const KEY = 'coneg_last_report';
const KEPT_FOR = 12 * 60 * 60_000;

export const readLastReport = (): SentReport | null => {
  try {
    const report = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SentReport | null;
    return report?.id && Date.now() - report.at < KEPT_FOR ? report : null;
  } catch {
    return null;
  }
};

export const saveLastReport = (report: SentReport | null) => {
  try {
    if (report) localStorage.setItem(KEY, JSON.stringify(report));
    else localStorage.removeItem(KEY);
  } catch {
    // Private browsing: the report shows until the page is closed
  }
};
