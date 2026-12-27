// A dispatcher enters an emergency reported by phone, one step after another:
// what is happening, where, and which units to send. The incident is created
// before the third step, so nothing is lost if the call is cut. It goes through
// process-emergency-alert like an app report, so what the caller said, their
// contact and position are stored encrypted, and it is the call-taker's.
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { DispatchUnits } from "@/components/DispatchUnits";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Loader2, PhoneIncoming } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from 'react-i18next';
import { getCityCodes } from "@/lib/uacGenerator";
import { readShortCode } from '@/lib/shortCode';
import { UnitFields } from '@/components/UnitFields';

interface CallIntakeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the new incident's id once it is created */
  onCreated?: (incidentId: string) => void;
  /** The call-taker's own town, filled in to start with */
  defaultCity?: string | null;
}

// Types the rest of the dispatch screens already label (emergency:emergencyTypeLabels)
const EMERGENCY_TYPES = [
  'police', 'fire', 'medical', 'accident', 'assault', 'theft', 'burglary',
  'domestic_violence', 'disturbance', 'suspicious_activity', 'rescue', 'other',
] as const;

const PRIORITIES = [1, 2, 3, 4, 5] as const;

/** How urgent each type usually is; the dispatcher can change it */
const USUAL_PRIORITY: Partial<Record<(typeof EMERGENCY_TYPES)[number], string>> = {
  fire: '1', medical: '1', rescue: '1', assault: '1', domestic_violence: '1',
  police: '2', accident: '2', burglary: '2',
};

const EMPTY = {
  callerName: '',
  callerPhone: '',
  emergencyType: '',
  priority: '2',
  uac: '',
  placeDescription: '',
  city: '',
  coordinates: '',
  message: '',
};

/** "3.7500, 8.7833" → { latitude, longitude }; undefined when empty, null when not valid */
export const parseCoordinates = (text: string): { latitude: number; longitude: number } | null | undefined => {
  if (!text.trim()) return undefined;
  const parts = text.split(/[\s,;]+/).filter(Boolean).map(Number);
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const [latitude, longitude] = parts;
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
};

