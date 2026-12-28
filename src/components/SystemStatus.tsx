// System status: one page that says whether everything works, with what needs
// attention first. The figures come from system_status() (migration 20270119120000).
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNowStrict } from 'date-fns';
import { AlertTriangle, CheckCircle, Loader2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { MoveOwnershipDocuments } from '@/components/admin/MoveOwnershipDocuments';
import { DownloadRecord } from '@/components/accounts/DownloadRecord';
import { Fold } from '@/components/review/AddressReviews';
import { SmsLookupLog } from '@/components/SmsLookupLog';
import { Button } from '@/components/ui/button';

interface Job { name: string; active: boolean; last_run: string | null; last_status: 'succeeded' | 'failed' | null; message: string | null; failures: number }
export interface SystemState {
  scheduler: boolean;
  jobs: Job[];
  sms: { sent: number; failed: number; not_set_up: number; stuck: number };
  lookups: { total: number; suspects: { phone: string; misses: number; limited: number; last: string }[] };
  last_cleanup: string | null;
  public_documents: number;
  checked_at: string;
}

/** The jobs ConEG sets up, and after how many minutes without running one is late */
const JOBS: Record<string, number> = { 'send-sms': 15, 'escalate-unanswered-backup': 15, 'forget-old-sms-lookups': 26 * 60, 'archive-old-rejected': 35 * 24 * 60 };
/** Old rejected requests are archived every month */
const CLEANUP_DAYS = 35;

type JobState = 'ok' | 'waiting' | 'missing' | 'off' | 'failed' | 'late';
/** How a job is doing; `every` is unknown for jobs set up by someone else */
export const jobState = (job: Job | undefined, every: number | undefined, now = Date.now()): JobState => {
  if (!job) return 'missing';
  if (!job.active) return 'off';
  if (job.last_status === 'failed') return 'failed';
  if (!job.last_run) return 'waiting';
  return every && now - new Date(job.last_run).getTime() > every * 60_000 ? 'late' : 'ok';
};

export const SystemStatus = () => {
  const { t } = useTranslation('system');
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['system-status'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data: state, error } = await supabase.rpc('system_status');
      if (error) throw error;
      return state as unknown as SystemState;
    },
  });
  if (isError && !data) return <div role="alert" className="space-y-3 py-8 text-center"><p>{t('status.failed')}</p><Button variant="outline" onClick={() => refetch()}>{t('retry')}</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-12 h-8 w-8 animate-spin text-muted-foreground" />;

  const ago = (date: string) => formatDistanceToNowStrict(new Date(date), { addSuffix: true });
  const names = [...new Set([...Object.keys(JOBS), ...data.jobs.map((j) => j.name)])];
  const jobs = names.map((name) => { const job = data.jobs.find((j) => j.name === name); return { name, job, state: jobState(job, JOBS[name]) }; });
  const badJobs = jobs.filter((j) => j.state !== 'ok' && j.state !== 'waiting');
  const smsWrong = (['not_set_up', 'stuck', 'failed'] as const).filter((k) => data.sms[k] > 0);
  // Just scheduled: its first day of the month has not come yet
  const cleanupWaits = !data.last_cleanup && jobs.some((j) => j.name === 'archive-old-rejected' && j.state === 'waiting');
  const cleanupLate = !cleanupWaits && (!data.last_cleanup || Date.now() - new Date(data.last_cleanup).getTime() > CLEANUP_DAYS * 86_400_000);

  const checks: { key: string; ok: boolean; text: ReactNode; more?: ReactNode }[] = [
    {
      key: 'jobs', ok: data.scheduler && badJobs.length === 0,
      text: data.scheduler ? (
        <ul className="space-y-1">
          {jobs.map(({ name, job, state }) => (
            <li key={name} className={state === 'ok' || state === 'waiting' ? '' : 'text-destructive'}>
              {t(`status.jobs.names.${name}`, { defaultValue: name })}: {t(`status.jobs.${state}`)}{job?.last_run && ` (${ago(job.last_run)})`}
              {job && job.failures > 0 && ` · ${t('status.jobs.failures', { count: job.failures })}`}
              {job?.message && <span className="block break-words font-mono text-xs">{job.message}</span>}
            </li>
          ))}
        </ul>
      ) : t('status.jobs.noScheduler'),
    },
    {
      key: 'sms', ok: smsWrong.length === 0,
      text: smsWrong.length === 0 ? t('status.sms.ok', { count: data.sms.sent }) : smsWrong.map((k) => <p key={k}>{t(`status.sms.${k}`, { count: data.sms[k] })}</p>),
      more: smsWrong.length > 0 && <Link className="text-sm font-medium text-primary underline" to="/postal?tab=admin">{t('status.sms.see')}</Link>,
    },
    {
      key: 'lookups', ok: data.lookups.suspects.length === 0,
      text: data.lookups.suspects.length === 0 ? t('status.lookups.ok', { count: data.lookups.total }) : (
        <ul className="space-y-1">
          {data.lookups.suspects.slice(0, 5).map((s) => <li key={s.phone}><span className="font-mono">{s.phone}</span>: {t('status.lookups.suspect', { misses: s.misses, limited: s.limited })}</li>)}
        </ul>
      ),
      more: <Fold title={t('status.lookups.all')}><SmsLookupLog /></Fold>,
    },
    { key: 'cleanup', ok: !cleanupLate, text: data.last_cleanup ? t('status.cleanup.last', { time: ago(data.last_cleanup) }) : t(cleanupWaits ? 'status.cleanup.waiting' : 'status.cleanup.never') },
    // A one-time job: it is only here while something is left to do
    ...(data.public_documents > 0 ? [{
      key: 'documents', ok: false, text: t('status.documents.left', { count: data.public_documents }), more: <MoveOwnershipDocuments onDone={() => refetch()} />,
    }] : []),
  ];
  const wrong = checks.filter((c) => !c.ok).length;

  return (
    <div className="space-y-4">
      <div className={`flex items-center gap-3 rounded-lg p-4 ${wrong ? 'bg-destructive/10' : 'bg-primary/10'}`} role="status" data-testid="system-summary">
        {wrong ? <AlertTriangle className="h-6 w-6 shrink-0 text-destructive" aria-hidden="true" /> : <CheckCircle className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />}
        <p className="flex-1 font-semibold">{wrong ? t('status.wrong', { count: wrong }) : t('status.fine')}</p>
        <Button variant="ghost" size="icon" aria-label={t('status.refresh')} onClick={() => refetch()}><RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /></Button>
      </div>
      <ul className="space-y-3">
        {[...checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c) => (
          <li key={c.key} className="space-y-3 rounded-lg border bg-card p-4" data-testid={`check-${c.key}`} data-ok={c.ok}>
            <div className="flex gap-3">
              {c.ok ? <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-label={t('status.good')} /> : <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-label={t('status.bad')} />}
              <div className="min-w-0 space-y-1 text-sm"><h3 className="text-base font-semibold">{t(`status.${c.key}.title`)}</h3>{c.text}</div>
            </div>
            {c.more}
          </li>
        ))}
      </ul>
      <Fold title={t('status.downloads.title')}><DownloadRecord /></Fold>
    </div>
  );
};
