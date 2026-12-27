// The period of the centre manager's figures and access list.
import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const PERIODS = [1, 7, 30, 90];

export const PeriodSelect = ({ days, onChange }: { days: number; onChange: (days: number) => void }) => {
  const { t } = useTranslation('emergency');
  return (
    <Select value={String(days)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger className="w-full sm:w-56" aria-label={t('centre.period.label')}><SelectValue /></SelectTrigger>
      <SelectContent>
        {PERIODS.map((d) => <SelectItem key={d} value={String(d)}>{t(`centre.period.d${d}`)}</SelectItem>)}
      </SelectContent>
    </Select>
  );
};
