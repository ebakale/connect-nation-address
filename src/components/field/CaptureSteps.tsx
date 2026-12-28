// A new address, taken on the spot, in three steps: the position and a photo,
// what the place is, and a last look before sending. A field agent's capture
// goes to the reviewers of the area, and waits on the phone when there is no
// connection (src/lib/captureQueue.ts). A registrar's becomes an address at once.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Camera, CheckCircle2, Loader2, LocateFixed, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { AddressPlaceFields } from '@/components/AddressPlaceFields';
import { BuildingTypeSelect } from '@/components/BuildingTypeSelect';
import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
import { UniversalLocationPicker } from '@/components/UniversalLocationPicker';
import { NearbyList, useNearby } from '@/components/review/AddressReviews';
import { Steps } from '@/components/review/ReviewSteps';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import { formatPlace, hasStreetOrLandmark, placeForSaving } from '@/lib/addressPlace';
import { isNetworkError, queueCapture, type CaptureInput } from '@/lib/captureQueue';
import { nearestTown } from '@/lib/places';
import { photoAllowed, uploadAddressPhoto } from '@/lib/requestFiles';
import { useWorkRoles } from '@/lib/workRoles';

const COUNTRY = 'Equatorial Guinea';
/** A position worse than this many metres may be the house next door */
const GOOD_ENOUGH = 25;
const EMPTY = { region: '', city: '', street: '', neighbourhood: '', landmark: '', building: '', address_type: 'residential', description: '' };

interface Position { lat: number; lng: number; accuracy?: number }

