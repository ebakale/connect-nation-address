// The one form that registers a business or an institution (school, clinic,
// ministry...), in a building that has its code or in a new place. A verifier
// approves it (BusinessAddressRequestCard).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AddressPlaceFields } from '@/components/AddressPlaceFields';
import { BuildingFinder, BuildingLine, type FoundBuilding } from '@/components/BuildingFinder';
import { FileField } from '@/components/FileField';
import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
import { PositionField, type Position } from '@/components/PositionField';
import { PremisesChoice, type Premises } from '@/components/PremisesChoice';
import type { MapBuilding } from '@/hooks/useBuildingsOnMap';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { hasStreetOrLandmark, placeForSaving } from '@/lib/addressPlace';
import { BUSINESS_CATEGORIES, ORGANIZATION_PLACES, isInstitution } from '@/lib/organizations';
import { DOCUMENT_ACCEPT, PHOTO_ACCEPT, documentAllowed, photoAllowed, uploadAddressPhoto, uploadOwnershipDocument } from '@/lib/requestFiles';

interface OrganizationFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

const START = {
  organizationName: '', businessCategory: '', businessAddressType: 'COMMERCIAL', registrationNumber: '', taxId: '',
  region: '', city: '', street: '', neighbourhood: '', landmark: '', building: '', description: '',
  primaryContactName: '', primaryContactPhone: '', primaryContactEmail: '', secondaryContactPhone: '', websiteUrl: '',
  employeeCount: '', customerCapacity: '', parkingCapacity: '', servicesOffered: '', languagesSpoken: 'Spanish',
};
const START_CHOICES = {
  parkingAvailable: false, wheelchairAccessible: false, publicService: false, appointmentRequired: false,
  publiclyVisible: true, showOnMaps: true, showContactInfo: true,
};
type TextField = keyof typeof START;
type Choice = keyof typeof START_CHOICES;

const list = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean);
const count = (text: string) => (Number.parseInt(text, 10) > 0 ? Number.parseInt(text, 10) : null);

