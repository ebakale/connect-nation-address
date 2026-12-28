// Correcting the place of an address or of a request.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AddressPlaceFields } from '@/components/AddressPlaceFields';
import { BuildingTypeSelect } from '@/components/BuildingTypeSelect';
import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { hasStreetOrLandmark, placeForSaving } from '@/lib/addressPlace';

export interface PlaceValues {
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  building?: string | null;
  city: string;
  region: string;
  address_type: string;
  description?: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface PlaceFormProps {
  value: PlaceValues;
  /** Whether the position may be changed: not once an address has its code, which is made from it */
  position?: boolean;
  action: string;
  busy: boolean;
  onSave: (value: PlaceValues) => void;
  onCancel: () => void;
}

export const PlaceForm = ({ value, position, action, busy, onSave, onCancel }: PlaceFormProps) => {
  const { t } = useTranslation(['address', 'registry']);
  const [form, setForm] = useState({ ...value, latitude: value.latitude?.toString() ?? '', longitude: value.longitude?.toString() ?? '' });
  const [tried, setTried] = useState(false);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const lat = parseFloat(form.latitude);
  const lng = parseFloat(form.longitude);
  const badPosition = !!position && !(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180);
  const save = () => {
    setTried(true);
    if (!hasStreetOrLandmark(form) || !form.city || !form.region || badPosition) return;
    onSave({
      ...placeForSaving(form), building: form.building?.trim() || null, city: form.city, region: form.region,
      address_type: form.address_type, description: form.description?.trim() || null,
      latitude: position ? lat : value.latitude, longitude: position ? lng : value.longitude,
    });
  };
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <AddressPlaceFields idPrefix="place-" showMissing={tried}
        value={{ street: form.street ?? '', neighbourhood: form.neighbourhood ?? '', landmark: form.landmark ?? '' }}
        onChange={(field, v) => set({ [field]: v })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="place-region">{t('address:region')}</Label>
          <RegionSelect id="place-region" value={form.region} onChange={(region) => set({ region })} />
        </div>
        <div>
          <Label htmlFor="place-city">{t('address:city')}</Label>
          <CitySelect id="place-city" region={form.region} value={form.city} onChange={(city, region) => setForm((f) => ({ ...f, city, region: region ?? f.region }))} />
        </div>
        <div>
          <Label htmlFor="place-building">{t('address:buildingHouseNumber')}</Label>
          <Input id="place-building" value={form.building ?? ''} onChange={(e) => set({ building: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="place-type">{t('address:request.buildingType')}</Label>
          <BuildingTypeSelect id="place-type" value={form.address_type} onChange={(address_type) => set({ address_type })} />
        </div>
        {position && (
          <>
            <div>
              <Label htmlFor="place-lat">{t('address:latitude')}</Label>
              <Input id="place-lat" inputMode="decimal" value={form.latitude} onChange={(e) => set({ latitude: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="place-lng">{t('address:longitude')}</Label>
              <Input id="place-lng" inputMode="decimal" value={form.longitude} onChange={(e) => set({ longitude: e.target.value })} />
            </div>
          </>
        )}
      </div>
      {tried && badPosition && <p role="alert" className="text-sm text-destructive">{t('registry:place.badPosition')}</p>}
      <div>
        <Label htmlFor="place-description">{t('address:description')}</Label>
        <Textarea id="place-description" rows={2} value={form.description ?? ''} onChange={(e) => set({ description: e.target.value })} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>{action}</Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>{t('registry:steps.cancel')}</Button>
      </div>
    </form>
  );
};
