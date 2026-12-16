// Opening hours of a post office, picked rather than typed: for weekdays,
// Saturday and Sunday, closed or open from a time to a time (half hours).
// Stored in the form of src/lib/openingHours.ts.
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DAY_GROUPS, DEFAULT_HOURS, TIME_STEPS, parseOpeningHours, serializeOpeningHours, type DayGroup,
} from '@/lib/openingHours';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export const OpeningHoursPicker = ({ value, onChange }: Props) => {
  const { t } = useTranslation('postal');
  const parsed = parseOpeningHours(value);
  const hours = parsed ?? DEFAULT_HOURS;
  // Hours typed before the picker existed are shown, so nothing is lost unnoticed
  const oldText = value.trim() && !parsed ? value : null;

  const set = (group: DayGroup, patch: Partial<(typeof hours)[DayGroup]>) => {
    const next = { ...hours, [group]: { ...hours[group], ...patch } };
    // Closing time always after opening time
    if (!next[group].closed && next[group].close <= next[group].open) {
      const later = TIME_STEPS.find((s) => s > next[group].open);
      next[group] = { ...next[group], close: later ?? next[group].open };
    }
    onChange(serializeOpeningHours(next));
  };

  return (
    <div className="space-y-3 sm:col-span-2" data-testid="opening-hours">
      <Label>{t('poBox.offices.opening_hours')}</Label>
      {oldText && <p className="text-xs text-muted-foreground">{t('openingHours.oldText', { text: oldText })}</p>}
      {DAY_GROUPS.map((group) => (
        <div key={group} className="flex flex-wrap items-center gap-2 rounded-md border p-2">
          <span className="w-24 text-sm font-medium">{t(`openingHours.days.${group}`)}</span>
          <div className="flex items-center gap-2">
            <Switch
              id={`hours-${group}`}
              checked={!hours[group].closed}
              onCheckedChange={(open) => set(group, { closed: !open })}
              aria-label={t('openingHours.openThatDay', { days: t(`openingHours.days.${group}`) })}
            />
            <Label htmlFor={`hours-${group}`} className="text-xs text-muted-foreground">
              {hours[group].closed ? t('openingHours.closed') : t('openingHours.open')}
            </Label>
          </div>
          {!hours[group].closed && (
            <div className="flex items-center gap-1">
              <TimeSelect value={hours[group].open} onChange={(open) => set(group, { open })} label={t('openingHours.from')} />
              <span className="text-muted-foreground">–</span>
              <TimeSelect value={hours[group].close} onChange={(close) => set(group, { close })} label={t('openingHours.to')}
                after={hours[group].open} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const TimeSelect = ({ value, onChange, label, after }: { value: string; onChange: (v: string) => void; label: string; after?: string }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger className="h-8 w-[5.5rem]" aria-label={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {TIME_STEPS.filter((s) => !after || s > after).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
    </SelectContent>
  </Select>
);
