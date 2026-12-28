// The supervisor's units: what each one is doing, its lead's phone, and passing
// its incident to another free unit in two taps.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRightLeft, MessageSquare, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { serviceOf } from '@/lib/emergencyServices';
import { reassign } from '@/lib/teamWork';
import { telLink } from '@/lib/utils';
import { OUT_OF_SERVICE, stageOf, stepsOf } from '@/lib/unitStatus';
import { minutesSince } from '@/components/centre/useCentre';
import type { AreaUnit, Incident } from './useSupervision';

interface UnitsCardProps {
  units: AreaUnit[];
  /** Open incidents of the area */
  incidents: Incident[];
  loading: boolean;
  failed: boolean;
  /** A service's supervisor may pass incidents between its units and write to them */
  canManage: boolean;
  userId: string;
  onOpen: (incidentId: string) => void;
  onChanged: () => void;
}

export const UnitsCard = ({ units, incidents, loading, failed, canManage, userId, onOpen, onChanged }: UnitsCardProps) => {
  const { t } = useTranslation('emergency');
  const [passing, setPassing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [writing, setWriting] = useState<string | null>(null);
  const [text, setText] = useState('');

  /** It reaches the unit's own page and phones (UnitMessages) */
  const write = async (unit: AreaUnit) => {
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('unit-communications', {
        body: { action: 'send_message', message_type: 'text', message_content: text.trim(), priority_level: 2, to_unit_ids: [unit.id] },
      });
      if (error) throw error;
      if (!data?.success) throw new Error('No confirmation');
      toast.success(t('dispatchBoard.messageSent', { to: unit.unit_name }));
      setText('');
      setWriting(null);
    } catch (error) {
      console.error('Message not sent:', error);
      toast.error(t('dispatchBoard.messageFailed'));
    } finally {
      setSaving(false);
    }
  };

  const attending = (code: string) => incidents.filter((i) => i.assigned_units?.includes(code) && stageOf(i, code) !== 'resolved');
  const rank = (u: AreaUnit) => (attending(u.unit_code).length ? 0 : OUT_OF_SERVICE.includes(u.status ?? '') ? 2 : 1);
  const sorted = [...units].sort((a, b) => rank(a) - rank(b) || a.unit_code.localeCompare(b.unit_code));

  const pass = async (incident: Incident, from: string, to: AreaUnit) => {
    setSaving(true);
    try {
      await reassign({ id: incident.id, kind: 'incident', title: incident.incident_number }, from, to.unit_code, userId);
      toast.success(t('supervisorPage.passed', { incident: incident.incident_number, unit: to.unit_name }));
      setPassing(null);
    } catch (error) {
      console.error('Incident not passed on:', error);
      toast.error(t('unitSteps.failed'));
    } finally {
      setSaving(false);
      onChanged();
    }
  };

  return (
    <Card data-testid="area-units">
      <CardHeader><CardTitle className="text-lg">{t('supervisorPage.units')}</CardTitle></CardHeader>
      <CardContent>
        {failed && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
        {!failed && !loading && units.length === 0 && <p className="text-sm text-muted-foreground">{t('centre.now.noUnits')}</p>}
        <ul className="divide-y">
          {sorted.map((u) => {
            const lead = u.emergency_unit_members?.find((m) => m.is_lead)?.profiles;
            const free = units.filter((x) => x.status === 'available' && x.id !== u.id && serviceOf(x) === serviceOf(u));
            return (
              <li key={u.id} className="space-y-2 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{u.unit_code} · {u.unit_name}</p>
                    <p className="text-xs text-muted-foreground">{[u.coverage_city, lead?.full_name ?? t('supervisorPage.noLead')].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={u.status === 'available' ? 'default' : 'secondary'}>
                      {t(`centre.unitStatus.${u.status}`, { defaultValue: u.status ?? '—' })}
                    </Badge>
                    {canManage && (
                      <Button size="icon" variant="outline" aria-expanded={writing === u.id} aria-label={t('supervisorPage.writeTo', { unit: u.unit_name })} onClick={() => setWriting(writing === u.id ? null : u.id)}>
                        <MessageSquare className="h-4 w-4" />
                      </Button>
                    )}
                    {lead?.phone && (
                      <Button asChild size="icon" variant="outline">
                        <a href={telLink(lead.phone)} aria-label={t('supervisorPage.callLead', { name: lead.full_name ?? u.unit_name })}>
                          <Phone className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
                {writing === u.id && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void write(u); }}>
                    <Input autoFocus className="h-11" value={text} onChange={(e) => setText(e.target.value)} aria-label={t('supervisorPage.writeTo', { unit: u.unit_name })} placeholder={t('supervisorPage.writeTo', { unit: u.unit_name })} />
                    <Button type="submit" className="h-11" disabled={saving || !text.trim()} aria-label={t('leadPage.send')}><Send className="h-5 w-5" /></Button>
                  </form>
                )}
                {attending(u.unit_code).map((i) => {
                  const stage = stageOf(i, u.unit_code);
                  const since = (stage !== 'dispatched' && stepsOf(i, u.unit_code)[stage]) || i.dispatched_at;
                  const key = `${u.id}-${i.id}`;
                  return (
                    <div key={i.id} className="space-y-2 rounded-md bg-muted/50 p-2 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button type="button" className="text-left underline-offset-4 hover:underline" onClick={() => onOpen(i.id)}>
                          <span className="font-medium">{i.incident_number}</span>
                          {' · '}{t(`emergencyTypeLabels.${i.emergency_type}`, { defaultValue: i.emergency_type })}
                          {' · '}{t(`unitSteps.stage.${stage}`)}{since && ` · ${t('centre.minutes', { value: minutesSince(since) })}`}
                        </button>
                        {canManage && passing !== key && (
                          <Button size="sm" variant="outline" onClick={() => setPassing(key)}>
                            <ArrowRightLeft className="mr-1 h-4 w-4" aria-hidden="true" />{t('supervisorPage.pass')}
                          </Button>
                        )}
                      </div>
                      {passing === key && (
                        <div className="space-y-2">
                          <p className="font-medium">{free.length ? t('supervisorPage.passTo') : t('supervisorPage.nobodyFree')}</p>
                          {free.map((x) => (
                            <Button key={x.id} variant="outline" className="h-11 w-full justify-start whitespace-normal" disabled={saving} onClick={() => void pass(i, u.unit_code, x)}>
                              {x.unit_code} · {x.unit_name}
                            </Button>
                          ))}
                          <Button variant="ghost" size="sm" className="w-full" onClick={() => setPassing(null)}>{t('supervisorPage.back')}</Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
};