export const CaptureSteps = ({ onLeave }: { onLeave: () => void }) => {
  const { t } = useTranslation(['registry', 'address', 'common']);
  const { user } = useAuth();
  const { registrar } = useWorkRoles();
  const [position, setPosition] = useState<Position | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<'sent' | 'onPhone' | 'registered' | null>(null);
  const [round, setRound] = useState(0);
  const set = (change: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...change }));

  const place = (p: Position) => {
    setPosition(p);
    // The town is nearly always the nearest one; it can be changed in the next step
    const town = nearestTown(p.lat, p.lng);
    if (town) set(town);
  };

  const send = async () => {
    if (!user || !position) return;
    const capture: CaptureInput = {
      country: COUNTRY, region: form.region, city: form.city, ...placeForSaving(form), building: form.building.trim() || null,
      address_type: form.address_type, latitude: position.lat, longitude: position.lng, description: form.description.trim() || null,
    };
    const keep = async () => { await queueCapture(user.id, capture, photo); setDone('onPhone'); };
    setBusy(true);
    try {
      if (!registrar && !navigator.onLine) { await keep(); return; }
      try {
        const photo_url = photo ? await uploadAddressPhoto(user.id, photo) : null;
        if (registrar) await register(capture, photo_url, user.id);
        else {
          const { error } = await supabase.from('address_requests').insert({
            ...capture, requester_id: user.id, photo_url, status: 'pending', justification: 'Field agent address capture', request_type: 'create_address', claimant_type: 'field_agent',
          });
          if (error) throw error;
        }
        setDone(registrar ? 'registered' : 'sent');
      } catch (error) {
        // The connection went while sending
        if (registrar || !isNetworkError(error)) throw error;
        await keep();
      }
    } catch (error) {
      console.error('Address not sent:', error);
      toast.error(t('registry:capture.failed'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border bg-card p-6 text-center" role="status">
        <CheckCircle2 className="h-10 w-10 text-success" aria-hidden="true" />
        <p className="font-medium">{t(`registry:capture.done.${done}`)}</p>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button size="lg" onClick={() => { setPosition(null); setPhoto(null); setForm(EMPTY); setDone(null); setRound(round + 1); }}>{t('registry:capture.another')}</Button>
          {!registrar && <Button size="lg" variant="outline" asChild><Link to="/dashboard?view=field-visits">{t('registry:round.title')}</Link></Button>}
        </div>
      </div>
    );
  }

  return (
    <Steps key={round} onLeave={onLeave} leaveLabel={t('registry:steps.leave')} steps={[
      {
        title: t('registry:capture.steps.position'), ready: !!position,
        content: <PositionStep position={position} onPosition={place} photo={photo} onPhoto={setPhoto} />,
      },
      {
        title: t('registry:capture.steps.describe'), ready: hasStreetOrLandmark(form) && !!form.region && !!form.city,
        content: (
          <>
            <AddressPlaceFields value={form} onChange={(field, value) => set({ [field]: value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="building">{t('address:buildingHouseNumber')}</Label>
                <Input id="building" value={form.building} onChange={(e) => set({ building: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="address_type">{t('address:request.buildingType')}</Label>
                <BuildingTypeSelect id="address_type" value={form.address_type} onChange={(address_type) => set({ address_type })} />
              </div>
              <div>
                <Label htmlFor="city">{t('address:city')}</Label>
                <CitySelect id="city" region={form.region} value={form.city} onChange={(city, region) => setForm((f) => ({ ...f, city, region: region ?? f.region }))} />
              </div>
              <div>
                <Label htmlFor="region">{t('address:region')}</Label>
                <RegionSelect id="region" value={form.region} onChange={(region) => set({ region })} />
              </div>
            </div>
            <div>
              <Label htmlFor="description">{t('registry:capture.note')}</Label>
              <Textarea id="description" rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </div>
          </>
        ),
      },
      {
        title: t('registry:capture.steps.send'),
        content: position && (
          <CheckStep form={form} position={position} photo={photo}>
            <Button size="lg" className="w-full" disabled={busy} onClick={send}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{t(registrar ? 'registry:capture.register' : 'registry:capture.send')}
            </Button>
          </CheckStep>
        ),
      },
    ]} />
  );
};

/** A registrar's own capture: an address with its code, not yet public */
const register = async (capture: CaptureInput, photo_url: string | null, userId: string) => {
  const { data: uac, error: codeError } = await supabase.rpc('generate_uac', {
    p_country: capture.country, p_region: capture.region, p_city: capture.city, p_latitude: capture.latitude!, p_longitude: capture.longitude!,
  });
  if (codeError || !uac) throw codeError ?? new Error('No code for the address');
  const { error } = await supabase.from('addresses').insert({
    ...capture, latitude: capture.latitude!, longitude: capture.longitude!, photo_url, uac, verified: true, public: false,
    created_by_authority: userId, authority_type: 'nar_authority', creation_source: 'direct_creation',
  });
  if (error) throw error;
};

const usePreview = (photo: File | null) => {
  const url = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
};

interface PositionStepProps {
  position: Position | null;
  onPosition: (p: Position) => void;
  photo: File | null;
  onPhoto: (f: File) => void;
}

const PositionStep = ({ position, onPosition, photo, onPhoto }: PositionStepProps) => {
  const { t } = useTranslation(['registry', 'address', 'common']);
  const [picking, setPicking] = useState(false);
  const preview = usePreview(photo);
  return (
    <>
      <PositionButton position={position} onPosition={onPosition} />
      {position?.accuracy !== undefined && position.accuracy > GOOD_ENOUGH && (
        <p role="alert" className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">{t('registry:capture.imprecise', { metres: Math.round(position.accuracy) })}</p>
      )}
      <Button type="button" variant="link" className="h-auto p-0" onClick={() => setPicking(true)}>{t('registry:capture.onMap')}</Button>
      <UniversalLocationPicker open={picking} onOpenChange={setPicking} onConfirm={(lat, lng) => { onPosition({ lat, lng }); setPicking(false); }}
        initialCenter={position ? [position.lat, position.lng] : undefined} />
      <PhotoButton label={t(photo ? 'registry:capture.photoAgain' : 'registry:capture.photo')} onPhoto={(file) => {
        if (photoAllowed(file)) onPhoto(file);
        else toast.error(t('registry:capture.badPhoto'));
      }} />
      {preview ? <img src={preview} alt={t('address:photo')} className="max-h-64 w-full rounded-md border object-contain" />
        : <p className="text-sm text-muted-foreground">{t('registry:capture.photoHint')}</p>}
    </>
  );
};

/** Reads the phone's position. Also used when recording a visit */
export const PositionButton = ({ position, onPosition }: { position: Position | null; onPosition: (p: Position) => void }) => {
  const { t } = useTranslation(['registry', 'common']);
  const [locating, setLocating] = useState(false);
  const locate = () => {
    if (!navigator.geolocation) { toast.error(t('common:notices.locationUnsupported')); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { onPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }); setLocating(false); },
      () => { toast.error(t('common:notices.gpsFailed')); setLocating(false); },
      // Satellite GPS: it works without a connection
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 },
    );
  };
  return (
    <div className="space-y-2">
      <Button type="button" size="lg" variant={position ? 'outline' : 'default'} className="w-full" onClick={locate} disabled={locating}>
        {locating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" /> : <LocateFixed className="mr-2 h-5 w-5" aria-hidden="true" />}
        {t(locating ? 'registry:capture.locating' : position ? 'registry:capture.positionAgain' : 'registry:capture.position')}
      </Button>
      {position && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="position">
          <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
          {position.lat.toFixed(6)}, {position.lng.toFixed(6)}{position.accuracy !== undefined && ` · ±${Math.round(position.accuracy)} m`}
        </p>
      )}
    </div>
  );
};

/** Opens the phone's camera; on a computer, the files */
export const PhotoButton = ({ label, accept = 'image/*', onPhoto }: { label: string; accept?: string; onPhoto: (f: File) => void }) => {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={input} type="file" accept={accept} capture="environment" className="hidden" aria-label={label}
        onChange={(e) => { const file = e.target.files?.[0]; if (file) onPhoto(file); e.target.value = ''; }} />
      <Button type="button" size="lg" variant="outline" className="w-full" onClick={() => input.current?.click()}>
        <Camera className="mr-2 h-5 w-5" aria-hidden="true" />{label}
      </Button>
    </>
  );
};

const CheckStep = ({ form, position, photo, children }: { form: typeof EMPTY; position: Position; photo: File | null; children: React.ReactNode }) => {
  const { t } = useTranslation(['registry', 'address']);
  const preview = usePreview(photo);
  const place = placeForSaving(form);
  const nearby = useNearby({ latitude: position.lat, longitude: position.lng, street: place.street, city: form.city, region: form.region, country: COUNTRY }).data ?? [];
  return (
    <>
      <div className="flex gap-3 rounded-lg border p-3">
        {preview ? <img src={preview} alt={t('address:photo')} className="h-24 w-24 shrink-0 rounded-md object-cover" /> : <MapPin className="h-6 w-6 shrink-0 text-muted-foreground" aria-hidden="true" />}
        <div className="min-w-0 space-y-1">
          <p className="break-words font-medium">{[form.building, formatPlace(place)].filter(Boolean).join(', ')}</p>
          <p className="text-sm text-muted-foreground">{form.city}, {form.region} · {t(`address:buildingTypes.${form.address_type}`)}</p>
          {form.description && <p className="break-words text-sm">{form.description}</p>}
          {!photo && <p className="text-sm text-muted-foreground">{t('registry:address.noPhoto')}</p>}
        </div>
      </div>
      {nearby.length > 0 && <NearbyList nearby={nearby} />}
      {children}
    </>
  );
};
