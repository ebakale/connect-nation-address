// The emergency button of police, firefighters and ambulance crews. Pressed
// twice, it opens an urgent incident at their position and warns the centre
// (officer_alert, migration 20270111120000). It says "sent" only when the
// database confirms it, and otherwise to call by radio.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Geolocation } from '@capacitor/geolocation';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

type Position = { latitude: number; longitude: number };
type State =
  | { step: 'idle' | 'confirm' | 'sending' | 'failed' }
  | { step: 'sent'; number: string; notified: number; onDuty: number; hasPosition: boolean };

const withTimeout = <T,>(work: PromiseLike<T>, ms: number) =>
  Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

/** Help must not wait for the GPS: without a position in 6 seconds, the alert goes without one */
const readPosition = async (): Promise<Position | null> => {
  try {
    const { coords } = await withTimeout(
      Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 6000, maximumAge: 30_000 }), 6000);
    return { latitude: coords.latitude, longitude: coords.longitude };
  } catch {
    return null;
  }
};

export const OfficerAlertButton = () => {
  const { t } = useTranslation('emergency');
  const [state, setState] = useState<State>({ step: 'idle' });

  // A press by mistake is forgotten after a few seconds
  useEffect(() => {
    if (state.step !== 'confirm') return;
    const timer = setTimeout(() => setState({ step: 'idle' }), 5000);
    return () => clearTimeout(timer);
  }, [state.step]);

  const press = async () => {
    if (state.step !== 'confirm') { setState({ step: 'confirm' }); return; }
    setState({ step: 'sending' });
    try {
      const position = await readPosition();
      const { data, error } = await withTimeout(supabase.rpc('officer_alert', {
        p_latitude: position?.latitude ?? null, p_longitude: position?.longitude ?? null, p_title: t('officerAlert.title'),
      }), 15_000);
      const result = data?.[0];
      if (error || !result) throw error ?? new Error('No confirmation');
      setState({
        step: 'sent', number: result.incident_number, notified: result.notified,
        onDuty: result.dispatchers_on_duty, hasPosition: !!position,
      });
    } catch (error) {
      console.error('Emergency alert not sent:', error);
      setState({ step: 'failed' });
    }
  };

  return (
    <div className="space-y-2" data-testid="officer-alert">
      <Button variant="destructive" className="h-14 w-full text-base font-bold" onClick={() => void press()} disabled={state.step === 'sending'}>
        {state.step === 'sending'
          ? <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
          : <AlertCircle className="mr-2 h-5 w-5" aria-hidden="true" />}
        {t(state.step === 'confirm' ? 'officerAlert.confirm' : state.step === 'sending' ? 'officerAlert.sending' : 'officerAlert.send')}
      </Button>
      {(state.step === 'idle' || state.step === 'confirm') && (
        <p className="text-center text-xs text-muted-foreground">{t('officerAlert.hint')}</p>
      )}
      {state.step === 'sent' && (
        <div role="status" className="rounded-md border border-success/40 bg-success/5 p-3 text-sm">
          <p className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />{t('officerAlert.sent', { number: state.number })}</p>
          <p>{t('officerAlert.told', { count: state.notified })}</p>
          {!state.hasPosition && <p className="font-semibold text-destructive">{t('officerAlert.noPosition')}</p>}
          {state.onDuty === 0 && <p className="font-semibold text-destructive">{t('officerAlert.nobody')}</p>}
        </div>
      )}
      {state.step === 'failed' && (
        <div role="alert" className="rounded-md border-2 border-destructive bg-destructive/5 p-3 text-sm">
          <p className="font-bold text-destructive">{t('officerAlert.failed')}</p>
          <p>{t('officerAlert.failedHint')}</p>
        </div>
      )}
    </div>
  );
};
