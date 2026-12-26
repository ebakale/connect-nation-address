// Floor and door of a home, shop or office inside a building (src/lib/units.ts)
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FLOORS, floorName, parseUnit, unitFrom } from '@/lib/units';

const NO_FLOORS = 'none';

interface UnitFieldsProps {
  /** The unit to start with, e.g. "3-B" */
  initial?: string | null;
  /** The unit, or null until there is a door */
  onChange: (unit: string | null) => void;
  disabled?: boolean;
}

/** To start again with another unit, give it a new `key` */
export const UnitFields = ({ initial, onChange, disabled }: UnitFieldsProps) => {
  const { t } = useTranslation(['address', 'common']);
  const id = useId();
  const start = parseUnit(initial);
  const [floor, setFloor] = useState<number | null>(start?.floor ?? null);
  const [door, setDoor] = useState(start?.door ?? '');

  const update = (nextFloor: number | null, nextDoor: string) => {
    setFloor(nextFloor);
    setDoor(nextDoor);
    onChange(unitFrom(nextFloor, nextDoor));
  };

  return (
    <div className="grid grid-cols-2 gap-3" data-testid="unit-fields">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-floor`}>{t('address:units.floorLabel')}</Label>
        <Select value={floor === null ? NO_FLOORS : String(floor)} disabled={disabled}
          onValueChange={(v) => update(v === NO_FLOORS ? null : Number(v), door)}>
          <SelectTrigger id={`${id}-floor`}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_FLOORS}>{t('address:units.noFloors')}</SelectItem>
            {FLOORS.map((f) => <SelectItem key={f} value={String(f)}>{floorName(f, t)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-door`}>{t('address:units.doorLabel')}</Label>
        <Input id={`${id}-door`} value={door} disabled={disabled} maxLength={6} autoComplete="off" placeholder="B"
          onChange={(e) => update(floor, e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
      </div>
    </div>
  );
};
