// A citizen asks for a building that has no address code yet. The request is for
// the building only: people give their floor and door when they declare their
// home, and organisations register themselves (OrganizationForm).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AddressPlaceFields } from '@/components/AddressPlaceFields';
import { BuildingTypeSelect } from '@/components/BuildingTypeSelect';
import { FileField } from '@/components/FileField';
import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
import { PositionField, type Position } from '@/components/PositionField';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { hasStreetOrLandmark, placeForSaving } from '@/lib/addressPlace';
import { DOCUMENT_ACCEPT, PHOTO_ACCEPT, documentAllowed, photoAllowed, uploadAddressPhoto, uploadOwnershipDocument } from '@/lib/requestFiles';

const COUNTRY = 'Equatorial Guinea';

interface AddressRequestFormProps {
  onSuccess: () => void;
  /** Back to the search, also when the building turns out to have a code */
  onCancel: () => void;
  /** The building was found on the map: it has a code, so there is nothing to request */
  onBuilding: (uac: string) => void;
}

export const AddressRequestForm = ({ onSuccess, onCancel, onBuilding }: AddressRequestFormProps) => {
  const { t } = useTranslation(['address', 'common']);
  const { user } = useAuth();
  const [form, setForm] = useState({
    region: '', city: '', street: '', neighbourhood: '', landmark: '', building: '',
    address_type: 'residential', claimant_type: 'owner', description: '', justification: '',
  });
  const [position, setPosition] = useState<Position | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [alreadyThere, setAlreadyThere] = useState(false);

  const set = (field: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  const proofMissing = form.claimant_type === 'owner' && !proof;
  const complete = !!position && !!form.region && !!form.city && hasStreetOrLandmark(form) && !!form.justification.trim() && !proofMissing;

  const send = async (knowsAlreadyThere: boolean) => {
    setTried(true);
    if (!user) return void toast.error(t('address:mustBeLoggedIn'));
    if (!complete || !position) return void toast.error(t('address:fillAllRequired'));

    setSending(true);
    try {
      const place = placeForSaving(form);
      if (!knowsAlreadyThere) {
        // Says only whether there is one, never which. When it cannot be checked, the reviewer's own check still runs
        const { data } = await supabase.rpc('check_address_duplicates', {
          p_latitude: position.latitude, p_longitude: position.longitude,
          p_street: place.street ?? '', p_city: form.city, p_region: form.region, p_country: COUNTRY,
        });
        if ((data as { has_duplicates?: boolean } | null)?.has_duplicates) {
          setAlreadyThere(true);
          return;
        }
      }
      const { error } = await supabase.from('address_requests').insert({
        ...form, ...place,
        country: COUNTRY,
        building: form.building.trim() || null,
        requester_id: user.id,
        latitude: position.latitude,
        longitude: position.longitude,
        photo_url: photo ? await uploadAddressPhoto(user.id, photo) : null,
        proof_path: proof ? await uploadOwnershipDocument(user.id, proof) : null,
      });
      if (error) throw error;
      toast.success(t('address:requestSubmittedToast'));
      onSuccess();
    } catch (error) {
      console.error('Address request not sent:', error);
      toast.error(t('address:failedToSubmit'));
    } finally {
      setSending(false);
    }
  };

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); send(false); }} className="space-y-5" data-testid="address-request-form">
      <Alert><AlertDescription>{t('address:request.buildingOnly')}</AlertDescription></Alert>

      <PositionField value={position} onChange={(p) => { setPosition(p); setAlreadyThere(false); }} onBuilding={(building) => onBuilding(building.uac)}
        error={tried && !position ? t('address:request.positionRequired') : undefined} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="region">{t('address:provinceRegion')} *</Label>
          <RegionSelect id="region" value={form.region} invalid={tried && !form.region}
            onChange={(region) => setForm((prev) => (region === prev.region ? prev : { ...prev, region, city: '' }))} />
        </div>
        <div>
          <Label htmlFor="city">{t('address:city')} *</Label>
          <CitySelect id="city" region={form.region} value={form.city} invalid={tried && !form.city}
            onChange={(city, region) => setForm((prev) => ({ ...prev, city, region: region ?? prev.region }))} />
        </div>
      </div>

      <AddressPlaceFields value={form} onChange={(field, value) => set(field)(value)} showMissing={tried} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="building">{t('address:buildingApartment')}</Label>
          <Input id="building" value={form.building} onChange={(e) => set('building')(e.target.value)} placeholder={t('address:buildingPlaceholder')} />
        </div>
        <div>
          <Label htmlFor="address_type">{t('address:request.buildingType')}</Label>
          <BuildingTypeSelect id="address_type" value={form.address_type} onChange={set('address_type')} />
        </div>
      </div>

      <div>
        <Label htmlFor="claimant_type">{t('address:request.youAre')}</Label>
        <Select value={form.claimant_type} onValueChange={set('claimant_type')}>
          <SelectTrigger id="claimant_type" className="bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="owner">{t('address:propertyOwner')}</SelectItem>
            <SelectItem value="resident">{t('address:resident')}</SelectItem>
            <SelectItem value="representative">{t('address:authorizedRepresentative')}</SelectItem>
            <SelectItem value="other">{t('address:other')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <FileField testId="proof-file" label={`${t('address:proofOfOwnership')}${form.claimant_type === 'owner' ? ' *' : ''}`}
        hint={`${t('address:proofExamples')}. ${t('address:proof.private')}`}
        accept={DOCUMENT_ACCEPT} allowed={documentAllowed} notAllowed={t('address:units.document.badFile')}
        file={proof} onChange={setProof} error={tried && proofMissing ? t('address:proofOfOwnershipRequired') : undefined} />

      <FileField camera label={t('address:addressPhoto')} hint={t('address:request.photoHint')}
        accept={PHOTO_ACCEPT} allowed={photoAllowed} notAllowed={t('address:request.badPhoto')} file={photo} onChange={setPhoto} />

      <div>
        <Label htmlFor="description">{t('address:description')}</Label>
        <Textarea id="description" rows={2} value={form.description} onChange={(e) => set('description')(e.target.value)} placeholder={t('address:descriptionPlaceholder')} />
      </div>
      <div>
        <Label htmlFor="justification">{t('address:request.why')} *</Label>
        <Textarea id="justification" rows={2} value={form.justification} aria-invalid={(tried && !form.justification.trim()) || undefined}
          onChange={(e) => set('justification')(e.target.value)} placeholder={t('address:request.whyPlaceholder')} />
      </div>

      {alreadyThere && (
        <Alert role="alert" data-testid="already-there">
          <AlertDescription className="space-y-3">
            <p>{t('address:request.alreadyThere')}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" onClick={onCancel}>{t('address:request.findIt')}</Button>
              <Button type="button" variant="outline" disabled={sending} onClick={() => send(true)}>{t('address:request.sendAnyway')}</Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>{t('common:back')}</Button>
        {!alreadyThere && (
          <Button type="submit" disabled={sending} className="flex-1">{sending ? t('address:submitting') : t('address:submitRequest')}</Button>
        )}
      </div>
    </form>
  );
};
