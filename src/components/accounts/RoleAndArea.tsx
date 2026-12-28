// Choosing a role and where it works: the same two choices for a new account
// and for someone who already has one.
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { WHOLE_COUNTRY, areasFor, useRoleText, type Area, type RoleAreaKey, type RoleChoices } from '@/lib/staffAccounts';

export const RolePicker = ({ choices, value, onChange }: { choices: RoleChoices; value: string; onChange: (role: string) => void }) => {
  const { t } = useTranslation('system');
  const { roleName } = useRoleText();
  const areas = (Object.entries(choices) as [RoleAreaKey, readonly string[]][]).filter(([, roles]) => roles.length > 0);
  return (
    <div className="space-y-4" data-testid="roles">
      {areas.map(([area, roles]) => (
        <div key={area} role="group" aria-label={t(`accounts.areas.${area}`)}>
          {areas.length > 1 && <p className="mb-2 text-sm font-medium text-muted-foreground">{t(`accounts.areas.${area}`)}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {roles.map((role) => (
              <Button key={role} type="button" variant={value === role ? 'default' : 'outline'} aria-pressed={value === role}
                className="h-auto min-h-11 justify-start whitespace-normal text-left" onClick={() => onChange(role)}>{roleName(role)}</Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

const key = (a: Area) => `${a.scope_type}:${a.scope_value}`;

export const AreaPicker = ({ role, value, onChange }: { role: string; value: Area | null; onChange: (area: Area) => void }) => {
  const { t } = useTranslation('system');
  const { country, regions } = areasFor(role);
  const pick = (text: string) => {
    const at = text.indexOf(':');
    onChange({ scope_type: text.slice(0, at) as Area['scope_type'], scope_value: text.slice(at + 1) });
  };
  return (
    <Select value={value ? key(value) : ''} onValueChange={pick}>
      <SelectTrigger className="h-11" aria-label={t('accounts.area')}><SelectValue placeholder={t('accounts.chooseArea')} /></SelectTrigger>
      <SelectContent className="max-h-80">
        {country && <SelectItem value={key(WHOLE_COUNTRY)}>{t('accounts.wholeCountry')}</SelectItem>}
        {regions.map(({ region, whole, towns }) => (
          <SelectGroup key={region}>
            <SelectLabel>{region}</SelectLabel>
            {whole && <SelectItem value={`region:${region}`}>{t('accounts.wholeRegion', { region })}</SelectItem>}
            {towns.map((town) => <SelectItem key={town} value={`city:${town}`}>{town}</SelectItem>)}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
};
