// What counter staff can do with an item held at customs: record the
// customs decision, take the duty, or (supervisors) send it back.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FilterList, FilterTabs, FilterTrigger } from '@/components/ui/filter-tabs';
import { usePostalRole } from '@/hooks/usePostalRole';
import { CustomsDecision, recordCustomsDecision, returnToSender, takeCustomsDuty } from '@/hooks/useInternationalMail';
import { formatFcfa } from '@/lib/counterReceipt';
import type { InternationalItem } from '@/types/postal';
import { getErrorMessage } from '@/lib/utils';
import { CounterPaymentDialog } from './CounterPaymentDialog';

interface CustomsActionsProps {
  item: InternationalItem;
  orderNumber: string;
  orderStatus: string;
  recipientName: string;
  onChanged: () => void;
}

export const CustomsActions = ({ item, orderNumber, orderStatus, recipientName, onChanged }: CustomsActionsProps) => {
  const { t, i18n } = useTranslation('postal');
  const { isPostalClerk, isPostalDispatcher, isPostalSupervisor, isAdmin } = usePostalRole();
  const [open, setOpen] = useState<'decide' | 'duty' | 'return' | null>(null);
  const atCustoms = orderStatus === 'held_at_customs' && (item.customs_status === 'held' || item.customs_status === 'duty_due');
  const isCounterStaff = isPostalClerk || isPostalDispatcher || isPostalSupervisor || isAdmin;
  if (!atCustoms || !isCounterStaff) return null;

  const close = (changed: boolean) => { setOpen(null); if (changed) onChanged(); };

  return (
    <div className="flex flex-wrap gap-2">
      {item.customs_status === 'duty_due' && item.duty_amount != null && (
        <Button size="sm" onClick={() => setOpen('duty')}>
          {t('international.takeDuty', { price: formatFcfa(item.duty_amount, i18n.language) })}
        </Button>
      )}
      <Button size="sm" variant={item.customs_status === 'held' ? 'default' : 'outline'} onClick={() => setOpen('decide')}>
        {item.customs_status === 'held' ? t('international.recordDecision') : t('international.changeDecision')}
      </Button>
      {(isPostalSupervisor || isAdmin) && (
        <Button size="sm" variant="outline" onClick={() => setOpen('return')}>{t('international.returnToSender')}</Button>
      )}

      {open === 'decide' && <DecisionDialog item={item} orderNumber={orderNumber} onClose={close} />}
      {open === 'return' && <ReturnDialog item={item} orderNumber={orderNumber} onClose={close} />}
      {open === 'duty' && (
        <CounterPaymentDialog
          title={t('international.takeDutyTitle')}
          item={t('international.dutyFor', { tracking: item.tracking_number, order: orderNumber })}
          price={item.duty_amount}
          defaultPayer={recipientName}
          allowWaive={false}
          take={(input) => takeCustomsDuty(item.order_id, input)}
          onClose={close}
        />
      )}
    </div>
  );
};

const DecisionDialog = ({ item, orderNumber, onClose }: { item: InternationalItem; orderNumber: string; onClose: (changed: boolean) => void }) => {
  const { t } = useTranslation('postal');
  const [decision, setDecision] = useState<CustomsDecision>('released');
  const [duty, setDuty] = useState(item.duty_amount != null ? String(item.duty_amount) : '');
  const [reference, setReference] = useState(item.customs_reference ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = decision === 'duty_due' ? Number(duty) > 0 : decision === 'seized' ? !!note.trim() : true;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await recordCustomsDecision(item.order_id, decision, { duty: Number(duty), reference, note });
      toast.success(t(`international.decided.${decision}`));
      onClose(true);
    } catch (err) {
      toast.error(t('international.decisionFailed'), { description: getErrorMessage(err, '') || undefined });
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(false); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('international.recordDecision')}</DialogTitle>
          <DialogDescription>{item.tracking_number} · {orderNumber}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>{t('international.decision')}</Label>
            <FilterTabs value={decision} onValueChange={(v) => setDecision(v as CustomsDecision)}>
              <FilterList aria-label={t('international.decision')}>
                {(['released', 'duty_due', 'seized'] as const).map((d) => (
                  <FilterTrigger key={d} value={d}>{t(`international.decisions.${d}`)}</FilterTrigger>
                ))}
              </FilterList>
            </FilterTabs>
            <p className="text-xs text-muted-foreground">{t(`international.decisionHints.${decision}`)}</p>
          </div>
          {decision === 'duty_due' && (
            <div className="space-y-2">
              <Label htmlFor="customs-duty">{t('international.dutyAmount')} *</Label>
              <Input id="customs-duty" type="number" min={1} value={duty} onChange={(e) => setDuty(e.target.value)} required />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="customs-reference">{t('international.customsReference')}</Label>
            <Input id="customs-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="customs-note">{t('international.note')}{decision === 'seized' ? ' *' : ''}</Label>
            <Input id="customs-note" value={note} onChange={(e) => setNote(e.target.value)} required={decision === 'seized'} />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onClose(false)}>{t('common:buttons.cancel')}</Button>
            <Button type="submit" disabled={busy || !ready} variant={decision === 'seized' ? 'destructive' : 'default'}>
              {t('international.saveDecision')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const ReturnDialog = ({ item, orderNumber, onClose }: { item: InternationalItem; orderNumber: string; onClose: (changed: boolean) => void }) => {
  const { t } = useTranslation('postal');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await returnToSender(item.order_id, reason);
      toast.success(t('international.returned'));
      onClose(true);
    } catch (err) {
      toast.error(t('international.returnFailed'), { description: getErrorMessage(err, '') || undefined });
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(false); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('international.returnToSender')}</DialogTitle>
          <DialogDescription>{item.tracking_number} · {orderNumber}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="return-reason">{t('international.returnReason')} *</Label>
            <Input id="return-reason" value={reason} onChange={(e) => setReason(e.target.value)} required
              placeholder={t('international.returnPlaceholder')} />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onClose(false)}>{t('common:buttons.cancel')}</Button>
            <Button type="submit" disabled={busy || !reason.trim()}>{t('international.returnToSender')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
