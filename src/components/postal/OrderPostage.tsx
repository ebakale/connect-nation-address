// An order's postage: the tariff price, who pays it (the sender at the counter,
// or the recipient on delivery or collection), and whether it was paid (with
// the receipt) or still has to be taken. Counter staff take either; the
// delivery agent takes it from the recipient at the door, without waiving it.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banknote, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { postagePrice, takePostage, useOrderPostage } from '@/hooks/useCounterPayments';
import { useReceiptPrinter } from '@/hooks/useReceiptPrinter';
import { formatFcfa } from '@/lib/counterReceipt';
import type { PackageType } from '@/types/postal';
import { CounterPaymentDialog } from './CounterPaymentDialog';

interface OrderPostageProps {
  order: {
    id: string; order_number: string; package_type: string; weight_grams?: number | null;
    sender_name: string; recipient_name: string; postage_paid_by?: string | null;
  };
  /** The delivery agent's view: no waiving */
  agent?: boolean;
  /** Told whether the postage is paid, whenever that is known or changes */
  onPaidChange?: (paid: boolean) => void;
  /** Called once a payment has just been taken here, e.g. to reload a list */
  onTaken?: () => void;
}

export const OrderPostage = ({ order, agent = false, onPaidChange, onTaken }: OrderPostageProps) => {
  const { t, i18n } = useTranslation('postal');
  const { payment, loaded, refresh } = useOrderPostage(order.id);
  const printReceipt = useReceiptPrinter();
  const [price, setPrice] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  const item = t('payments.postageFor', { order: order.order_number });
  const byRecipient = order.postage_paid_by === 'recipient';

  useEffect(() => { if (loaded) onPaidChange?.(!!payment); }, [loaded, payment, onPaidChange]);

  useEffect(() => {
    let live = true;
    postagePrice(order.package_type as PackageType, order.weight_grams).then((p) => { if (live) setPrice(p); });
    return () => { live = false; };
  }, [order.package_type, order.weight_grams]);

  if (!loaded) return null;

  return (
    <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-sm">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="flex items-center gap-2">
          <Banknote className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">{t('payments.postage')}:</span>
          <span className="font-medium">{formatFcfa(payment ? payment.amount : price, i18n.language)}</span>
          <span className="text-xs text-muted-foreground">· {byRecipient ? t('payments.paidByRecipient') : t('payments.paidBySender')}</span>
        </span>
        {payment ? (
          <Badge variant={payment.method === 'waived' ? 'muted' : 'success'}>
            {payment.method === 'waived' ? t('payments.waived') : t('payments.paid')}
          </Badge>
        ) : (
          <Badge variant="warning">{t('payments.unpaid')}</Badge>
        )}
      </div>
      {payment ? (
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs">{payment.receipt_number} · {t(`payments.methods.${payment.method}`)}</span>
          <Button size="sm" variant="ghost" onClick={() => printReceipt(payment, item)}>
            <Printer className="h-4 w-4 mr-1" />
            {t('payments.printReceipt')}
          </Button>
        </div>
      ) : (
        <Button size="sm" className="w-full" onClick={() => setPaying(true)} data-testid="take-postage">
          {byRecipient ? t('payments.takePostageFromRecipient') : t('payments.takePostage')}
        </Button>
      )}
      {paying && (
        <CounterPaymentDialog
          title={byRecipient ? t('payments.takePostageFromRecipient') : t('payments.takePostage')}
          item={item}
          price={price}
          defaultPayer={byRecipient ? order.recipient_name : order.sender_name}
          allowWaive={!agent}
          take={(input) => takePostage(order.id, input)}
          onClose={(paid) => { setPaying(false); if (paid) { refresh(); onTaken?.(); } }}
        />
      )}
    </div>
  );
};
