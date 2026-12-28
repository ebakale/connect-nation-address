// Reporting an emergency, in the citizen app and on the website: what is
// happening, where, send. Telephoning comes first at every point, and writing
// is never needed.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Car, CircleHelp, Flame, HeartPulse, Loader2, MapPin, Send, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { UniversalLocationPicker } from '@/components/UniversalLocationPicker';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useGeolocation } from '@/hooks/useGeolocation';
import { cn } from '@/lib/utils';
import { formatPlace } from '@/lib/addressPlace';
import { formatUnit } from '@/lib/units';
import { CITIES_BY_REGION, canonicalCity, placeCenter } from '@/lib/places';
import { readShortCode } from '@/lib/shortCode';
import { readLastReport, saveLastReport, type SentReport } from '@/lib/lastReport';
import { CallButtons } from './CallButtons';
import { ReportProgress } from './ReportProgress';

const TYPES = [
  { value: 'fire', icon: Flame },
  { value: 'medical', icon: HeartPulse },
  { value: 'police', icon: Shield },
  { value: 'accident', icon: Car },
  { value: 'other', icon: CircleHelp },
] as const;

export interface ReportAddress {
  uac: string;
  /** Floor and door of the person's own home in the building */
  unit?: string | null;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city: string;
  region: string;
  latitude?: number | null;
  longitude?: number | null;
}

type Place = 'here' | 'home' | 'searched' | 'other';

interface Props {
  /** The person's registered home. Offered, never assumed: the emergency may be elsewhere */
  home?: ReportAddress;
  /** An address chosen in the search before coming here */
  searched?: ReportAddress;
}

const TOWNS = Object.values(CITIES_BY_REGION).flat().slice().sort((a, b) => a.localeCompare(b));
const SEND_LIMIT = 25_000;

/** Typed text that is an address code: a full one (GQ-…) or a short one (MAL-4821-7) */
const looksLikeCode = (text: string) => /^GQ-[A-Z0-9-]{6,}$/i.test(text.trim()) || readShortCode(text).kind === 'valid';

