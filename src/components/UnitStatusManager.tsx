// What a unit says about itself: free, busy, out of service or off duty. While
// it attends an incident its status follows the incident's steps on its own.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { MANUAL_UNIT_STATUSES, updateUnit } from '@/lib/unitStatus';

interface UnitStatusManagerProps {
  unit: { id: string; unit_code: string; unit_name: string; status: string };
  onUpdate: () => void;
}

export const UnitStatusManager = ({ unit, onUpdate }: UnitStatusManagerProps) => {
  const { t } = useTranslation('emergency');
  const [status, setStatus] = useState(unit.status);
  const [saving, setSaving] = useState(false);
  useEffect(() => setStatus(unit.status), [unit.id, unit.status]);

  const save = async (next: string) => {
    setSaving(true);
    try {
      await updateUnit(unit.id, { status: next });
      setStatus(next);
      toast.success(t('unitStatusManager.statusUpdatedTo', { status: t(`centre.unitStatus.${next}`) }));
      onUpdate();
    } catch (error) {
      console.error('Unit status not saved:', error);
      toast.error(t('unitStatusManager.failedToUpdateStatus'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3" data-testid="unit-status">
      <p className="text-sm">
        {unit.unit_code} · {unit.unit_name}: <strong>{t(`centre.unitStatus.${status}`, { defaultValue: status })}</strong>
      </p>
      <div className="grid grid-cols-2 gap-2">
        {MANUAL_UNIT_STATUSES.map((value) => (
          <Button
            key={value}
            variant={status === value ? 'default' : 'outline'}
            aria-pressed={status === value}
            className={cn('h-12 whitespace-normal', status === value && 'pointer-events-none')}
            disabled={saving}
            onClick={() => void save(value)}
          >
            {t(`centre.unitStatus.${value}`)}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t('unitStatusManager.automatic')}</p>
    </div>
  );
};
