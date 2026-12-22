// What the counter does with mail for a PO box: put it in the box, keep it at
// the counter (too big, cash to collect, rent run out), and hand it over.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Archive, HandHelping, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePoBoxCollectors } from '@/hooks/usePoBoxes';
import { getErrorMessage } from '@/lib/utils';

interface PoBoxCounterActionsProps {
  order: { id: string; order_number: string; status: string; recipient_po_box_id?: string | null; postage_paid_by?: string | null };
  /** Whether the postage is paid; an item the recipient pays waits until it is */
  postagePaid?: boolean;
  holderName?: string | null;
  receive: (orderId: string, keepAtCounter: boolean) => Promise<string>;
  handOver: (orderId: string, collectedBy: string, idLastDigits?: string) => Promise<void>;
}

export const PoBoxCounterActions = ({ order, holderName, receive, handOver, postagePaid = true }: PoBoxCounterActionsProps) => {
  const { t } = useTranslation('postal');
  const [busy, setBusy] = useState(false);
  const [handOverOpen, setHandOverOpen] = useState(false);

  const sort = async (keepAtCounter: boolean) => {
    setBusy(true);
    try {
      const status = await receive(order.id, keepAtCounter);
      if (status === 'in_po_box') toast.success(t('poBox.counter.placed'));
      else if (keepAtCounter) toast.success(t('poBox.counter.kept'));
      // The server kept it at the counter although the clerk asked for the box
      else toast.warning(t('poBox.counter.keptInstead'));
    } catch (e) {
      toast.error(t('poBox.counter.failed'), { description: getErrorMessage(e, '') || undefined });
    } finally {
      setBusy(false);
    }
  };

  if (order.status === 'pending_intake' || order.status === 'ready_for_assignment') {
    return (
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => sort(false)} disabled={busy}>
          <Inbox className="h-4 w-4 mr-1" />
          {t('poBox.counter.placeInBox')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => sort(true)} disabled={busy}>
          <Archive className="h-4 w-4 mr-1" />
          {t('poBox.counter.keepAtCounter')}
        </Button>
      </div>
    );
  }

  if (order.status === 'awaiting_collection') {
    return (
      <>
        <Button
          size="sm"
          onClick={() => {
            if (order.postage_paid_by === 'recipient' && !postagePaid) { toast.error(t('payments.takePostageFirst')); return; }
            setHandOverOpen(true);
          }}
        >
          <HandHelping className="h-4 w-4 mr-1" />
          {t('poBox.counter.handOver')}
        </Button>
        {handOverOpen && (
          <HandOverDialog
            orderNumber={order.order_number}
            boxId={order.recipient_po_box_id ?? null}
            holderName={holderName}
            onClose={() => setHandOverOpen(false)}
            onConfirm={async (name, digits) => {
              await handOver(order.id, name, digits);
              toast.success(t('poBox.counter.handedOver'));
              setHandOverOpen(false);
            }}
          />
        )}
      </>
    );
  }

  return null;
};

interface HandOverDialogProps {
  orderNumber: string;
  boxId: string | null;
  holderName?: string | null;
  onClose: () => void;
  onConfirm: (collectedBy: string, idLastDigits?: string) => Promise<void>;
}

const HandOverDialog = ({ orderNumber, boxId, holderName, onClose, onConfirm }: HandOverDialogProps) => {
  const { t } = useTranslation('postal');
  const { collectors } = usePoBoxCollectors(boxId);
  const [name, setName] = useState('');
  const [digits, setDigits] = useState('');
  const [saving, setSaving] = useState(false);
  // The people the holder has said may collect: a reminder for the clerk's ID check
  const authorised = [holderName, ...collectors.map((c) => c.full_name)].filter((n): n is string => !!n);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onConfirm(name.trim(), digits.trim() || undefined);
    } catch (err) {
      toast.error(t('poBox.counter.failed'), { description: getErrorMessage(err, '') || undefined });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('poBox.counter.handOverTitle', { order: orderNumber })}</DialogTitle>
          <DialogDescription>{t('poBox.counter.handOverHint')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {authorised.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{t('poBox.counter.authorised')}</p>
              <div className="flex flex-wrap gap-2">
                {authorised.map((person) => (
                  <Button key={person} type="button" size="sm" variant={name === person ? 'default' : 'outline'} onClick={() => setName(person)}>
                    {person}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="po-box-collected-by">{t('poBox.counter.collectedBy')} *</Label>
            <Input id="po-box-collected-by" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="po-box-id-digits">{t('poBox.counter.idLastDigits')}</Label>
            <Input
              id="po-box-id-digits"
              value={digits}
              onChange={(e) => setDigits(e.target.value.replace(/\s/g, '').slice(0, 4))}
              inputMode="numeric"
              maxLength={4}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('common:buttons.cancel')}</Button>
            <Button type="submit" disabled={saving || !name.trim()}>{t('poBox.counter.confirmHandOver')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
