// Backup asked for at this incident, for the dispatcher: who asks, how long
// they wait, and, where lives are at risk, sending a unit in two taps.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Siren } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { backupToSend, sendBackupNow, showNotWarned, unitsFor, type DispatchableUnit, type DispatchIncident } from '@/lib/dispatchUnits';
import { serviceOf } from '@/lib/emergencyServices';
import { minutesSince } from '@/components/centre/useCentre';

const WAITING = ['pending', 'acknowledged', 'escalated'];

interface BackupCardProps {
  incident: DispatchIncident & { backup_requested_at?: string | null; backup_requesting_unit?: string | null };
  unitNames: Record<string, string>;
  onChanged: () => void;
}

export const BackupCard = ({ incident, unitNames, onChanged }: BackupCardProps) => {
  const { t } = useTranslation('emergency');
  const status = incident.backup_request_status ?? 'pending';
  const waiting = !!incident.backup_requested && WAITING.includes(status);
  const [canSendNow, setCanSendNow] = useState(false);
  const [units, setUnits] = useState<DispatchableUnit[] | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let current = true;
    setCanSendNow(false);
    setUnits(null);
    if (waiting) {
      void supabase.rpc('backup_options', { p_incident: incident.id }).then(({ data, error }) => {
        if (error) console.error('Backup options not read:', error);
        if (current) setCanSendNow(data?.[0]?.can_send_now === true);
      });
    }
    return () => { current = false; };
  }, [incident.id, waiting, incident.backup_requested_at]);

  const approved = backupToSend(incident);
  if (!waiting && !approved) return null;
  const service = incident.backup_service ?? 'police';
  const asking = incident.backup_requesting_unit;
  const names = { unit: (asking && unitNames[asking]) || asking || '—', service: t(`responseServices.names.${service}`) };

  const choose = async () => {
    const { data, error } = await supabase
      .from('emergency_units')
      .select('id, unit_code, unit_name, unit_type, service, status, coverage_city, location_latitude, location_longitude, emergency_unit_members(officer_id)');
    if (error) { console.error('Units not read:', error); toast.error(t('dispatchUnits.loadFailed')); return; }
    // The nearest first, wherever they are: this cannot wait
    setUnits(unitsFor(incident, data ?? [], true).choices.filter((u) => serviceOf(u) === service));
  };
  const send = async (unit: DispatchableUnit) => {
    setSending(true);
    try {
      const notWarned = await sendBackupNow(incident.id, unit.unit_code, t('backupApproval.reviewTitle'), t('backupApproval.reviewMessage', { unit: unit.unit_code }));
      toast.success(t('backupApproval.sentNow', { unit: unit.unit_code }));
      showNotWarned(notWarned, t);
      setUnits(null);
    } catch (error) {
      console.error('Backup not sent:', error);
      toast.error(t('backupApproval.failedToSend'), { description: (error as { message?: string })?.message });
    } finally {
      setSending(false);
      onChanged();
    }
  };

  return (
    <section className="space-y-3 rounded-lg border border-destructive/50 bg-destructive/5 p-3" data-testid="incident-backup">
      <p className="flex items-start gap-2 font-semibold">
        <Siren className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />{t('supervisorPage.asks', names)}
      </p>
      <p className="text-sm">
        {approved ? t('dispatchBoard.approvedHint') : t('dispatchBoard.waitingHint', { minutes: incident.backup_requested_at ? minutesSince(incident.backup_requested_at) : 0 })}
      </p>
      {canSendNow && !units && (
        <Button variant="destructive" className="h-12 w-full text-base font-bold" onClick={() => void choose()}>{t('backupApproval.sendNow')}</Button>
      )}
      {units && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{units.length ? t('supervisorPage.passTo') : t('supervisorPage.nobodyFree')}</p>
          {units.map((u) => (
            <Button key={u.id} variant="outline" className="h-12 w-full justify-start whitespace-normal" disabled={sending} onClick={() => void send(u)}>
              {[u.unit_code, u.unit_name, u.coverage_city, u.emergency_unit_members?.length === 0 && t('dispatchUnits.noCrew')].filter(Boolean).join(' · ')}
            </Button>
          ))}
          <Button variant="ghost" className="w-full" onClick={() => setUnits(null)}>{t('supervisorPage.back')}</Button>
        </div>
      )}
    </section>
  );
};
