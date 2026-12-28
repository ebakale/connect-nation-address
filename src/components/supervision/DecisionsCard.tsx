// What waits for the supervisor's answer. One tap approves; two refuse, with a
// ready-made reason. After 5 minutes the centre manager decides instead.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { serviceOf } from '@/lib/emergencyServices';
import { minutesSince } from '@/components/centre/useCentre';
import type { AreaUnit, Decision } from './useSupervision';

/** Without an answer by then, the centre manager may decide too */
export const LATE_MINUTES = 5;
const REFUSALS = ['noneFree', 'enough', 'moreUrgent'] as const;

interface DecisionsCardProps {
  decisions: Decision[] | undefined;
  failed: boolean;
  units: Pick<AreaUnit, 'unit_code' | 'unit_name' | 'status' | 'service'>[];
  /** Which requests come here */
  hint?: string;
  onOpen: (incidentId: string) => void;
  onChanged: () => void;
}

export const DecisionsCard = ({ decisions, failed, units, hint, onOpen, onChanged }: DecisionsCardProps) => {
  const { t } = useTranslation('emergency');
  const [refusing, setRefusing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const markRead = async (ids: string[]) => {
    if (!ids.length) return;
    const { error } = await supabase.from('emergency_notifications').update({ read: true }).in('id', ids);
    if (error) throw error;
  };

  const decide = async (decision: Decision, refusal?: string) => {
    setSaving(true);
    try {
      const { error } = await supabase.rpc('decide_backup', {
        p_incident: decision.incident.id,
        p_approve: !refusal,
        p_reason: refusal,
        p_title: t(refusal ? 'backupApproval.requestDenied' : 'backupApproval.requestApproved'),
        p_message: refusal ? t('backupApproval.backupDeniedMessage', { reason: refusal }) : t('backupApproval.backupApprovedMessage'),
      });
      if (error) throw error;
      toast.success(t(refusal ? 'backupApproval.requestDeniedSuccess' : 'backupApproval.requestApprovedSuccess'));
      setRefusing(null);
      // Decided either way: an unread notice does no harm
      markRead(decision.notices).catch((e) => console.error('Notice not marked as read:', e));
    } catch (error) {
      console.error('Backup not decided:', error);
      toast.error(t('supervisorPage.notDecided'));
    } finally {
      setSaving(false);
      onChanged();
    }
  };

  const reviewed = async (decision: Decision) => {
    setSaving(true);
    try {
      await markRead(decision.notices);
    } catch (error) {
      console.error('Review not saved:', error);
      toast.error(t('unitSteps.failed'));
    } finally {
      setSaving(false);
      onChanged();
    }
  };

  return (
    <Card data-testid="decisions" className={decisions?.length ? 'border-destructive/50' : undefined}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-lg">
          {t('supervisorPage.decisions')}
          {!!decisions?.length && <Badge variant="destructive">{decisions.length}</Badge>}
        </CardTitle>
        <CardDescription>{hint ?? t('supervisorPage.decisionsHint')}</CardDescription>
      </CardHeader>
      <CardContent>
        {failed && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
        {!failed && decisions?.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle className="h-5 w-5 text-success" aria-hidden="true" />{t('supervisorPage.nothing')}
          </p>
        )}
        <ul className="space-y-3">
          {decisions?.map((d) => {
            const { incident } = d;
            const minutes = minutesSince(d.since);
            const service = incident.backup_service ?? 'police';
            const free = units.filter((u) => serviceOf(u) === service && u.status === 'available').length;
            const asking = incident.backup_requesting_unit;
            const name = units.find((u) => u.unit_code === asking)?.unit_name;
            return (
              <li key={d.key} className="space-y-3 rounded-lg border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">
                      {d.kind === 'review'
                        ? t('supervisorPage.sentAlready')
                        : t('supervisorPage.asks', { unit: name ?? asking ?? '—', service: t(`responseServices.names.${service}`) })}
                    </p>
                    <p className="text-muted-foreground">
                      {[incident.incident_number, t(`emergencyTypeLabels.${incident.emergency_type}`, { defaultValue: incident.emergency_type }), incident.city].filter(Boolean).join(' · ')}
                    </p>
                    {d.reason && <p className="mt-1 break-words">{d.reason}</p>}
                    {d.kind === 'decide' && (
                      <p className={free ? 'mt-1 text-success' : 'mt-1 text-destructive'}>{t('supervisorPage.freeUnits', { count: free })}</p>
                    )}
                  </div>
                  <Badge variant={d.kind === 'decide' && minutes >= LATE_MINUTES ? 'destructive' : 'secondary'} className="shrink-0">
                    {t('centre.minutes', { value: minutes })}
                  </Badge>
                </div>
                {d.kind === 'review' ? (
                  <Button className="h-12 w-full" disabled={saving} onClick={() => void reviewed(d)}>{t('supervisorPage.reviewed')}</Button>
                ) : refusing === d.key ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">{t('supervisorPage.why')}</p>
                    {REFUSALS.map((r) => (
                      <Button key={r} variant="outline" className="h-12 w-full whitespace-normal" disabled={saving} onClick={() => void decide(d, t(`supervisorPage.refusals.${r}`))}>
                        {t(`supervisorPage.refusals.${r}`)}
                      </Button>
                    ))}
                    <Button variant="ghost" className="w-full" onClick={() => setRefusing(null)}>{t('supervisorPage.back')}</Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button className="h-12 font-bold" disabled={saving} onClick={() => void decide(d)}>{t('backupApproval.approve')}</Button>
                    <Button variant="outline" className="h-12" disabled={saving} onClick={() => setRefusing(d.key)}>{t('backupApproval.deny')}</Button>
                  </div>
                )}
                <Button variant="link" className="h-auto p-0" onClick={() => onOpen(incident.id)}>{t('unitSteps.details')}</Button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
};
