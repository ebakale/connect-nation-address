// A dispatcher or supervisor enters an emergency reported by phone. It goes
// through process-emergency-alert like an app report, so what the caller said,
// their contact and position are stored encrypted, and the incident is
// assigned to the call-taker.
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Phone, PhoneIncoming, User } from "lucide-react";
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
  const [unit, setUnit] = useState<string | null>(null);
  // Start with the call-taker's own town when the town is still empty
  useEffect(() => {
    if (open && defaultCity) setForm((f) => (f.city ? f : { ...f, city: defaultCity }));
  }, [open, defaultCity]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const towns = useMemo(() => Object.keys(getCityCodes()).sort((a, b) => a.localeCompare(b)), []);

  const set = (field: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const coordinates = parseCoordinates(form.coordinates);
    if (!form.emergencyType) return setError(t('callIntake.errors.needType'));
    if (!form.message.trim()) return setError(t('callIntake.errors.needMessage'));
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
          message: form.message.trim(),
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

      toast({
        title: t('callIntake.created', { number: data.incidentNumber }),
        description: t('callIntake.createdDescription'),
      });
      setForm(EMPTY);
      setUnit(null);
      onOpenChange(false);
      onCreated?.(data.incidentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('callIntake.errors.failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PhoneIncoming className="h-5 w-5 text-destructive" />
            {t('callIntake.title')}
          </DialogTitle>
          <DialogDescription>{t('callIntake.description')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* What happened */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="call-type">{t('callIntake.type')}</Label>
              <Select value={form.emergencyType} onValueChange={set('emergencyType')}>
                <SelectTrigger id="call-type"><SelectValue placeholder={t('selectEmergencyType')} /></SelectTrigger>
                <SelectContent>
                  {EMERGENCY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>{t(`emergencyTypeLabels.${type}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="call-priority">{t('callIntake.priority')}</Label>
              <Select value={form.priority} onValueChange={set('priority')}>
                <SelectTrigger id="call-priority"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={String(p)}>{t(`callIntake.priorities.${p}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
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

          {/* Where */}
          <fieldset className="space-y-3 border-t pt-4">
            <legend className="flex items-center gap-2 text-sm font-medium">
              <MapPin className="h-4 w-4" /> {t('callIntake.place')}
            </legend>
            <p className="text-xs text-muted-foreground">{t('callIntake.placeHint')}</p>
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
            {/* Which home in the building, once there is a code */}
            {form.uac.trim() && <UnitFields initial={unit} onChange={setUnit} />}
            <div className="space-y-1.5">
              <Label htmlFor="call-place">{t('callIntake.placeDescription')}</Label>
              <Input
                id="call-place"
                value={form.placeDescription}
                onChange={(e) => set('placeDescription')(e.target.value)}
                placeholder={t('callIntake.placeDescriptionPlaceholder')}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="call-city">{t('callIntake.city')}</Label>
                <Input id="call-city" list="call-towns" value={form.city} onChange={(e) => set('city')(e.target.value)} autoComplete="off" />
                <datalist id="call-towns">
                  {towns.map((town) => <option key={town} value={town} />)}
                </datalist>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="call-coords">{t('callIntake.coordinates')}</Label>
                <Input
                  id="call-coords"
                  value={form.coordinates}
                  onChange={(e) => set('coordinates')(e.target.value)}
                  placeholder="3.7500, 8.7833"
                  className="font-mono"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>
            </div>
          </fieldset>

          {/* Who called */}
          <fieldset className="space-y-3 border-t pt-4">
            <legend className="flex items-center gap-2 text-sm font-medium">
              <Phone className="h-4 w-4" /> {t('callIntake.caller')}
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="call-name" className="flex items-center gap-1"><User className="h-3 w-3" /> {t('callIntake.callerName')}</Label>
                <Input id="call-name" value={form.callerName} onChange={(e) => set('callerName')(e.target.value)} autoComplete="off" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="call-phone" className="flex items-center gap-1"><Phone className="h-3 w-3" /> {t('callIntake.callerPhone')}</Label>
                <Input id="call-phone" type="tel" value={form.callerPhone} onChange={(e) => set('callerPhone')(e.target.value)} placeholder="+240 …" autoComplete="off" />
              </div>
            </div>
          </fieldset>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('callIntake.cancel')}</Button>
            <Button type="submit" variant="destructive" disabled={isSubmitting}>
              {isSubmitting ? t('callIntake.submitting') : t('callIntake.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CallIntakeDialog;
