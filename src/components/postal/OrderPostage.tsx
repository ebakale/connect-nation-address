// An order's postage, for counter staff: the tariff price, and whether it was
// paid (with the receipt) or still has to be taken.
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
  order: { id: string; order_number: string; package_type: string; weight_grams?: number | null; sender_name: string };
}

export const OrderPostage = ({ order }: OrderPostageProps) => {
  const { t, i18n } = useTranslation('postal');
  const { payment, loaded, refresh } = useOrderPostage(order.id);
  const printReceipt = useReceiptPrinter();
  const [price, setPrice] = useState<number | null>(null);
  const [paying, setPaying] = useState(false);
  const item = t('payments.postageFor', { order: order.order_number });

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
        <Button size="sm" className="w-full" onClick={() => setPaying(true)}>
          {t('payments.takePostage')}
        </Button>
      )}
      {paying && (
        <CounterPaymentDialog
          title={t('payments.takePostage')}
          item={item}
          price={price}
          defaultPayer={order.sender_name}
          take={(input) => takePostage(order.id, input)}
          onClose={(paid) => { setPaying(false); if (paid) refresh(); }}
        />
      )}
    </div>
  );
};
