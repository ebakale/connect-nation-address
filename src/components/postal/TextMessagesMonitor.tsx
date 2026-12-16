// Postal administration: the text messages (SMS) sent about parcels over the
// last week, and the ones that did not reach people, with why. Supervisors
// follow up on failures (a wrong phone number, messages not set up) here.
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { SmsMessage } from '@/types/postal';
import { REASONS, TONE } from '@/lib/smsLabels';

const STATUSES: SmsMessage['status'][] = ['sent', 'pending', 'sending', 'failed', 'skipped'];

interface Row {
  id: string;
  event: SmsMessage['event'];
  status: SmsMessage['status'];
  phone: string | null;
  last_error: string | null;
  created_at: string;
  delivery_orders: { order_number: string } | null;
}

export const TextMessagesMonitor = () => {
  const { t } = useTranslation('postal');
  const since = new Date(Date.now() - 7 * 24 * 3600_000).toISOString();
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['postal-admin', 'sms', since.slice(0, 13)],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sms_outbox')
        .select('id, event, status, phone, last_error, created_at, delivery_orders(order_number)')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });

  const counts = Object.fromEntries(STATUSES.map((s) => [s, (data ?? []).filter((m) => m.status === s).length]));
  const problems = (data ?? []).filter((m) => m.status === 'failed' || m.status === 'skipped').slice(0, 30);
  const reason = (m: Row) => (m.last_error ? (REASONS[m.last_error] ? t(`sms.reasons.${REASONS[m.last_error]}`) : m.last_error) : '');

  return (
    <Card data-testid="sms-monitor">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
            {t('admin.sms.title')}
          </CardTitle>
          <CardDescription>{t('admin.sms.hint')}</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} aria-label={t('admin.sms.refresh')}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <Skeleton className="h-20 w-full" />}
        {isError && <p className="text-sm text-destructive">{t('admin.sms.couldNotLoad')}</p>}
        {data && (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {STATUSES.map((s) => (
                <div key={s} className="rounded-md border p-2 text-center">
                  <p className="text-xl font-bold">{counts[s]}</p>
                  <Badge variant={TONE[s]} className="mt-1">{t(`sms.status.${s}`)}</Badge>
                </div>
              ))}
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold">{t('admin.sms.problems')}</h4>
              {problems.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('admin.sms.noProblems')}</p>
              ) : (
                <ul className="divide-y rounded-md border">
                  {problems.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-2 text-sm">
                      <span className="font-mono">{m.delivery_orders?.order_number ?? '—'}</span>
                      <span className="text-muted-foreground">{t(`sms.events.${m.event}`)}</span>
                      <Badge variant={TONE[m.status]}>{t(`sms.status.${m.status}`)}</Badge>
                      <span className="basis-full text-xs text-muted-foreground sm:basis-auto">
                        {[reason(m), m.phone, format(new Date(m.created_at), 'dd/MM HH:mm')].filter(Boolean).join(' · ')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
