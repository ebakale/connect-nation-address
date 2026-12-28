// Backup in two taps: ask, then the service that should come. The request goes
// to that service's supervisors, and its answer shows here.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { EMERGENCY_SERVICES, type EmergencyService } from '@/lib/emergencyServices';
import { functionErrorMessage } from '@/lib/functionError';
import { minutesSince } from '@/components/centre/useCentre';

interface AskBackupProps {
  /** Null when the unit has none: the dispatch centre gets a message and registers the emergency */
  incident: {
    id: string;
    priority_level: number;
    location_address?: string | null;
    backup_requested?: boolean | null;
    backup_request_status?: string | null;
    backup_service?: string | null;
    backup_requested_at?: string | null;
    backup_denied_reason?: string | null;
  } | null;
  /** The unit that asks */
  unit: { id?: string; unit_code: string };
  /** The unit's own service comes first */
  service: EmergencyService;
  onChanged: () => void;
}

const WAITING = ['pending', 'acknowledged', 'escalated'];

export const AskBackup = ({ incident, unit, service, onChanged }: AskBackupProps) => {
  const { t } = useTranslation('emergency');
  const client = useQueryClient();
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState<EmergencyService | null>(null);
  // Shown until the incident is read again
  const [asked, setAsked] = useState<{ service: EmergencyService; at: string } | null>(null);

  const known = asked && asked.at > (incident?.backup_requested_at ?? '')
    ? { status: 'pending', service: asked.service as string, at: asked.at }
    : incident?.backup_requested
      ? { status: incident.backup_request_status ?? 'pending', service: incident.backup_service ?? 'police', at: incident.backup_requested_at }
      : null;
  // A message leaves the button ready to ask again
  const waiting = !!incident && !!known && WAITING.includes(known.status);

  const ask = async (wanted: EmergencyService) => {
    setSending(wanted);
    try {
      if (!incident) {
        const { data, error } = await supabase.functions.invoke('unit-communications', {
          body: {
            action: 'send_message', message_type: 'text', priority_level: 1, unit_id: unit.id,
            message_content: t('askBackup.message', { service: t(`responseServices.names.${wanted}`) }),
          },
        });
        if (error) throw error;
        if (!data?.success) throw new Error('No confirmation');
        setAsked({ service: wanted, at: new Date().toISOString() });
        setChoosing(false);
        void client.invalidateQueries({ queryKey: ['unit-messages'] });
        return;
      }
      const { data, error } = await supabase.functions.invoke('process-backup-request', {
        body: {
          incident_id: incident.id,
          requesting_unit: unit.unit_code,
          unit_id: unit.id,
          backup_service: wanted,
          urgency_level: incident.priority_level <= 1 ? 1 : 2,
          reason: '',
          location: incident.location_address ?? '',
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error('No confirmation');
      setAsked({ service: wanted, at: new Date().toISOString() });
      setChoosing(false);
      if (data.notifications_sent === 0) toast.warning(t('askBackup.nobodyTold'), { duration: 15_000 });
      onChanged();
    } catch (error) {
      console.error('Backup not requested:', error);
      toast.error(t('askBackup.failed'), { description: (await functionErrorMessage(error)) ?? undefined, duration: 15_000 });
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="space-y-2" data-testid="ask-backup">
      {known && known.status !== 'cancelled' && incident && (
        <p role="status" className={`rounded-md p-3 text-sm font-medium ${known.status === 'denied' ? 'bg-destructive/10 text-destructive' : waiting ? 'bg-warning/10' : 'bg-success/10'}`}>
          {t(`askBackup.state.${waiting ? 'waiting' : known.status === 'denied' ? 'denied' : known.status === 'fulfilled' ? 'sent' : 'approved'}`, {
            service: t(`responseServices.short.${known.service}`),
            minutes: known.at ? minutesSince(known.at) : 0,
          })}
          {known.status === 'denied' && incident.backup_denied_reason && <span className="block font-normal">{incident.backup_denied_reason}</span>}
        </p>
      )}
      {!incident && asked && (
        <p role="status" className="rounded-md bg-warning/10 p-3 text-sm font-medium">{t('askBackup.messageSent', { service: t(`responseServices.short.${asked.service}`) })}</p>
      )}
      {!waiting && !choosing && (
        <Button variant="outline" className="h-12 w-full border-destructive/50 text-base font-semibold text-destructive" onClick={() => setChoosing(true)}>
          <LifeBuoy className="mr-2 h-5 w-5" aria-hidden="true" />{t(known && known.status !== 'cancelled' ? 'askBackup.askAgain' : 'askBackup.ask')}
        </Button>
      )}
      {!waiting && choosing && (
        <div className="space-y-2">
          <p className="text-sm font-medium">{t('askBackup.who')}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[service, ...EMERGENCY_SERVICES.filter((s) => s !== service)].map((s) => (
              <Button key={s} variant="destructive" className="h-12 text-base font-bold" disabled={sending !== null} onClick={() => void ask(s)}>
                {sending === s && <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />}{t(`responseServices.short.${s}`)}
              </Button>
            ))}
          </div>
          <Button variant="ghost" className="w-full" disabled={sending !== null} onClick={() => setChoosing(false)}>{t('supervisorPage.back')}</Button>
        </div>
      )}
    </div>
  );
};
