// An order that came from abroad, in its details: tracking number, country,
// customs declaration, the customs state and what staff can do about it.
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { countryName } from '@/lib/international';
import { formatFcfa } from '@/lib/counterReceipt';
import type { InternationalItem } from '@/types/postal';
import { CustomsActions } from './CustomsActions';

interface OrderInternationalProps {
  item: InternationalItem;
  order: { order_number: string; status: string; recipient_name: string };
  onChanged: () => void;
}

export const OrderInternational = ({ item, order, onChanged }: OrderInternationalProps) => {
  const { t, i18n } = useTranslation('postal');
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <Globe className="h-4 w-4" />
        {t('international.fromAbroad')}
      </h3>
      <div className="bg-muted/50 rounded-lg p-3 space-y-1.5 text-sm">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-mono">{item.tracking_number}</span>
          <Badge variant={item.customs_status === 'duty_due' || item.customs_status === 'held' ? 'warning' : item.customs_status === 'seized' || item.customs_status === 'returned' ? 'destructive' : 'muted'}>
            {item.customs_status === 'duty_due'
              ? t('international.dutyDue', { price: formatFcfa(item.duty_amount, i18n.language) })
              : t(`international.customs.${item.customs_status}`)}
          </Badge>
        </div>
        <p><span className="text-muted-foreground">{t('international.originCountry')}:</span> {countryName(item.origin_country, i18n.language)}</p>
        <p><span className="text-muted-foreground">{t('international.contents')}:</span> {item.contents}</p>
        {item.declared_value != null && (
          <p><span className="text-muted-foreground">{t('international.declaredValue')}:</span> {Number(item.declared_value).toLocaleString(i18n.language)} {item.declared_currency}</p>
        )}
        {item.customs_reference && <p><span className="text-muted-foreground">{t('international.customsReference')}:</span> {item.customs_reference}</p>}
        {item.customs_note && <p><span className="text-muted-foreground">{t('international.note')}:</span> {item.customs_note}</p>}
      </div>
      <CustomsActions item={item} orderNumber={order.order_number} orderStatus={order.status}
        recipientName={order.recipient_name} onChanged={onChanged} />
    </div>
  );
};
