// Supervisors: give the selected orders, which have no post office, one that
// delivers them. By default each goes to the office that serves its address.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Landmark, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AUTOMATIC_OFFICE, assignOffices, type OfficelessOrder } from '@/lib/assignOffices';
import type { PostOffice } from '@/types/postal';

interface AssignOfficeBarProps {
  orders: OfficelessOrder[];
  offices: PostOffice[];
  /** Called after every attempt: part of the orders may be done even when it fails */
  onDone: () => void;
}

export const AssignOfficeBar = ({ orders, offices, onDone }: AssignOfficeBarProps) => {
  const { t } = useTranslation('postal');
  const [office, setOffice] = useState(AUTOMATIC_OFFICE);
  const [saving, setSaving] = useState(false);

  const assign = async () => {
    setSaving(true);
    try {
      const { assigned, unmatched } = await assignOffices(orders, office);
      if (assigned > 0) toast.success(t('offices.bulk.done', { count: assigned }));
      if (unmatched > 0) toast.warning(t('offices.bulk.unmatched', { count: unmatched }));
      if (assigned === 0 && unmatched === 0) toast.info(t('offices.bulk.nothing'));
    } catch (error) {
      toast.error(t('offices.bulk.failed'), { description: (error as { message?: string })?.message });
    } finally {
      setSaving(false);
      onDone();
    }
  };

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <p className="text-sm text-muted-foreground">{t('offices.bulk.hint')}</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={office} onValueChange={setOffice} disabled={saving}>
          <SelectTrigger className="w-full sm:w-72" aria-label={t('offices.deliveredByLabel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={AUTOMATIC_OFFICE}>{t('offices.automatic')}</SelectItem>
            {offices.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={assign} disabled={saving || orders.length === 0}>
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Landmark className="h-4 w-4 mr-2" />}
          {t('offices.bulk.assign')} ({orders.length})
        </Button>
      </div>
    </div>
  );
};
