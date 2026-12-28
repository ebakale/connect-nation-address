// Which units to send to an incident: the free ones, the recommended already
// chosen, and one button to send them. Third step of a phone call, and the
// dispatch controls of an open incident.
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Check, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { serviceOf } from '@/lib/emergencyServices';
import { distanceKm, sendUnits, showNotWarned, unitsFor, type DispatchableUnit, type DispatchIncident } from '@/lib/dispatchUnits';

export const DispatchUnits = ({ incidentId, onSent }: { incidentId: string; onSent: () => void }) => {
  const { t } = useTranslation('emergency');
  const { user } = useAuth();
  const [incident, setIncident] = useState<DispatchIncident | null>(null);
  const [units, setUnits] = useState<DispatchableUnit[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed' | 'sending'>('loading');
  const [everywhere, setEverywhere] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState('loading');
    void (async () => {
      const [i, u] = await Promise.all([
        supabase.from('emergency_incidents')
          .select('id, emergency_type, status, city, location_latitude, location_longitude, assigned_units, backup_requested, backup_request_status, backup_service')
          .eq('id', incidentId).single(),
        supabase.from('emergency_units')
          .select('id, unit_code, unit_name, unit_type, service, status, coverage_city, location_latitude, location_longitude, emergency_unit_members(officer_id)'),
      ]);
      if (!current) return;
      if (i.error || u.error) { setState('failed'); return; }
      setIncident(i.data);
      setUnits(u.data ?? []);
      setEverywhere(false);
      setChosen(unitsFor(i.data, u.data ?? [], false).suggested);
      setState('ready');
    })();
    return () => { current = false; };
  }, [incidentId, attempt]);

  const { choices, suggested, missing } = useMemo(
    () => (incident ? unitsFor(incident, units, everywhere) : { choices: [], suggested: [], missing: [] }),
    [incident, units, everywhere],
  );

  if (state === 'loading') return <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin" aria-label={t('dispatchUnits.loading')} />;
  if (state === 'failed' || !incident) {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p>{t('dispatchUnits.loadFailed')}</p>
        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>{t('dispatchUnits.tryAgain')}</Button>
      </div>
    );
  }

  const toggle = (code: string) => setChosen((c) => (c.includes(code) ? c.filter((x) => x !== code) : [...c, code]));
  const showEverywhere = () => {
    setEverywhere(true);
    // Fill in what the town could not offer; keep what was already chosen
    const services = units.filter((u) => chosen.includes(u.unit_code)).map(serviceOf);
    const more = unitsFor(incident, units, true).suggested
      .filter((code) => !services.includes(serviceOf(units.find((u) => u.unit_code === code)!)));
    setChosen((c) => [...c, ...more]);
  };

  const send = async () => {
    const selected = choices.filter((u) => chosen.includes(u.unit_code));
    setState('sending');
    try {
      const notWarned = await sendUnits(incident.id, selected, user?.id);
      toast.success(t('dispatchUnits.sent', { units: selected.map((u) => u.unit_code).join(', ') }));
      showNotWarned(notWarned, t);
      onSent();
      setAttempt((n) => n + 1);
    } catch (error) {
      console.error('Units not sent:', error);
      toast.error(t('incidentDetails.failedToAssignIncident'), error instanceof Error && error.message ? { description: error.message } : undefined);
      setState('ready');
    }
  };

  return (
    <div className="space-y-3" data-testid="dispatch-units">
      {missing.length > 0 && (
        <p role="alert" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm font-medium">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          {t('dispatchUnits.missing', { services: missing.map((s) => t(`responseServices.names.${s}`)).join(', ') })}
        </p>
      )}
      {choices.length === 0 && <p className="text-sm text-muted-foreground">{t('dispatchUnits.none')}</p>}
      <ul className="max-h-72 space-y-2 overflow-y-auto">
        {choices.map((unit) => {
          const on = chosen.includes(unit.unit_code);
          const km = distanceKm(unit, incident);
          return (
            <li key={unit.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(unit.unit_code)}
                className={cn(
                  'flex min-h-[52px] w-full items-center gap-3 rounded-md border px-3 py-2 text-left',
                  on ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/60',
                )}
              >
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded border', on ? 'border-primary bg-primary text-primary-foreground' : 'border-input')} aria-hidden="true">
                  {on && <Check className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{unit.unit_code} · {unit.unit_name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[
                      t(`responseServices.names.${serviceOf(unit)}`),
                      unit.coverage_city,
                      km !== null && t('dispatchUnits.distance', { km: km < 10 ? km.toFixed(1) : Math.round(km) }),
                    ].filter(Boolean).join(' · ')}
                  </span>
                  {unit.emergency_unit_members?.length === 0 && (
                    <span className="block text-xs font-medium text-destructive">{t('dispatchUnits.noCrew')}</span>
                  )}
                </span>
                {suggested.includes(unit.unit_code) && <Badge variant="secondary" className="shrink-0">{t('dispatchUnits.suggested')}</Badge>}
              </button>
            </li>
          );
        })}
      </ul>
      {!everywhere && incident.city && (
        <Button type="button" variant="link" className="h-auto p-0" onClick={showEverywhere}>{t('dispatchUnits.otherTowns')}</Button>
      )}
      <Button className="h-12 w-full text-base font-bold" disabled={chosen.length === 0 || state === 'sending'} onClick={() => void send()}>
        {state === 'sending' ? <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="mr-2 h-5 w-5" aria-hidden="true" />}
        {chosen.length === 0 ? t('dispatchUnits.pick') : t('dispatchUnits.send', { count: chosen.length })}
      </Button>
    </div>
  );
};
