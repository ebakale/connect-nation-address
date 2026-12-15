// A unit's service (police, fire, ambulance) and its kind of unit.
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EMERGENCY_SERVICES, UNIT_TYPES, serviceOf, unitTypeKey, type EmergencyService } from '@/lib/emergencyServices';

interface UnitServiceFieldsProps {
  idPrefix: string;
  value: { service?: string | null; unit_type: string };
  onChange: (next: { service: EmergencyService; unit_type: string }) => void;
}

export const UnitServiceFields = ({ idPrefix, value, onChange }: UnitServiceFieldsProps) => {
  const { t } = useTranslation('emergency');
  const service = serviceOf(value);
  const types = UNIT_TYPES[service];
  // A unit type from before this list keeps showing until it is changed
  const options = types.includes(value.unit_type) ? types : [value.unit_type, ...types];

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}_service`}>{t('responseServices.label')}</Label>
        <Select
          value={service}
          onValueChange={(next) => onChange({ service: next as EmergencyService, unit_type: UNIT_TYPES[next as EmergencyService][0] })}
        >
          <SelectTrigger id={`${idPrefix}_service`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {EMERGENCY_SERVICES.map((s) => <SelectItem key={s} value={s}>{t(`responseServices.names.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}_unit_type`}>{t('responseServices.unitType')}</Label>
        <Select value={value.unit_type} onValueChange={(unit_type) => onChange({ service, unit_type })}>
          <SelectTrigger id={`${idPrefix}_unit_type`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {options.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`unitManagement.unitTypes.${unitTypeKey(type)}`, { defaultValue: type.replace(/_/g, ' ') })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
};