export const OrganizationForm = ({ onSuccess, onCancel }: OrganizationFormProps) => {
  const { t } = useTranslation(['business', 'address', 'common']);
  const { user } = useAuth();
  // The registered building it is in, or a place with no code yet
  const [where, setWhere] = useState<FoundBuilding | MapBuilding | 'new' | null>(null);
  const [scope, setScope] = useState<Premises>();
  const [unit, setUnit] = useState<string | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [form, setForm] = useState(START);
  const [choices, setChoices] = useState(START_CHOICES);
  const [proof, setProof] = useState<File | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);

  const set = (field: TextField) => (value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  const choosePlace = (next: typeof where) => { setWhere(next); setScope(undefined); setUnit(null); };

  if (!where) {
    return (
      <div className="space-y-4" data-testid="organization-form">
        <p className="text-sm text-muted-foreground">{t('business:form.whereFirst')}</p>
        <BuildingFinder onSelect={choosePlace} onNotListed={() => choosePlace('new')} notListedLabel={t('business:form.notListed')} />
        <Button type="button" variant="ghost" className="w-full" onClick={onCancel}>{t('common:cancel')}</Button>
      </div>
    );
  }

  const institution = isInstitution(form.businessCategory);
  const placeComplete = where !== 'new' || (!!position && !!form.region && !!form.city && hasStreetOrLandmark(form));
  const complete = placeComplete && !!scope && (scope === 'BUILDING' || !!unit)
    && !!form.organizationName.trim() && !!form.businessCategory && (!institution || !!proof);

  const send = async () => {
    setTried(true);
    if (!user) return void toast.error(t('address:mustBeLoggedIn'));
    if (!complete) return void toast.error(t('common:fillRequired'));

    setSending(true);
    try {
      const place = where === 'new'
        ? { ...placeForSaving(form), ...position, city: form.city, region: form.region, building: form.building.trim() || null }
        : { uac: where.uac };
      const { data, error } = await supabase.functions.invoke('register-business-address', {
        body: {
          ...place,
          unit: scope === 'UNIT' ? unit : null,
          organizationName: form.organizationName.trim(),
          businessCategory: form.businessCategory,
          businessAddressType: form.businessAddressType,
          description: form.description,
          registrationNumber: form.registrationNumber, taxId: form.taxId,
          primaryContactName: form.primaryContactName, primaryContactPhone: form.primaryContactPhone,
          primaryContactEmail: form.primaryContactEmail, secondaryContactPhone: form.secondaryContactPhone, websiteUrl: form.websiteUrl,
          employeeCount: count(form.employeeCount), customerCapacity: count(form.customerCapacity), parkingCapacity: count(form.parkingCapacity),
          servicesOffered: list(form.servicesOffered), languagesSpoken: list(form.languagesSpoken),
          ...choices,
          proofPath: proof ? await uploadOwnershipDocument(user.id, proof) : null,
          photoUrl: photo ? await uploadAddressPhoto(user.id, photo) : null,
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error('The registration was not confirmed');
      toast.success(t('business:registration.successMessage'));
      onSuccess();
    } catch (error) {
      console.error('Organisation not registered:', error);
      toast.error(t('business:form.failed'));
    } finally {
      setSending(false);
    }
  };

  const text = (field: TextField, label: string, type = 'text') => (
    <div key={field}>
      <Label htmlFor={field}>{label}</Label>
      <Input id={field} type={type} min={type === 'number' ? 0 : undefined} value={form[field]} onChange={(e) => set(field)(e.target.value)} />
    </div>
  );
  const tick = (field: Choice) => (
    <div key={field} className="flex items-center gap-2">
      <Checkbox id={field} checked={choices[field]} onCheckedChange={(on) => setChoices((prev) => ({ ...prev, [field]: on === true }))} />
      <Label htmlFor={field}>{t(`business:registration.${field}`)}</Label>
    </div>
  );
  const heading = (label: string) => <h3 className="border-t border-border pt-4 font-semibold">{label}</h3>;

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); send(); }} className="space-y-5" data-testid="organization-form">
      <div className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-3">
        {where === 'new' ? <span className="flex-1 text-sm font-medium">{t('business:form.newPlace')}</span> : <BuildingLine building={where} />}
        <Button type="button" variant="outline" size="sm" onClick={() => choosePlace(null)}>{t('business:form.change')}</Button>
      </div>

      {where === 'new' && (
        <>
          <PositionField value={position} onChange={setPosition} onBuilding={choosePlace} error={tried && !position ? t('address:request.positionRequired') : undefined} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="region">{t('common:region')} *</Label>
              <RegionSelect id="region" value={form.region} invalid={tried && !form.region}
                onChange={(region) => setForm((prev) => (region === prev.region ? prev : { ...prev, region, city: '' }))} />
            </div>
            <div>
              <Label htmlFor="city">{t('common:city')} *</Label>
              <CitySelect id="city" region={form.region} value={form.city} invalid={tried && !form.city}
                onChange={(city, region) => setForm((prev) => ({ ...prev, city, region: region ?? prev.region }))} />
            </div>
          </div>
          <AddressPlaceFields idPrefix="organization-" value={form} onChange={(field, value) => set(field)(value)} showMissing={tried} />
          <div>
            <Label htmlFor="building">{t('address:buildingApartment')}</Label>
            <Input id="building" value={form.building} placeholder={t('address:buildingPlaceholder')} onChange={(e) => set('building')(e.target.value)} />
          </div>
        </>
      )}

      <PremisesChoice scope={scope} onScope={(s) => { setScope(s); setUnit(null); }} onUnit={setUnit} hint={t('business:form.premisesHint')}
        scopeMissing={tried && !scope} unitMissing={tried && scope === 'UNIT' && !unit} />

      {heading(t('business:registration.organizationDetails'))}
      <div>
        <Label htmlFor="organizationName">{t('business:registration.organizationName')} *</Label>
        <Input id="organizationName" value={form.organizationName} aria-invalid={(tried && !form.organizationName.trim()) || undefined}
          onChange={(e) => set('organizationName')(e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="category">{t('business:form.category')} *</Label>
          <Select value={form.businessCategory} onValueChange={(category) => setForm((prev) => ({
            ...prev, businessCategory: category,
            businessAddressType: isInstitution(category) ? 'INSTITUTIONAL' : prev.businessAddressType === 'INSTITUTIONAL' ? 'COMMERCIAL' : prev.businessAddressType,
          }))}>
            <SelectTrigger id="category" aria-invalid={(tried && !form.businessCategory) || undefined}><SelectValue placeholder={t('business:form.chooseCategory')} /></SelectTrigger>
            <SelectContent>{BUSINESS_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{t(`business:categories.${c}`)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="placeType">{t('common:addressType')}</Label>
          <Select value={form.businessAddressType} onValueChange={set('businessAddressType')}>
            <SelectTrigger id="placeType"><SelectValue /></SelectTrigger>
            <SelectContent>{ORGANIZATION_PLACES.map((p) => <SelectItem key={p} value={p}>{t(`business:addressTypes.${p}`)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {text('registrationNumber', t('business:registration.registrationNumber'))}
        {text('taxId', t('business:registration.taxId'))}
      </div>
      <div>
        <Label htmlFor="description">{t('common:description')}</Label>
        <Textarea id="description" rows={2} value={form.description} placeholder={t('business:registration.descriptionPlaceholder')} onChange={(e) => set('description')(e.target.value)} />
      </div>
      <FileField testId="proof-file" label={`${t('business:form.proof')}${institution ? ' *' : ''}`}
        hint={`${t(institution ? 'business:form.proofInstitution' : 'business:form.proofBusiness')} ${t('address:proof.private')}`}
        accept={DOCUMENT_ACCEPT} allowed={documentAllowed} notAllowed={t('address:units.document.badFile')}
        file={proof} onChange={setProof} error={tried && institution && !proof ? t('business:form.proofRequired') : undefined} />
      <FileField camera label={t('business:form.photo')} hint={t('address:request.photoHint')}
        accept={PHOTO_ACCEPT} allowed={photoAllowed} notAllowed={t('address:request.badPhoto')} file={photo} onChange={setPhoto} />

      {heading(t('business:registration.contactInformation'))}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {text('primaryContactName', t('business:registration.primaryContact'))}
        {text('primaryContactPhone', t('business:registration.primaryPhone'), 'tel')}
        {text('secondaryContactPhone', t('business:registration.secondaryPhone'), 'tel')}
        {text('primaryContactEmail', t('business:registration.primaryEmail'), 'email')}
        {text('websiteUrl', t('business:registration.website'), 'url')}
      </div>

      {heading(t('business:registration.operatingInformation'))}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {text('employeeCount', t('business:registration.employeeCount'), 'number')}
        {text('customerCapacity', t('business:registration.customerCapacity'), 'number')}
        {text('servicesOffered', `${t('business:registration.servicesOffered')} (${t('common:commaSeparated')})`)}
        {text('languagesSpoken', `${t('business:registration.languagesSpoken')} (${t('common:commaSeparated')})`)}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(['parkingAvailable', 'wheelchairAccessible', 'publicService', 'appointmentRequired'] as const).map(tick)}
      </div>
      {choices.parkingAvailable && text('parkingCapacity', t('business:registration.parkingCapacity'), 'number')}

      {heading(t('business:registration.visibilitySettings'))}
      <div className="space-y-3">{(['publiclyVisible', 'showOnMaps', 'showContactInfo'] as const).map(tick)}</div>

      <div className="flex gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>{t('common:cancel')}</Button>
        <Button type="submit" disabled={sending} className="flex-1">{sending ? t('address:submitting') : t('business:registration.submitButton')}</Button>
      </div>
    </form>
  );
};
