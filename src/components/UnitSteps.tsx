// The units sent to an incident, how far each one is, and one button for the
// next step: on the way, at the scene, finished. A crew moves its own unit;
// dispatchers move any of them when the crew reports by radio.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Json } from '@/integrations/supabase/types';
import { nextStep, stageOf, stepsOf, takeStep, type UnitStage, type UnitStep } from '@/lib/unitStatus';

interface UnitStepsProps {
  incident: { id: string; status: string; assigned_units?: string[] | null; unit_progress?: Json | null };
  /** Whether this person moves the unit */
  canMove: (unitCode: string) => boolean;
  unitNames?: Record<string, string>;
  onChanged?: () => void;
}

export const UnitSteps = ({ incident, canMove, unitNames = {}, onChanged }: UnitStepsProps) => {
  const { t } = useTranslation('emergency');
  // What was just saved shows at once, until the incident is read again
  const [saved, setSaved] = useState<Record<string, UnitStep | undefined>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  useEffect(() => { setSaved({}); }, [incident.id, incident.status, incident.unit_progress]);

  const units = incident.assigned_units ?? [];
  if (units.length === 0) return null;

  const take = async (unit: string, step: UnitStep) => {
    setSaving(unit);
    setAsking(null);
    try {
      const status = await takeStep(incident.id, unit, step);
      if (status === null) toast.error(t('unitSteps.changed'));
      else setSaved((s) => ({ ...s, [unit]: step }));
      onChanged?.();
    } catch (error) {
      console.error('Step not saved:', error);
      toast.error(t('unitSteps.failed'));
    } finally {
      setSaving(null);
    }
  };

  return (
    <section className="space-y-2 rounded-lg border border-primary/40 bg-card p-3" aria-label={t('unitSteps.title')} data-testid="unit-steps">
      <h4 className="text-sm font-semibold">{t('unitSteps.title')}</h4>
      <ul className="space-y-2">
        {units.map((unit) => {
          const stage: UnitStage = saved[unit] ?? stageOf(incident, unit);
          const next = canMove(unit) ? nextStep(stage) : null;
          const at = stage === 'dispatched' ? undefined : stepsOf(incident, unit)[stage];
          return (
            <li key={unit} className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium">{unitNames[unit] ?? unit}</span>
                <Badge variant={stage === 'resolved' ? 'secondary' : 'outline'} className="shrink-0">
                  {t(`unitSteps.stage.${stage}`)}
                  {at && ` · ${new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                </Badge>
              </div>
              {next && (
                // Finishing cannot be taken back here, so it asks once more
                asking === unit ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" className="h-12" onClick={() => setAsking(null)}>{t('unitSteps.notYet')}</Button>
                    <Button className="h-12 font-bold" onClick={() => void take(unit, next)}>{t('unitSteps.confirmFinish')}</Button>
                  </div>
                ) : (
                  <Button
                    className="h-12 w-full text-base font-bold"
                    disabled={saving !== null}
                    onClick={() => (next === 'resolved' ? setAsking(unit) : void take(unit, next))}
                  >
                    {saving === unit && <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />}
                    {t(`unitSteps.do.${next}`)}
                  </Button>
                )
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
