// Pick the post office whose orders a list shows, or all of them.
import { useTranslation } from 'react-i18next';
import { Landmark } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PostOffice } from '@/types/postal';

export const ALL_OFFICES = 'all';
/** The orders no post office delivers yet */
export const NO_OFFICE = 'none';

interface OfficeFilterProps {
  offices: PostOffice[];
  /** An office id, ALL_OFFICES or NO_OFFICE */
  value: string;
  onChange: (value: string) => void;
  myOfficeId: string | null;
  /** Also offer the orders without a post office */
  offerNone?: boolean;
}

export const OfficeFilter = ({ offices, value, onChange, myOfficeId, offerNone = false }: OfficeFilterProps) => {
  const { t } = useTranslation('postal');
  if (offices.length === 0) return null;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-72" aria-label={t('offices.filter')}>
        <Landmark className="h-4 w-4 mr-2 shrink-0 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_OFFICES}>{t('offices.all')}</SelectItem>
        {offerNone && <SelectItem value={NO_OFFICE}>{t('offices.withoutOffice')}</SelectItem>}
        {offices.map((o) => (
          <SelectItem key={o.id} value={o.id}>
            {o.name}{o.id === myOfficeId ? ` (${t('offices.yours').toLowerCase()})` : ''}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
