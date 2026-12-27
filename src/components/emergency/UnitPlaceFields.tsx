// The region and city a unit serves. Dispatchers are offered the units of the
// incident's city, so a unit without one could never be sent.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useUserRole } from '@/hooks/useUserRole';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { REGIONS, canonicalCity, canonicalRegion, citiesOf, regionOfCity } from '@/lib/places';
import { areasOfRoles } from '@/lib/roleArea';

export interface UnitPlace {
  coverage_region: string;
  coverage_city: string;
}

interface UnitPlaceFieldsProps {
  idPrefix: string;
  value: UnitPlace;
  onChange: (next: UnitPlace) => void;
}

export const UnitPlaceFields = ({ idPrefix, value, onChange }: UnitPlaceFieldsProps) => {
  const { t } = useTranslation('dashboard');
  const { isAdmin, scopesByRole } = useUserRole();
  // Supervisors choose within their own area; the database checks the same
  const areas = isAdmin ? [] : areasOfRoles(scopesByRole, ['police_supervisor']);
  const towns = (region: string) => citiesOf(region).filter((c) =>
    areas.length === 0 || areas.some((a) => canonicalCity(a) === c || canonicalRegion(a) === region));
  const regions = REGIONS.filter((r) => towns(r).length > 0);

  const city = canonicalCity(value.coverage_city) ?? value.coverage_city;
  const region = regionOfCity(city) ?? canonicalRegion(value.coverage_region) ?? (regions.length === 1 ? regions[0] : '');
  const cities = towns(region);
  const chosen = city || (cities.length === 1 ? cities[0] : '');

  useEffect(() => {
    if (region !== value.coverage_region || chosen !== value.coverage_city) {
      onChange({ coverage_region: region, coverage_city: chosen });
    }
  }, [region, chosen, value.coverage_region, value.coverage_city]);

  // A place outside the list or the person's area keeps showing until it is changed
  const withCurrent = (list: readonly string[], current: string) =>
    !current || list.includes(current) ? list : [current, ...list];
  const regionOptions = withCurrent(regions, region);
  const cityOptions = withCurrent(cities, chosen);

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}_region`}>{t('unitManagement.region')} *</Label>
        <Select
          value={region}
          onValueChange={(next) => onChange({ coverage_region: next, coverage_city: '' })}
          disabled={regionOptions.length === 1 && !!region}
        >
          <SelectTrigger id={`${idPrefix}_region`}><SelectValue placeholder={t('common:places.chooseRegion')} /></SelectTrigger>
          <SelectContent>
            {regionOptions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}_city`}>{t('unitManagement.city')} *</Label>
        <Select
          value={chosen}
          onValueChange={(next) => onChange({ coverage_region: region, coverage_city: next })}
          disabled={!region || (cityOptions.length === 1 && !!chosen)}
        >
          <SelectTrigger id={`${idPrefix}_city`}><SelectValue placeholder={t('common:places.chooseTown')} /></SelectTrigger>
          <SelectContent>
            {cityOptions.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </>
  );
};
