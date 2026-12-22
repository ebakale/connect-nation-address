// Whether the box holder is texted when mail arrives in the box.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { setPoBoxSms } from '@/hooks/useOrderMessages';
import type { PoBox } from '@/types/postal';
import { getErrorMessage } from '@/lib/utils';

export const PoBoxSmsSwitch = ({ box, onChanged }: { box: PoBox; onChanged?: () => void }) => {
  const { t } = useTranslation('postal');
  const [on, setOn] = useState(box.sms_notifications !== false);
  const [busy, setBusy] = useState(false);
  const id = `po-box-sms-${box.id}`;

  const change = async (value: boolean) => {
    setBusy(true);
    setOn(value);
    try {
      await setPoBoxSms(box.id, value);
      toast.success(value ? t('sms.box.turnedOn') : t('sms.box.turnedOff'));
      onChanged?.();
    } catch (err) {
      setOn(!value);
      toast.error(t('sms.box.failed'), { description: getErrorMessage(err, '') || undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <Label htmlFor={id} className="font-medium">{t('sms.box.label')}</Label>
        <p className="text-xs text-muted-foreground">
          {box.holder_phone ? t('sms.box.hint', { phone: box.holder_phone }) : t('sms.box.noPhone')}
        </p>
      </div>
      <Switch id={id} checked={on} disabled={busy} onCheckedChange={change} />
    </div>
  );
};
