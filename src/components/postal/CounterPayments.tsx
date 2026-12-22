// The Payments tab: an office's takings for a day (every receipt, with totals
// by method), and the price list. Supervisors set the prices and can void a
// receipt taken by mistake.
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Printer, Trash2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePostalRole } from '@/hooks/usePostalRole';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { useMyPostOffice } from '@/hooks/usePostOfficeStaff';
import { TakingsPayment, useCounterTariff, useTakings, voidPayment } from '@/hooks/useCounterPayments';
import { useReceiptPrinter } from '@/hooks/useReceiptPrinter';
import { formatFcfa } from '@/lib/counterReceipt';
import type { PackageType, PaymentMethod } from '@/types/postal';
import { getErrorMessage } from '@/lib/utils';

const PACKAGE_TYPES: PackageType[] = [
  'letter', 'document', 'registered_mail', 'express', 'small_parcel', 'medium_parcel', 'large_parcel', 'government_document',
];

const localDay = (d = new Date()) => format(d, 'yyyy-MM-dd');

export const CounterPayments = () => {
  const { isPostalSupervisor, isAdmin } = usePostalRole();
  const canManage = isPostalSupervisor || isAdmin;
  return (
    <div className="space-y-6">
      <Takings canVoid={canManage} />
      <Tariff canEdit={canManage} />
    </div>
  );
};

