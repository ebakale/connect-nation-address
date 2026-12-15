// Street, neighbourhood and landmark fields, shared by the forms that create
// addresses. A street or a landmark is required (see src/lib/addressPlace.ts).
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from 'react-i18next';
import { hasStreetOrLandmark, type AddressPlace } from '@/lib/addressPlace';

interface AddressPlaceFieldsProps {
  value: { street: string; neighbourhood: string; landmark: string };
  onChange: (field: keyof AddressPlace, value: string) => void;
  /** Prefix for the fields' ids, when a page shows more than one form */
  idPrefix?: string;
  /** Show the "street or landmark" message once the person has tried to save */
  showMissing?: boolean;
}

export const AddressPlaceFields = ({ value, onChange, idPrefix = '', showMissing = false }: AddressPlaceFieldsProps) => {
  const { t } = useTranslation('address');
  const missing = showMissing && !hasStreetOrLandmark(value);
  const id = (name: string) => `${idPrefix}${name}`;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor={id('street')}>{t('place.street')}</Label>
          <Input
            id={id('street')}
            value={value.street}
            onChange={(e) => onChange('street', e.target.value)}
            placeholder={t('place.streetPlaceholder')}
            aria-invalid={missing || undefined}
          />
        </div>
        <div>
          <Label htmlFor={id('neighbourhood')}>{t('place.neighbourhood')}</Label>
          <Input
            id={id('neighbourhood')}
            value={value.neighbourhood}
            onChange={(e) => onChange('neighbourhood', e.target.value)}
            placeholder={t('place.neighbourhoodPlaceholder')}
          />
        </div>
      </div>
      <div>
        <Label htmlFor={id('landmark')}>{t('place.landmark')}</Label>
        <Textarea
          id={id('landmark')}
          value={value.landmark}
          onChange={(e) => onChange('landmark', e.target.value)}
          placeholder={t('place.landmarkPlaceholder')}
          rows={2}
          aria-invalid={missing || undefined}
          aria-describedby={id('place-hint')}
        />
        <p id={id('place-hint')} className={`text-xs mt-1 ${missing ? 'text-destructive' : 'text-muted-foreground'}`} role={missing ? 'alert' : undefined}>
          {missing ? t('place.needStreetOrLandmark') : t('place.landmarkHint')}
        </p>
      </div>
    </div>
  );
};
