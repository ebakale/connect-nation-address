// The "From abroad" tab: receive items from abroad, and work through what is
// held at customs (oldest first, overdue ones marked), or find any item by its
// international tracking number.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { Globe, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { useMyPostOffice } from '@/hooks/usePostOfficeStaff';
import { useInternationalItems, type InternationalEntry } from '@/hooks/useInternationalMail';
import { CUSTOMS_OVERDUE_DAYS, countryName, daysSince, isOverdueAtCustoms } from '@/lib/international';
import { formatFcfa } from '@/lib/counterReceipt';
import { statusTone } from '@/lib/statusTone';
import { ALL_OFFICES, OfficeFilter } from './OfficeFilter';
import { ReceiveFromAbroadDialog } from './ReceiveFromAbroadDialog';
import { CustomsActions } from './CustomsActions';

import { usePostalRole } from '@/hooks/usePostalRole';
export const InternationalMail = () => {
  const { t } = useTranslation('postal');
  // Taking mail in from abroad is counter work (supervisors oversee it)
  const { isCounterStaff } = usePostalRole();
  const { offices } = usePostOffices(true);
  const { officeId: myOfficeId } = useMyPostOffice();
  const [officeChoice, setOfficeChoice] = useState<string | null>(null);
  const officeValue = officeChoice ?? myOfficeId ?? ALL_OFFICES;
  const [search, setSearch] = useState('');
  const { items, loading, refresh } = useInternationalItems(officeValue === ALL_OFFICES ? null : officeValue, search);
  const [receiving, setReceiving] = useState(false);
  const overdue = items.filter((i) => isOverdueAtCustoms(i.received_at) && ['held', 'duty_due'].includes(i.customs_status)).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Globe className="h-5 w-5" />{t('international.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('international.intro')}</p>
        </div>
        {isCounterStaff && (
          <Button onClick={() => setReceiving(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t('international.receiveTitle')}
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{search ? t('international.searchResults') : t('international.heldTitle')}</CardTitle>
          <CardDescription>
            {search ? t('international.searchHint') : t('international.heldHint', { days: CUSTOMS_OVERDUE_DAYS })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {!search && (
              <OfficeFilter offices={offices} value={officeValue} onChange={setOfficeChoice} myOfficeId={myOfficeId} />
            )}
            <div className="relative sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9 font-mono uppercase placeholder:font-sans placeholder:normal-case" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder={t('international.findPlaceholder')} aria-label={t('international.find')} />
            </div>
          </div>
          {!search && overdue > 0 && (
            <p className="text-sm text-warning font-medium">{t('international.overdueCount', { count: overdue, days: CUSTOMS_OVERDUE_DAYS })}</p>
          )}
          {!loading && items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{search ? t('international.nothingFound') : t('international.noneHeld')}</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {items.map((item) => <ItemRow key={item.order_id} item={item} onChanged={refresh} />)}
            </ul>
          )}
        </CardContent>
      </Card>

      {receiving && <ReceiveFromAbroadDialog onClose={(done) => { setReceiving(false); if (done) refresh(); }} />}
    </div>
  );
};

const ItemRow = ({ item, onChanged }: { item: InternationalEntry; onChanged: () => void }) => {
  const { t, i18n } = useTranslation('postal');
  const days = daysSince(item.received_at);
  const atCustoms = ['held', 'duty_due'].includes(item.customs_status);
  const overdue = atCustoms && isOverdueAtCustoms(item.received_at);
  return (
    <li className="p-3 space-y-2 text-sm">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">
            <span className="font-mono">{item.tracking_number}</span>
            {' · '}{countryName(item.origin_country, i18n.language)}
            {' · '}<span className="font-mono text-xs text-muted-foreground">{item.order.order_number}</span>
          </p>
          <p className="text-muted-foreground">
            {t('international.forRecipient', { name: item.order.recipient_name })} · {item.contents}
            {item.declared_value != null && ` · ${t('international.valueShort', { value: item.declared_value.toLocaleString(i18n.language), currency: item.declared_currency })}`}
          </p>
          <p className="text-xs text-muted-foreground">
            {t('international.receivedOn', { date: format(new Date(item.received_at), 'dd/MM/yyyy') })}
            {atCustoms && ` · ${t('international.daysHeld', { count: days })}`}
            {item.customs_reference && ` · ${t('international.ref', { ref: item.customs_reference })}`}
          </p>
          {item.customs_note && <p className="text-xs text-muted-foreground">{item.customs_note}</p>}
        </div>
        <div className="flex flex-wrap gap-1 sm:justify-end shrink-0">
          {overdue && <Badge variant="destructive">{t('international.overdue')}</Badge>}
          <Badge variant={statusTone(item.customs_status === 'duty_due' ? 'pending' : item.order.status)}>
            {item.customs_status === 'duty_due'
              ? t('international.dutyDue', { price: formatFcfa(item.duty_amount, i18n.language) })
              : t(`international.customs.${item.customs_status}`)}
          </Badge>
        </div>
      </div>
      <CustomsActions item={item} orderNumber={item.order.order_number} orderStatus={item.order.status}
        recipientName={item.order.recipient_name} onChanged={onChanged} />
    </li>
  );
};
