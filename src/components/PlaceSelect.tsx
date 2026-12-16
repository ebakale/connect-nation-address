// Region and town pickers from the one place list (src/lib/places.ts), for
// forms that used to take typed text. A stored spelling that only differs in
// accents, dashes or case is shown, and saved, as the list spells it. One that
// is not on the list at all stays selectable, marked, so editing a record never
// loses its place without the person choosing another.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CITIES_BY_REGION, REGIONS, canonicalCity, canonicalRegion, citiesOf, regionOfCity } from '@/lib/places';
import { cn } from '@/lib/utils';

interface RegionSelectProps {
  id?: string;
  value: string | null | undefined;
  onChange: (region: string) => void;
  invalid?: boolean;
  disabled?: boolean;
}

export const RegionSelect = ({ id, value, onChange, invalid, disabled }: RegionSelectProps) => {
  const { t } = useTranslation('common');
  const known = canonicalRegion(value);
  // Save the list's spelling of a region written another way
  useEffect(() => {
    if (value && known && known !== value) onChange(known);
  }, [value, known, onChange]);
  const shown = known ?? value ?? '';

  return (
    <Select value={shown || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className={cn(invalid && 'border-destructive')}>
        <SelectValue placeholder={t('places.chooseRegion')} />
      </SelectTrigger>
      <SelectContent>
        {shown && !known && <SelectItem value={shown}>{t('places.notOnList', { place: shown })}</SelectItem>}
        {REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
      </SelectContent>
    </Select>
  );
};

interface CitySelectProps {
  id?: string;
  /** Limits the towns to this region when it is on the list */
  region?: string | null;
  value: string | null | undefined;
  /** The town, and the region it is in (to fill in the region when it is empty or another) */
  onChange: (city: string, region: string | null) => void;
  invalid?: boolean;
  disabled?: boolean;
}

export const CitySelect = ({ id, region, value, onChange, invalid, disabled }: CitySelectProps) => {
  const { t } = useTranslation('common');
  const known = canonicalCity(value);
  useEffect(() => {
    if (value && known && known !== value) onChange(known, regionOfCity(known));
  }, [value, known, onChange]);
  const shown = known ?? value ?? '';
  const inRegion = citiesOf(region);
  const pick = (city: string) => onChange(city, regionOfCity(city));

  return (
    <Select value={shown || undefined} onValueChange={pick} disabled={disabled}>
      <SelectTrigger id={id} className={cn(invalid && 'border-destructive')}>
        <SelectValue placeholder={t('places.chooseTown')} />
      </SelectTrigger>
      <SelectContent>
        {shown && !known && <SelectItem value={shown}>{t('places.notOnList', { place: shown })}</SelectItem>}
        {inRegion.length > 0
          ? inRegion.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)
          : REGIONS.map((r) => (
            <SelectGroup key={r}>
              <SelectLabel>{r}</SelectLabel>
              {CITIES_BY_REGION[r].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectGroup>
          ))}
      </SelectContent>
    </Select>
  );
};
