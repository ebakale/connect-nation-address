import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUILDING_TYPES } from '@/lib/buildingTypes';

interface BuildingTypeSelectProps {
  id?: string;
  value: string;
  onChange: (type: string) => void;
}

/** What the building is for (src/lib/buildingTypes.ts). A type from the older, longer list stays until another is chosen */
export const BuildingTypeSelect = ({ id, value, onChange }: BuildingTypeSelectProps) => {
  const { t } = useTranslation('address');
  const older = !!value && !(BUILDING_TYPES as readonly string[]).includes(value);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="bg-background"><SelectValue /></SelectTrigger>
      <SelectContent>
        {older && <SelectItem value={value}>{t(`address:addressTypes.${value}`, { defaultValue: value })}</SelectItem>}
        {BUILDING_TYPES.map((type) => <SelectItem key={type} value={type}>{t(`address:buildingTypes.${type}`)}</SelectItem>)}
      </SelectContent>
    </Select>
  );
};
