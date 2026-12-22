// One box at the counter: give it to a holder, change the holder's details,
// renew, suspend, close or free it, and keep its list of collectors.
// When supervisors have set a yearly rent, renewing means taking the rent at
// the counter, with a receipt; otherwise the paid-until date is set by hand.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { BoxHolderInput } from '@/hooks/usePoBoxes';
import { isRentExpired, poBoxLineParams, poBoxTone } from '@/lib/poBox';
import type { PoBox, PoBoxStatus } from '@/types/postal';
import { PoBoxCollectorsEditor } from './PoBoxCollectorsEditor';
import { PoBoxSmsSwitch } from './PoBoxSmsSwitch';
import { CounterPaymentDialog } from './CounterPaymentDialog';
import { takeBoxRent, useCounterTariff } from '@/hooks/useCounterPayments';
import { formatFcfa } from '@/lib/counterReceipt';
import { getErrorMessage } from '@/lib/utils';


/** A date a year after the later of today and the current paid-until date */
const oneYearOn = (paidUntil: string | null) => {
  const today = new Date();
  const from = paidUntil && new Date(paidUntil) > today ? new Date(paidUntil) : today;
  from.setFullYear(from.getFullYear() + 1);
  return from.toISOString().slice(0, 10);
};

interface PoBoxDialogProps {
  box: PoBox;
  onClose: () => void;
  assignHolder: (boxId: string, input: BoxHolderInput) => Promise<void>;
  setStatus: (boxId: string, status: Exclude<PoBoxStatus, 'available'>) => Promise<void>;
  renew: (boxId: string, paidUntil: string) => Promise<void>;
  release: (boxId: string) => Promise<void>;
  /** Reload the boxes after rent was taken */
  refresh: () => void;
}

