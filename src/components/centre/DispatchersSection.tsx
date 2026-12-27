// Centre manager, "Dispatchers": who is on duty and with how many cases, passing
// cases from one to another, and messages to one or all of them.
import { useState } from 'react';
import i18n, { type TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { EmergencyIncident } from '@/pages/police-dashboard/types';
import type { PoliceDashboardContext } from '@/pages/police-dashboard/usePoliceDashboard';
import { covers, minutesSince, useCentreMessages, useDispatchers, useReassign, useSendMessage, type Dispatcher } from './useCentre';

const EVERYONE = 'everyone';
const DUTY_ORDER = ['active', 'break', 'off'];
const byDuty = (a: Dispatcher, b: Dispatcher) => DUTY_ORDER.indexOf(a.duty) - DUTY_ORDER.indexOf(b.duty) || a.open_incidents - b.open_incidents;

export const DispatchersSection = ({ police }: { police: PoliceDashboardContext }) => {
  const { t } = useTranslation('emergency');
  const { areaIncidents, fetchAreaIncidents } = police;
  const { data, isError, isLoading } = useDispatchers();
  const reassign = useReassign(fetchAreaIncidents);
  const dispatchers = [...(data ?? [])].sort(byDuty);
  const known = new Set(dispatchers.map((d) => d.user_id));
  const orphans = areaIncidents.filter((i) => !i.assigned_operator_id || !known.has(i.assigned_operator_id));

  const pass = (incidents: EmergencyIncident[], to: Dispatcher) => reassign.mutate(
    { incidents: incidents.map((i) => i.id), dispatcher: to.user_id, title: t('centre.dispatchers.passedTitle'), message: t('centre.dispatchers.passedMessage') },
    {
      onSuccess: (count) => toast.success(t('centre.dispatchers.passed', { count, name: to.full_name ?? '' })),
      onError: () => toast.error(t('centre.dispatchers.passFailed')),
    },
  );

  const cases = (list: EmergencyIncident[], from?: string) => (
    <div className="mt-3 space-y-2 border-t pt-3">
      {list.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium">{t('centre.dispatchers.allCases', { count: list.length })}</span>
          <PassTo incidents={list} from={from} dispatchers={dispatchers} busy={reassign.isPending} onPass={pass} />
        </div>
      )}
      {list.map((i) => (
        <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            {i.incident_number} · P{i.priority_level}
            <span className="text-muted-foreground"> · {i.city ?? t('centre.noCity')} · {t('centre.minutes', { value: minutesSince(i.reported_at) })}
              {!i.assigned_units?.length && ` · ${t('centre.dispatchers.noUnit')}`}</span>
          </span>
          <PassTo incidents={[i]} from={from} dispatchers={dispatchers} busy={reassign.isPending} onPass={pass} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2" data-testid="centre-dispatchers">
        <CardHeader>
          <CardTitle className="text-lg">{t('centre.dispatchers.title')}</CardTitle>
          <CardDescription>{t('centre.dispatchers.hint')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
          {!isLoading && !isError && dispatchers.length === 0 && <p className="text-sm text-muted-foreground">{t('centre.dispatchers.none')}</p>}
          {orphans.length > 0 && data && (
            <div className="rounded-md border border-destructive/40 p-3" data-testid="centre-orphans">
              <p className="font-medium text-destructive">{t('centre.dispatchers.orphans', { count: orphans.length })}</p>
              {cases(orphans)}
            </div>
          )}
          {dispatchers.map((d) => {
            const list = areaIncidents.filter((i) => i.assigned_operator_id === d.user_id);
            return (
              <div key={d.user_id} className="rounded-md border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{d.full_name ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">
                      {[d.places.length ? d.places.join(', ') : t('wholeCountry'), dutyNote(d, t)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Their total, which may include cases outside the manager's area */}
                    <span className="text-sm">{t('centre.dispatchers.cases', { count: d.open_incidents })}</span>
                    <Badge variant={d.duty === 'active' ? 'default' : 'secondary'}>{t(`centre.duty.${d.duty}`)}</Badge>
                  </div>
                </div>
                {list.length > 0 && cases(list, d.user_id)}
              </div>
            );
          })}
        </CardContent>
      </Card>
      <Messages dispatchers={dispatchers} />
    </div>
  );
};

const time = (iso: string) => new Date(iso).toLocaleString(i18n.language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const dutyNote = (d: Dispatcher, t: TFunction<'emergency'>) =>
  d.duty === 'off'
    ? d.last_seen ? t('centre.dispatchers.lastSeen', { time: time(d.last_seen) }) : t('centre.dispatchers.neverSeen')
    : d.since ? t('centre.dispatchers.since', { time: time(d.since) }) : '';

/** Picks who takes these cases, among those who cover their towns; it passes them at once */
const PassTo = ({ incidents, from, dispatchers, busy, onPass }: {
  incidents: EmergencyIncident[]; from?: string; dispatchers: Dispatcher[]; busy: boolean;
  onPass: (incidents: EmergencyIncident[], to: Dispatcher) => void;
}) => {
  const { t } = useTranslation('emergency');
  const able = dispatchers.filter((d) => d.user_id !== from && incidents.every((i) => covers(d, i.city)));
  if (able.length === 0) return <span className="text-xs text-muted-foreground">{t('centre.dispatchers.nobodyElse')}</span>;
  return (
    <Select value="" disabled={busy} onValueChange={(id) => { const to = able.find((d) => d.user_id === id); if (to) onPass(incidents, to); }}>
      <SelectTrigger className="h-8 w-44" aria-label={t('centre.dispatchers.passCases', { cases: incidents.map((i) => i.incident_number).join(', ') })}>
        <SelectValue placeholder={t('centre.dispatchers.passTo')} />
      </SelectTrigger>
      <SelectContent>
        {able.map((d) => (
          <SelectItem key={d.user_id} value={d.user_id}>{d.full_name ?? '—'} · {t(`centre.duty.${d.duty}`)}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const Messages = ({ dispatchers }: { dispatchers: Dispatcher[] }) => {
  const { t } = useTranslation('emergency');
  const [to, setTo] = useState(EVERYONE);
  const [text, setText] = useState('');
  const send = useSendMessage();
  const sent = useCentreMessages();

  const submit = () => send.mutate(
    { message: text.trim(), dispatcher: to === EVERYONE ? undefined : to, title: t('centre.messages.from') },
    {
      onSuccess: (count) => { toast.success(t('centre.messages.sent', { count })); setText(''); },
      onError: () => toast.error(t('centre.messages.failed')),
    },
  );

  return (
    <Card data-testid="centre-messages">
      <CardHeader>
        <CardTitle className="text-lg">{t('centre.messages.title')}</CardTitle>
        <CardDescription>{t('centre.messages.hint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Select value={to} onValueChange={setTo}>
          <SelectTrigger aria-label={t('centre.messages.to')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={EVERYONE}>{t('centre.messages.everyone')}</SelectItem>
            {dispatchers.map((d) => <SelectItem key={d.user_id} value={d.user_id}>{d.full_name ?? '—'}</SelectItem>)}
          </SelectContent>
        </Select>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={3}
          aria-label={t('centre.messages.text')} placeholder={t('centre.messages.text')} />
        <Button className="w-full" onClick={submit} disabled={!text.trim() || send.isPending || dispatchers.length === 0}>{t('centre.messages.send')}</Button>

        {sent.isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
        <ul className="max-h-96 divide-y overflow-y-auto">
          {(sent.data ?? []).map((m) => (
            <li key={m.message_id} className="space-y-1 py-2.5 text-sm">
              <p className="whitespace-pre-wrap break-words">{m.message}</p>
              <p className="text-xs text-muted-foreground">
                {time(m.sent_at)} · {m.to_all ? t('centre.messages.everyone') : m.recipients.join(', ')} · {t('centre.messages.read', { read: m.recipients.length - m.unread.length, total: m.recipients.length })}
              </p>
              {m.unread.length > 0 && m.to_all && <p className="text-xs text-muted-foreground">{t('centre.messages.unread', { names: m.unread.join(', ') })}</p>}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
