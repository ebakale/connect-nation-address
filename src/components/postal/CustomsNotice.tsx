// What a recipient needs to know about their item from abroad: where it
// comes from, and whether it waits at customs or for duty to be paid.
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { countryName } from '@/lib/international';
import { formatFcfa } from '@/lib/counterReceipt';
import type { CustomsStatus } from '@/types/postal';

export interface CustomsNoticeItem {
  tracking_number: string;
  origin_country: string;
  customs_status: CustomsStatus;
  /** Only when it is the recipient asking */
  duty_amount?: number | null;
  office?: { name: string; city?: string | null } | null;
}

export const CustomsNotice = ({ item }: { item: CustomsNoticeItem }) => {
  const { t, i18n } = useTranslation('postal');
  const office = item.office ? item.office.name : t('international.theOffice');
  const urgent = item.customs_status === 'held' || item.customs_status === 'duty_due';
  return (
    <div className={`rounded-lg border p-3 text-sm space-y-1 ${urgent ? 'border-warning/50 bg-warning/5' : ''}`}>
      <p className="font-medium flex items-center gap-2">
        <Globe className="h-4 w-4 shrink-0" />
        {t('international.fromCountry', { country: countryName(item.origin_country, i18n.language) })}
        <span className="font-mono text-xs text-muted-foreground">{item.tracking_number}</span>
      </p>
      {item.customs_status === 'held' && <p>{t('international.notice.held', { office })}</p>}
      {item.customs_status === 'duty_due' && (
        <p>{item.duty_amount != null
          ? t('international.notice.dutyDue', { price: formatFcfa(item.duty_amount, i18n.language), office })
          : t('international.notice.dutyDueLocked')}</p>
      )}
      {item.customs_status === 'released' && <p className="text-muted-foreground">{t('international.notice.released')}</p>}
      {item.customs_status === 'seized' && <p>{t('international.notice.seized')}</p>}
      {item.customs_status === 'returned' && <p>{t('international.notice.returned')}</p>}
    </div>
  );
};