const CallIntakeDialog = ({ open, onOpenChange, onCreated, defaultCity }: CallIntakeDialogProps) => {
  const { t, i18n } = useTranslation('emergency');
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [created, setCreated] = useState<{ id: string; number: string } | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  // Start with the call-taker's own town when the town is still empty
  useEffect(() => {
    if (open && defaultCity) setForm((f) => (f.city ? f : { ...f, city: defaultCity }));
  }, [open, defaultCity]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const towns = useMemo(() => Object.keys(getCityCodes()).sort((a, b) => a.localeCompare(b)), []);

  const set = (field: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  const chooseType = (type: (typeof EMERGENCY_TYPES)[number]) => {
    setForm((f) => ({ ...f, emergencyType: type, priority: USUAL_PRIORITY[type] ?? '3' }));
    setStep(2);
  };

  /** Closes the dialog; a call that was already saved opens its incident */
  const finish = () => {
    onOpenChange(false);
    if (!created) return;
    onCreated?.(created.id);
    setCreated(null);
    setForm(EMPTY);
    setUnit(null);
    setStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const coordinates = parseCoordinates(form.coordinates);
    if (coordinates === null) return setError(t('callIntake.errors.badCoordinates'));
    if (!form.uac.trim() && !coordinates && !form.placeDescription.trim() && !form.city.trim()) {
      return setError(t('callIntake.errors.needPlace'));
    }

    setIsSubmitting(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('process-emergency-alert', {
        body: {
          source: 'phone_call',
          emergencyType: form.emergencyType,
          priority: Number(form.priority),
          // Without notes, the type says what is happening
          message: form.message.trim() || t(`emergencyTypeLabels.${form.emergencyType}`),
          callerName: form.callerName.trim(),
          callerPhone: form.callerPhone.trim(),
          uac: form.uac.trim() || undefined,
          unit: (form.uac.trim() && unit) || undefined,
          placeDescription: form.placeDescription.trim() || undefined,
          city: form.city.trim() || undefined,
          latitude: coordinates?.latitude,
          longitude: coordinates?.longitude,
          language: i18n.language,
        },
      });
      if (fnError || !data?.incidentId) {
        // The function explains refusals (an unknown address code, for example)
        let reason: string | undefined;
        try { reason = (await (fnError as { context?: Response })?.context?.json())?.error; } catch { /* no body */ }
        throw new Error(reason || t('callIntake.errors.failed'));
      }

      toast({ title: t('callIntake.created', { number: data.incidentNumber }) });
      setCreated({ id: data.incidentId, number: data.incidentNumber });
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('callIntake.errors.failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const typeLabel = form.emergencyType && t(`emergencyTypeLabels.${form.emergencyType}`);

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) finish(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PhoneIncoming className="h-5 w-5 text-destructive" />
            {t(`callIntake.steps.${step}`)}
          </DialogTitle>
          <DialogDescription>
            {[t('callIntake.stepOf', { step }), typeLabel, created?.number].filter(Boolean).join(' · ')}
          </DialogDescription>
          <div className="grid grid-cols-3 gap-1.5 pt-1" aria-hidden="true">
            {[1, 2, 3].map((n) => <div key={n} className={cn('h-1.5 rounded-full', n <= step ? 'bg-destructive' : 'bg-muted')} />)}
          </div>
        </DialogHeader>

        {step === 1 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {EMERGENCY_TYPES.map((type) => (
              <Button
                key={type}
                type="button"
                variant={form.emergencyType === type ? 'default' : 'outline'}
                className="h-16 whitespace-normal text-base font-semibold leading-tight"
                onClick={() => chooseType(type)}
              >
                {t(`emergencyTypeLabels.${type}`)}
              </Button>
            ))}
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-muted-foreground">{t('callIntake.placeHint')}</p>
            <div className="space-y-1.5">
              <Label htmlFor="call-place">{t('callIntake.placeDescription')}</Label>
              <Input
                id="call-place"
                value={form.placeDescription}
                onChange={(e) => set('placeDescription')(e.target.value)}
                placeholder={t('callIntake.placeDescriptionPlaceholder')}
                autoFocus
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="call-uac">{t('callIntake.uac')}</Label>
                <Input
                  id="call-uac"
                  value={form.uac}
                  onChange={(e) => set('uac')(e.target.value)}
                  placeholder="MAL-4821-7 · GQ-BN-MAL-…"
                  className="font-mono"
                  autoComplete="off"
                  aria-describedby={readShortCode(form.uac).kind === 'invalid' ? 'call-uac-wrong' : undefined}
                />
                {readShortCode(form.uac).kind === 'invalid' && (
                  <p id="call-uac-wrong" className="text-xs text-destructive">{t('address:shortCode.wrongDigit')}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="call-city">{t('callIntake.city')}</Label>
                <Input id="call-city" list="call-towns" value={form.city} onChange={(e) => set('city')(e.target.value)} autoComplete="off" />
                <datalist id="call-towns">
                  {towns.map((town) => <option key={town} value={town} />)}
                </datalist>
              </div>
            </div>
            {/* Which home in the building, once there is a code */}
            {form.uac.trim() && <UnitFields initial={unit} onChange={setUnit} />}

            <div className="space-y-1.5" role="group" aria-labelledby="call-priority">
              <Label id="call-priority">{t('callIntake.priority')}</Label>
              <div className="grid grid-cols-5 gap-1.5">
                {PRIORITIES.map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={form.priority === String(p) ? 'default' : 'outline'}
                    aria-pressed={form.priority === String(p)}
                    aria-label={t(`callIntake.priorities.${p}`)}
                    className="h-11 text-base font-bold"
                    onClick={() => set('priority')(String(p))}
                  >
                    {p}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t(`callIntake.priorities.${form.priority}`)}</p>
            </div>

            <details className="rounded-md border border-border p-3">
              <summary className="cursor-pointer text-sm font-medium">{t('callIntake.more')}</summary>
              <div className="mt-3 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="call-message">{t('callIntake.what')}</Label>
                  <Textarea
                    id="call-message"
                    value={form.message}
                    onChange={(e) => set('message')(e.target.value)}
                    placeholder={t('callIntake.whatPlaceholder')}
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="call-phone">{t('callIntake.callerPhone')}</Label>
                    <Input id="call-phone" type="tel" value={form.callerPhone} onChange={(e) => set('callerPhone')(e.target.value)} placeholder="+240 …" autoComplete="off" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="call-name">{t('callIntake.callerName')}</Label>
                    <Input id="call-name" value={form.callerName} onChange={(e) => set('callerName')(e.target.value)} autoComplete="off" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="call-coords">{t('callIntake.coordinates')}</Label>
                  <Input
                    id="call-coords"
                    value={form.coordinates}
                    onChange={(e) => set('coordinates')(e.target.value)}
                    placeholder="3.7500, 8.7833"
                    className="font-mono"
                    autoComplete="off"
                  />
                </div>
              </div>
            </details>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="flex gap-2">
              <Button type="button" variant="outline" className="h-12" onClick={() => { setError(null); setStep(1); }}>
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />{t('callIntake.back')}
              </Button>
              <Button type="submit" variant="destructive" className="h-12 flex-1 text-base font-bold" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />}
                {isSubmitting ? t('callIntake.submitting') : t('callIntake.next')}
              </Button>
            </div>
          </form>
        )}

        {step === 3 && created && (
          <div className="space-y-3">
            <DispatchUnits incidentId={created.id} onSent={finish} />
            <Button variant="ghost" className="w-full" onClick={finish}>{t('callIntake.later')}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CallIntakeDialog;