const Takings = ({ canVoid }: { canVoid: boolean }) => {
  const { t, i18n } = useTranslation('postal');
  const { offices } = usePostOffices(true);
  const { officeId: myOfficeId, loading: myLoading } = useMyPostOffice();
  const [officeId, setOfficeId] = useState<string | null>(null);
  const [day, setDay] = useState(localDay());
  const { payments, loading, refresh } = useTakings(officeId, day);
  const printReceipt = useReceiptPrinter();
  const [voiding, setVoiding] = useState<TakingsPayment | null>(null);

  // The person's own office first
  useEffect(() => {
    if (officeId || myLoading || offices.length === 0) return;
    setOfficeId(offices.some((o) => o.id === myOfficeId) ? myOfficeId : offices[0].id);
  }, [offices, officeId, myOfficeId, myLoading]);

  const money = (n: number) => formatFcfa(n, i18n.language);
  const itemOf = (p: TakingsPayment) => p.kind === 'postage'
    ? t('payments.postageFor', { order: p.order?.order_number ?? '—' })
    : p.kind === 'customs_duty'
      ? t('international.dutyForOrder', { order: p.order?.order_number ?? '—' })
      : t('payments.rentFor', { box: p.po_box ? t('payments.boxNumber', { number: p.po_box.box_number }) : '—' });

  const totals = useMemo(() => {
    const counted = payments.filter((p) => !p.voided_at);
    const sum = (m: PaymentMethod) => counted.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0);
    return {
      cash: sum('cash'),
      mobile: sum('mobile_money'),
      waived: counted.filter((p) => p.method === 'waived').length,
      total: counted.reduce((a, p) => a + p.amount, 0),
    };
  }, [payments]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('payments.takingsTitle')}</CardTitle>
        <CardDescription>{t('payments.takingsHint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={officeId ?? ''} onValueChange={setOfficeId} disabled={offices.length === 0}>
            <SelectTrigger className="sm:w-72" aria-label={t('offices.filter')}>
              <SelectValue placeholder={t('poBox.chooseOffice')} />
            </SelectTrigger>
            <SelectContent>
              {offices.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" className="sm:w-48" aria-label={t('payments.day')} value={day} max={localDay()}
            onChange={(e) => e.target.value && setDay(e.target.value)} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            [t('payments.methods.cash'), money(totals.cash)],
            [t('payments.methods.mobile_money'), money(totals.mobile)],
            [t('payments.waivedCount'), String(totals.waived)],
            [t('payments.total'), money(totals.total)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-lg font-semibold">{value}</p>
            </div>
          ))}
        </div>

        {!loading && payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('payments.noneThatDay')}</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 text-sm">
                <div className={`min-w-0 ${p.voided_at ? 'opacity-60' : ''}`}>
                  <p className="font-medium">
                    <span className="font-mono">{p.receipt_number}</span>
                    {' · '}{format(new Date(p.received_at), 'HH:mm')}
                    {p.voided_at && <Badge variant="destructive" className="ml-2">{t('payments.void')}</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {itemOf(p)}{p.payer_name ? ` · ${p.payer_name}` : ''}
                  </p>
                  {p.waiver_reason && <p className="text-xs text-muted-foreground">{t('payments.waivedBecause', { reason: p.waiver_reason })}</p>}
                  {p.void_reason && <p className="text-xs text-destructive">{t('payments.voidedBecause', { reason: p.void_reason })}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground">{t(`payments.methods.${p.method}`)}</span>
                  <span className={`font-semibold ${p.voided_at ? 'line-through' : ''}`}>{money(p.amount)}</span>
                  <Button size="icon" variant="ghost" aria-label={t('payments.printReceipt')} onClick={() => printReceipt(p, itemOf(p))}>
                    <Printer className="h-4 w-4" />
                  </Button>
                  {canVoid && !p.voided_at && (
                    <Button size="icon" variant="ghost" aria-label={t('payments.voidReceipt', { number: p.receipt_number })} onClick={() => setVoiding(p)}>
                      <XCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {voiding && <VoidDialog payment={voiding} onClose={(done) => { setVoiding(null); if (done) refresh(); }} />}
    </Card>
  );
};

const VoidDialog = ({ payment, onClose }: { payment: TakingsPayment; onClose: (done: boolean) => void }) => {
  const { t } = useTranslation('postal');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await voidPayment(payment.id, reason);
      toast.success(t('payments.voided', { number: payment.receipt_number }));
      onClose(true);
    } catch (err) {
      toast.error(t('payments.voidFailed'), { description: getErrorMessage(err, '') || undefined });
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(false); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('payments.voidReceipt', { number: payment.receipt_number })}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">{t(payment.kind === 'po_box_rent' ? 'payments.voidRentHint' : 'payments.voidHint')}</p>
          <div className="space-y-2">
            <Label htmlFor="void-reason">{t('payments.voidReason')} *</Label>
            <Input id="void-reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onClose(false)}>{t('common:buttons.cancel')}</Button>
            <Button type="submit" variant="destructive" disabled={busy || !reason.trim()}>{t('payments.void')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const Tariff = ({ canEdit }: { canEdit: boolean }) => {
  const { t, i18n } = useTranslation('postal');
  const { rates, boxRent, saveRate, deleteRate, setBoxRent } = useCounterTariff();
  const [type, setType] = useState<PackageType>('letter');
  const [maxWeight, setMaxWeight] = useState('');
  const [price, setPrice] = useState('');
  const [rent, setRent] = useState('');
  const money = (n: number) => formatFcfa(n, i18n.language);

  useEffect(() => { if (boxRent != null) setRent(String(boxRent)); }, [boxRent]);

  const attempt = async (action: () => Promise<void>, done: string) => {
    try {
      await action();
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(t('payments.tariffFailed'), { description: getErrorMessage(err, '') || undefined });
      return false;
    }
  };

  const addBand = (e: React.FormEvent) => {
    e.preventDefault();
    const max = maxWeight ? Math.round(Number(maxWeight)) : null;
    // The same band again changes its price
    const existing = rates.find((r) => r.package_type === type && r.max_weight_grams === max);
    attempt(() => saveRate({ id: existing?.id, package_type: type, max_weight_grams: max, price: Math.round(Number(price)) }), t('payments.rateSaved'))
      .then((saved) => { if (saved) { setMaxWeight(''); setPrice(''); } });
  };

  // Bands per type, lightest first, each from just above the previous limit
  const byType = PACKAGE_TYPES.map((pt) => ({
    type: pt,
    bands: rates.filter((r) => r.package_type === pt)
      .sort((a, b) => (a.max_weight_grams ?? Infinity) - (b.max_weight_grams ?? Infinity)),
  }));

  const bandLabel = (max: number | null, prev: number | null) =>
    max == null ? (prev == null ? t('payments.anyWeight') : t('payments.over', { grams: prev }))
      : t('payments.upTo', { grams: max });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t('payments.tariffTitle')}</CardTitle>
        <CardDescription>{t('payments.tariffHint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {byType.map(({ type: pt, bands }) => (
            <div key={pt} className="rounded-md border p-3 text-sm space-y-1">
              <p className="font-medium">{t(`package.types.${pt}`)}</p>
              {bands.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t('payments.noRateForType')}</p>
              ) : bands.map((b, i) => (
                <div key={b.id} className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{bandLabel(b.max_weight_grams, i > 0 ? bands[i - 1].max_weight_grams : null)}</span>
                  <span className="flex items-center gap-1">
                    <span className="font-medium">{money(b.price)}</span>
                    {canEdit && (
                      <Button size="icon" variant="ghost" className="h-6 w-6" aria-label={t('payments.deleteRate')}
                        onClick={() => attempt(() => deleteRate(b.id), t('payments.rateDeleted'))}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-md border p-3 text-sm">
          <span>{t('payments.boxRentYear')}</span>
          <span className="font-medium">{boxRent == null ? t('payments.notSet') : money(boxRent)}</span>
        </div>

        {canEdit && (
          <div className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={addBand} className="space-y-3 rounded-md border p-3">
              <p className="text-sm font-medium">{t('payments.setRate')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Select value={type} onValueChange={(v) => setType(v as PackageType)}>
                  <SelectTrigger aria-label={t('package.type')}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PACKAGE_TYPES.map((pt) => <SelectItem key={pt} value={pt}>{t(`package.types.${pt}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="number" min={1} aria-label={t('payments.maxWeight')} placeholder={t('payments.maxWeight')}
                  value={maxWeight} onChange={(e) => setMaxWeight(e.target.value)} />
                <Input type="number" min={0} required aria-label={t('payments.priceFcfa')} placeholder={t('payments.priceFcfa')}
                  value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
              <p className="text-xs text-muted-foreground">{t('payments.setRateHint')}</p>
              <Button type="submit" size="sm" disabled={price === ''}>{t('payments.saveRate')}</Button>
            </form>
            <form className="space-y-3 rounded-md border p-3"
              onSubmit={(e) => { e.preventDefault(); attempt(() => setBoxRent(Math.round(Number(rent))), t('payments.rentSaved')); }}>
              <Label htmlFor="box-rent" className="text-sm font-medium">{t('payments.boxRentYear')}</Label>
              <Input id="box-rent" type="number" min={0} required value={rent} onChange={(e) => setRent(e.target.value)} />
              <p className="text-xs text-muted-foreground">{t('payments.boxRentHint')}</p>
              <Button type="submit" size="sm" disabled={rent === ''}>{t('payments.saveRent')}</Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
