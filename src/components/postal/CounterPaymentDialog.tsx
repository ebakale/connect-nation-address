// Taking a payment at the counter: cash, mobile money, or waived with a
// reason. The price shown comes from the tariff; the database works it out
// again when the payment is recorded. Then the receipt can be printed.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CheckCircle2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FilterList, FilterTabs, FilterTrigger } from '@/components/ui/filter-tabs';
import type { PaymentInput } from '@/hooks/useCounterPayments';
import { useReceiptPrinter } from '@/hooks/useReceiptPrinter';
import { formatFcfa } from '@/lib/counterReceipt';
import type { CounterPayment, PaymentMethod } from '@/types/postal';
import { getErrorMessage } from '@/lib/utils';

interface CounterPaymentDialogProps {
  title: string;
  /** What is paid for, as printed on the receipt */
  item: string;
  /** The tariff price; null when there is no rate */
  price: number | null;
  defaultPayer?: string;
  take: (input: PaymentInput) => Promise<CounterPayment>;
  onClose: (paid: boolean) => void;
  /** Customs duty can't be waived at the counter */
  allowWaive?: boolean;
}

const METHODS: PaymentMethod[] = ['cash', 'mobile_money', 'waived'];

export const CounterPaymentDialog = ({ title, item, price, defaultPayer, take, onClose, allowWaive = true }: CounterPaymentDialogProps) => {
  const { t, i18n } = useTranslation('postal');
  const printReceipt = useReceiptPrinter();
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [payer, setPayer] = useState(defaultPayer ?? '');
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState<CounterPayment | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payment = await take({ method, payerName: payer, reference, waiverReason: reason });
      setPaid(payment);
      toast.success(t('payments.taken', { number: payment.receipt_number }));
    } catch (err) {
      const why = getErrorMessage(err, '');
      // The database's words (take_postage), said with what to do about it
      const noOffice = why.includes('no post office to issue the receipt from');
      toast.error(t('payments.failed'), { description: noOffice ? t('payments.noOffice') : why || undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(!!paid); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{item}</DialogDescription>
        </DialogHeader>

        {paid ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-success/40 bg-success/5 p-3">
              <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium">{t('payments.receiptNumber', { number: paid.receipt_number })}</p>
                <p className="text-muted-foreground">
                  {t(`payments.methods.${paid.method}`)} · {formatFcfa(paid.amount, i18n.language)}
                </p>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => printReceipt(paid, item)}>
                <Printer className="h-4 w-4 mr-2" />
                {t('payments.printReceipt')}
              </Button>
              <Button onClick={() => onClose(true)}>{t('payments.done')}</Button>
            </DialogFooter>
          </div>
        ) : price == null ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{t('payments.noRate')}</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => onClose(false)}>{t('common:buttons.close')}</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="rounded-md bg-muted p-3 flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">{t('payments.toPay')}</span>
              <span className="text-2xl font-bold">{formatFcfa(method === 'waived' ? 0 : price, i18n.language)}</span>
            </div>
            <div className="space-y-2">
              <Label>{t('payments.method')}</Label>
              <FilterTabs value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                <FilterList aria-label={t('payments.method')}>
                  {METHODS.filter((m) => allowWaive || m !== 'waived').map((m) => <FilterTrigger key={m} value={m}>{t(`payments.methods.${m}`)}</FilterTrigger>)}
                </FilterList>
              </FilterTabs>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment-payer">{t('payments.payer')}</Label>
              <Input id="payment-payer" value={payer} onChange={(e) => setPayer(e.target.value)} />
            </div>
            {method === 'mobile_money' && (
              <div className="space-y-2">
                <Label htmlFor="payment-reference">{t('payments.reference')}</Label>
                <Input id="payment-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
            )}
            {method === 'waived' && (
              <div className="space-y-2">
                <Label htmlFor="payment-reason">{t('payments.waiverReason')} *</Label>
                <Input id="payment-reason" value={reason} onChange={(e) => setReason(e.target.value)} required
                  placeholder={t('payments.waiverPlaceholder')} />
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => onClose(false)}>{t('common:buttons.cancel')}</Button>
              <Button type="submit" disabled={busy || (method === 'waived' && !reason.trim())}>
                {method === 'waived' ? t('payments.recordWaived') : t('payments.take')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