export const EmergencyReport = ({ home, searched }: Props) => {
  const { t, i18n } = useTranslation(['emergency', 'common']);
  const { user } = useAuth();
  const gps = useGeolocation();
  const [sent, setSent] = useState<SentReport | null>(readLastReport);
  const [type, setType] = useState<string | null>(null);
  const [place, setPlace] = useState<Place>(searched ? 'searched' : 'here');
  const [where, setWhere] = useState('');
  const [town, setTown] = useState(canonicalCity(home?.city) ?? '');
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // One id per report: trying again after a lost answer does not make a second one
  const reportId = useRef(crypto.randomUUID());

  useEffect(() => {
    if (!user?.id) return;
    let current = true;
    void supabase.from('profiles').select('phone').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => { const known = data?.phone; if (current && known) setPhone((p) => p || known); });
    return () => { current = false; };
  }, [user?.id]);

  const locate = () => { void gps.getCurrentPosition(); };
  const chooseType = (value: string) => {
    setType(value);
    window.scrollTo({ top: 0 });
    if (place === 'here' && gps.latitude == null) locate();
  };
  const choosePlace = (value: Place) => {
    setPlace(value);
    if (value === 'here' && gps.latitude == null && !gps.loading) locate();
  };

  const startAgain = () => {
    saveLastReport(null);
    reportId.current = crypto.randomUUID();
    setSent(null);
    setType(null);
    setDetails('');
    setWhere('');
    setPoint(null);
    setPlace('here');
    setFailed(false);
  };

  if (sent) return <ReportProgress report={sent} onNew={startAgain} />;

  if (!type) {
    return (
      <div className="space-y-6">
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t('sos.what')}</h2>
          <div className="grid grid-cols-2 gap-3">
            {TYPES.map(({ value, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => chooseType(value)}
                className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-md border-2 border-destructive/30 bg-card p-3 text-center text-base font-semibold hover:border-destructive hover:bg-destructive/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 last:col-span-2 last:min-h-16 last:flex-row"
              >
                <Icon className="h-7 w-7 text-destructive" aria-hidden="true" />
                {t(`types.${value}`)}
              </button>
            ))}
          </div>
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">{t('sos.callDirectly')}</h2>
          <CallButtons />
        </section>
      </div>
    );
  }

  const text = where.trim();
  const ready = place === 'here' ? gps.latitude != null && gps.longitude != null
    : place === 'other' ? !!point || (!!text && (!!town || looksLikeCode(text)))
    : true;

  const placeToSend = () => {
    if (place === 'here') return { latitude: gps.latitude, longitude: gps.longitude };
    if (place === 'other') {
      const code = !point && looksLikeCode(text);
      return {
        ...(point ? { latitude: point.lat, longitude: point.lng } : {}),
        ...(code ? { uac: text } : { placeDescription: text || undefined }),
        city: point || code ? undefined : town || undefined,
      };
    }
    const address = place === 'home' ? home : searched;
    return {
      uac: address?.uac, unit: address?.unit || undefined,
      latitude: address?.latitude ?? undefined, longitude: address?.longitude ?? undefined,
      // In case the code cannot be found, the report still says where
      ...(address?.latitude == null ? { placeDescription: [address && formatPlace(address), address?.uac].filter(Boolean).join(' · '), city: address?.city } : {}),
    };
  };

  const send = async () => {
    setSending(true);
    setFailed(false);
    try {
      const answer = await Promise.race([
        supabase.functions.invoke('process-emergency-alert', {
          body: {
            reportId: reportId.current,
            emergencyType: type,
            message: details.trim(),
            contactInfo: phone.trim() || undefined,
            language: i18n.language,
            ...placeToSend(),
          },
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('No answer')), SEND_LIMIT)),
      ]);
      if (answer.error || !answer.data?.incidentNumber) throw answer.error ?? new Error('Not saved');
      const report: SentReport = {
        id: answer.data.incidentId, number: answer.data.incidentNumber, type, at: Date.now(),
        attended: answer.data.dispatchersOnDuty !== 0,
      };
      saveLastReport(report);
      setSent(report);
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error('Emergency report not sent:', error);
      setFailed(true);
      window.scrollTo({ top: 0 });
    } finally {
      setSending(false);
    }
  };

  const describe = (address: ReportAddress) =>
    [address.unit && formatUnit(address.unit, t), formatPlace(address), address.city].filter(Boolean).join(', ');
  const places: { value: Place; label: string; hint?: string }[] = [
    ...(searched ? [{ value: 'searched' as const, label: t('sos.searched'), hint: describe(searched) }] : []),
    { value: 'here', label: t('sos.here') },
    ...(home ? [{ value: 'home' as const, label: t('sos.home'), hint: describe(home) }] : []),
    { value: 'other', label: t('sos.elsewhere') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t(`types.${type}`)}</h2>
        <Button variant="ghost" onClick={() => setType(null)}>{t('sos.change')}</Button>
      </div>

      <section className={cn('space-y-3 rounded-md border p-4', failed ? 'border-destructive bg-destructive/10' : 'border-destructive/30 bg-destructive/5')} role={failed ? 'alert' : undefined}>
        <p className="font-semibold">{failed ? t('sos.failed') : t('sos.callFirst')}</p>
        <CallButtons type={type} />
        {failed && <Button variant="outline" className="w-full" onClick={() => void send()} disabled={sending}>{t('sos.retry')}</Button>}
      </section>

      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <h3 className="text-base font-bold">{t('sos.orOnline')}</h3>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold">{t('sos.where')}</legend>
          {places.map(({ value, label, hint }) => (
            <label
              key={value}
              className={cn('flex min-h-14 cursor-pointer items-center gap-3 rounded-md border-2 bg-card px-4 py-2 focus-within:ring-2 focus-within:ring-ring', place === value ? 'border-primary' : 'border-border')}
            >
              <input type="radio" name="place" value={value} checked={place === value} onChange={() => choosePlace(value)} className="h-5 w-5 shrink-0 accent-primary" />
              <span className="min-w-0">
                <span className="block font-semibold">{label}</span>
                {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
              </span>
            </label>
          ))}
        </fieldset>

        {place === 'here' && (
          <div className="text-sm" aria-live="polite">
            {gps.loading ? (
              <p className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t('sos.locating')}</p>
            ) : gps.latitude != null ? (
              <p className="flex items-center gap-2 text-success"><MapPin className="h-4 w-4" aria-hidden="true" />
                {t('sos.located', { metres: Math.max(1, Math.round(gps.accuracy ?? 0)) })}</p>
            ) : (
              <div className="space-y-2 text-destructive">
                <p>{t('sos.notLocated')}</p>
                <Button type="button" variant="outline" size="sm" onClick={locate}>{t('sos.locateAgain')}</Button>
              </div>
            )}
          </div>
        )}

        {place === 'other' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="sos-where">{t('sos.whereText')}</Label>
              <Input id="sos-where" value={where} onChange={(e) => setWhere(e.target.value)} placeholder={t('sos.whereExample')} autoComplete="off" />
              {readShortCode(where).kind === 'invalid' && <p className="text-sm text-destructive">{t('sos.checkCode')}</p>}
            </div>
            {!point && !looksLikeCode(text) && (
              <div className="space-y-1.5">
                <Label htmlFor="sos-town">{t('sos.town')}</Label>
                {/* The phone's own list: quick, and nothing to load */}
                <select
                  id="sos-town"
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">{t('sos.chooseTown')}</option>
                  {TOWNS.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>
            )}
            <Button type="button" variant="outline" className="w-full" onClick={() => setMapOpen(true)}>
              <MapPin className="mr-2 h-4 w-4" aria-hidden="true" />{point ? t('sos.pointChosen') : t('sos.onMap')}
            </Button>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="sos-phone">{t('sos.phone')}</Label>
          <Input id="sos-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sos-details">{t('sos.details')}</Label>
          <Textarea id="sos-details" rows={2} value={details} onChange={(e) => setDetails(e.target.value)} />
        </div>

        <Button type="submit" variant="destructive" className="h-14 w-full text-lg font-bold" disabled={!ready || sending}>
          {sending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="mr-2 h-5 w-5" aria-hidden="true" />}
          {sending ? t('sos.sending') : t('sos.send')}
        </Button>
        {!ready && <p className="text-center text-sm text-muted-foreground">{t('sos.needPlace')}</p>}
      </form>

      <UniversalLocationPicker
        open={mapOpen}
        onOpenChange={setMapOpen}
        initialCenter={(() => { const c = point ?? placeCenter(town); return c ? [c.lat, c.lng] as [number, number] : undefined; })()}
        onConfirm={(lat, lng) => { setPoint({ lat, lng }); setMapOpen(false); }}
      />
    </div>
  );
};

export default EmergencyReport;
