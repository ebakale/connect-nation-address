// After sending: the report's number and what has really happened with it.
import { useQuery } from '@tanstack/react-query';
import { Check, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import type { SentReport } from '@/lib/lastReport';
import { CallButtons } from './CallButtons';

const STEPS = ['received', 'unit_sent', 'on_the_way', 'on_scene', 'finished'] as const;

export const ReportProgress = ({ report, onNew }: { report: SentReport; onNew: () => void }) => {
  const { t, i18n } = useTranslation('emergency');
  const { data: step, isError } = useQuery({
    queryKey: ['report-progress', report.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('report_progress', { p_report: report.id });
      if (error) throw error;
      return data?.[0]?.step ?? 'received';
    },
    refetchInterval: (query) => (query.state.data === 'finished' ? false : 10_000),
    refetchOnWindowFocus: true,
    retry: false,
  });
  const reached = Math.max(0, STEPS.indexOf((step ?? 'received') as (typeof STEPS)[number]));
  const finished = step === 'finished';
  const nobodyYet = !report.attended && reached === 0;

  return (
    <section className="space-y-5" data-testid="report-progress">
      <div className="space-y-1" role="status">
        <h2 className="text-xl font-bold">{finished ? t('sos.over') : t('sos.sent')}</h2>
        <p className="text-sm text-muted-foreground">
          {t(`types.${report.type}`)} · {t('sos.number', { number: report.number })} ·{' '}
          {new Date(report.at).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>

      {!finished && (
        <div className={cn('space-y-3 rounded-md border p-4', nobodyYet ? 'border-destructive bg-destructive/10' : 'border-destructive/30 bg-destructive/5')}>
          <p className="text-sm font-semibold">{nobodyYet ? t('sos.nobodyOnDuty') : t('sos.callIfWorse')}</p>
          <CallButtons type={report.type} />
        </div>
      )}

      <ol className="space-y-3 rounded-md border bg-card p-4">
        {STEPS.map((name, i) => {
          const done = i <= reached;
          return (
            <li key={name} aria-current={i === reached ? 'step' : undefined} className={cn('flex items-center gap-3', !done && 'text-muted-foreground')}>
              <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2', done ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
                {done && <Check className="h-4 w-4" aria-hidden="true" />}
              </span>
              <span className={cn(i === reached && 'font-semibold')}>{t(`sos.progress.${name}`)}</span>
              {i === reached && !finished && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">{isError ? t('sos.noUpdates') : !finished && t('sos.updatesAlone')}</p>

      <Button variant="outline" className="w-full" onClick={onNew}>{t('sos.another')}</Button>
    </section>
  );
};