export const PoBoxDialog = ({ box, onClose, assignHolder, setStatus, renew, release, refresh }: PoBoxDialogProps) => {
  const { t, i18n } = useTranslation('postal');
  const inUse = box.status === 'active' || box.status === 'suspended';
  const { boxRent, loading: tariffLoading } = useCounterTariff();
  // With a rent set, the paid-until date only moves forward by taking the rent
  const rentSet = boxRent != null;
  const [takingRent, setTakingRent] = useState(false);
  const [form, setForm] = useState<BoxHolderInput>({
    holder_name: box.holder_name ?? '',
    holder_organization: box.holder_organization ?? '',
    holder_phone: box.holder_phone ?? '',
    holder_email: box.holder_email ?? '',
    paid_until: box.paid_until ?? (box.status === 'available' ? oneYearOn(null) : ''),
    notes: box.notes ?? '',
  });
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>, done: string, close = false) => {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      if (close) onClose();
    } catch (e) {
      toast.error(t('poBox.manage.failed'), { description: getErrorMessage(e, '') || undefined });
    } finally {
      setBusy(false);
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.holder_name.trim()) return;
    // A new holder pays the first year's rent next, when a rent is set
    const giving = !inUse;
    run(() => assignHolder(box.id, { ...form, holder_name: form.holder_name.trim(), paid_until: rentSet ? box.paid_until ?? '' : form.paid_until }),
      giving && rentSet ? t('payments.givenTakeRent') : inUse ? t('poBox.manage.saved') : t('poBox.manage.given'), giving && !rentSet);
  };

  const set = (key: keyof BoxHolderInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [key]: e.target.value });

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {t('poBox.line', poBoxLineParams(box))}
            <Badge variant={poBoxTone(box)}>{t(`poBox.status.${box.status}`)}</Badge>
            {inUse && isRentExpired(box) && <Badge variant="warning">{t('poBox.rentExpired')}</Badge>}
          </DialogTitle>
          <DialogDescription>
            {box.status === 'available' ? t('poBox.manage.giveHint') : t('poBox.manage.editHint')}
          </DialogDescription>
        </DialogHeader>

        {box.status === 'closed' ? (
          <div className="space-y-3 text-sm">
            <p>{t('poBox.manage.closedHint', { name: box.holder_name ?? '—' })}</p>
            <Button onClick={() => run(() => release(box.id), t('poBox.manage.freed'), true)} disabled={busy}>
              {t('poBox.manage.free')}
            </Button>
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="po-box-holder-name">{t('poBox.holder.name')} *</Label>
                <Input id="po-box-holder-name" value={form.holder_name} onChange={set('holder_name')} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-box-holder-org">{t('poBox.holder.organization')}</Label>
                <Input id="po-box-holder-org" value={form.holder_organization} onChange={set('holder_organization')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-box-holder-phone">{t('poBox.holder.phone')}</Label>
                <Input id="po-box-holder-phone" value={form.holder_phone} onChange={set('holder_phone')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-box-holder-email">{t('poBox.holder.email')}</Label>
                <Input id="po-box-holder-email" type="email" value={form.holder_email} onChange={set('holder_email')} />
                <p className="text-xs text-muted-foreground">
                  {box.holder_user_id ? t('poBox.holder.linked') : t('poBox.holder.emailHint')}
                </p>
              </div>
              {!tariffLoading && (rentSet ? (
                <div className="space-y-2">
                  <Label>{t('poBox.paidUntil')}</Label>
                  <p className="text-sm py-2">{box.paid_until ?? t('payments.notPaidYet')}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="po-box-paid-until">{t('poBox.paidUntil')}</Label>
                  <Input id="po-box-paid-until" type="date" value={form.paid_until} onChange={set('paid_until')} />
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-box-notes">{t('poBox.holder.notes')}</Label>
              <Textarea id="po-box-notes" value={form.notes} onChange={set('notes')} rows={2} />
            </div>
            <Button type="submit" disabled={busy || !form.holder_name.trim()}>
              {inUse ? t('poBox.manage.save') : t('poBox.manage.give')}
            </Button>
          </form>
        )}

        {inUse && (
          <>
            <Separator />
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">{t('poBox.manage.actions')}</h3>
              <div className="flex flex-wrap gap-2">
                {rentSet ? (
                  <Button size="sm" disabled={busy} onClick={() => setTakingRent(true)}>
                    {t('payments.takeRent', { price: formatFcfa(boxRent, i18n.language) })}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled={busy}
                    onClick={() => run(() => renew(box.id, oneYearOn(box.paid_until)), t('poBox.manage.renewed'))}>
                    {t('poBox.manage.renewYear')}
                  </Button>
                )}
                {box.status === 'active' ? (
                  <Button size="sm" variant="outline" disabled={busy}
                    onClick={() => run(() => setStatus(box.id, 'suspended'), t('poBox.manage.suspended'))}>
                    {t('poBox.manage.suspend')}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled={busy}
                    onClick={() => run(() => setStatus(box.id, 'active'), t('poBox.manage.reactivated'))}>
                    {t('poBox.manage.reactivate')}
                  </Button>
                )}
                <Button size="sm" variant="outline" disabled={busy}
                  onClick={() => run(() => setStatus(box.id, 'closed'), t('poBox.manage.closed'), true)}>
                  {t('poBox.manage.close')}
                </Button>
                <Button size="sm" variant="destructive" disabled={busy}
                  onClick={() => run(() => release(box.id), t('poBox.manage.freed'), true)}>
                  {t('poBox.manage.free')}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{t('poBox.manage.actionsHint')}</p>
            </div>
            <Separator />
            <PoBoxSmsSwitch key={box.id} box={box} onChanged={refresh} />
            <Separator />
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">{t('poBox.collectors.title')}</h3>
              <PoBoxCollectorsEditor boxId={box.id} canEdit />
            </div>
          </>
        )}
      </DialogContent>
      {takingRent && (
        <CounterPaymentDialog
          title={t('payments.takeRentTitle')}
          item={t('payments.rentFor', { box: t('poBox.line', poBoxLineParams(box)) })}
          price={boxRent}
          defaultPayer={box.holder_name ?? ''}
          take={(input) => takeBoxRent(box.id, input)}
          onClose={(paid) => { setTakingRent(false); if (paid) refresh(); }}
        />
      )}
    </Dialog>
  );
};
