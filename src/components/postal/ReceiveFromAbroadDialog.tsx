// Receiving an item from abroad at the exchange office: its international
// tracking number, where it comes from, who it is for, and what its customs
// declaration says. It is then held at customs or goes straight to delivery.
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FilterList, FilterTabs, FilterTrigger } from '@/components/ui/filter-tabs';
import { receiveFromAbroad } from '@/hooks/useInternationalMail';
import { COUNTRY_CODES, countryFromS10, countryName, isValidS10, normalizeS10 } from '@/lib/international';
import type { DeliveryOrder, PackageType, PoBox } from '@/types/postal';
import { getErrorMessage } from '@/lib/utils';
import { RecipientSearchPicker, SelectedRecipientAddress } from './RecipientSearchPicker';
import { PoBoxPicker } from './PoBoxPicker';
import { OrderUnitFields } from './OrderUnitFields';
import { supabase } from '@/integrations/supabase/client';

const PACKAGE_TYPES: PackageType[] = ['letter', 'document', 'registered_mail', 'express', 'small_parcel', 'medium_parcel', 'large_parcel'];
const CURRENCIES = ['XAF', 'EUR', 'USD', 'GBP', 'CNY', 'NGN'];

interface ReceiveFromAbroadDialogProps {
  onClose: (received: boolean) => void;
}

export const ReceiveFromAbroadDialog = ({ onClose }: ReceiveFromAbroadDialogProps) => {
  const { t, i18n } = useTranslation('postal');
  const [tracking, setTracking] = useState('');
  const [country, setCountry] = useState('');
  const [sender, setSender] = useState('');
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [destination, setDestination] = useState<'address' | 'po_box'>('address');
  const [address, setAddress] = useState<SelectedRecipientAddress | null>(null);
  const [poBox, setPoBox] = useState<PoBox | null>(null);
  const [packageType, setPackageType] = useState<PackageType>('small_parcel');
  const [weight, setWeight] = useState('');
  const [contents, setContents] = useState('');
  const [value, setValue] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [hold, setHold] = useState(true);
  const [busy, setBusy] = useState(false);
  const [received, setReceived] = useState<DeliveryOrder | null>(null);

  const countries = useMemo(
    () => COUNTRY_CODES.map((code) => ({ code, name: countryName(code, i18n.language) }))
      .sort((a, b) => a.name.localeCompare(b.name, i18n.language)),
    [i18n.language],
  );

  const code = normalizeS10(tracking);
  const trackingValid = isValidS10(code);
  const trackingError = code.length >= 13 && !trackingValid;
  const ready = trackingValid && country && recipient.trim() && contents.trim()
    && (destination === 'po_box' ? !!poBox : !!address);

  const onTracking = (text: string) => {
    setTracking(text);
    // The last two letters usually name the country of origin
    const guess = isValidS10(text) ? countryFromS10(text) : null;
    if (guess && !country) setCountry(guess);
  };

  const [unit, setUnit] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    try {
      const order = await receiveFromAbroad({
        trackingNumber: code,
        originCountry: country,
        senderName: sender,
        recipientName: recipient,
        recipientPhone: phone,
        recipientAddressUac: destination === 'address' ? address!.uac : null,
        recipientPoBoxId: destination === 'po_box' ? poBox!.id : null,
        packageType,
        weightGrams: weight ? Math.max(1, Math.round(Number(weight))) : null,
        contents,
        declaredValue: value ? Number(value) : null,
        declaredCurrency: currency,
        holdForCustoms: hold,
      });
      if (destination === 'address' && unit) {
        const { error } = await supabase.rpc('set_order_unit', { p_order_id: order.id, p_unit: unit });
        if (error) toast.error(t('address:units.orderNotSaved'));
      }
      setReceived(order);
      toast.success(t('international.received', { order: order.order_number }));
    } catch (err) {
      toast.error(t('international.receiveFailed'), { description: getErrorMessage(err, '') || undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(!!received); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('international.receiveTitle')}</DialogTitle>
          <DialogDescription>{t('international.receiveHint')}</DialogDescription>
        </DialogHeader>

        {received ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-success/40 bg-success/5 p-3 text-sm">
              <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{t('international.receivedAs', { order: received.order_number })}</p>
                <p className="text-muted-foreground">
                  {received.status === 'held_at_customs' ? t('international.nowHeld') : t('international.nowInFlow')}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => onClose(true)}>{t('payments.done')}</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="intl-tracking">{t('international.trackingNumber')} *</Label>
                <Input id="intl-tracking" value={tracking} onChange={(e) => onTracking(e.target.value)}
                  placeholder="RR123456785FR" className="font-mono uppercase" autoComplete="off"
                  aria-invalid={trackingError} aria-describedby="intl-tracking-hint" />
                <p id="intl-tracking-hint" className={`text-xs ${trackingError ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {trackingError ? t('international.trackingInvalid') : t('international.trackingHint')}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-country">{t('international.originCountry')} *</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger id="intl-country"><SelectValue placeholder={t('international.chooseCountry')} /></SelectTrigger>
                  <SelectContent>
                    {countries.map((c) => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="intl-sender">{t('international.sender')}</Label>
                <Input id="intl-sender" value={sender} onChange={(e) => setSender(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-recipient">{t('recipient.name')} *</Label>
                <Input id="intl-recipient" value={recipient} onChange={(e) => setRecipient(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-phone">{t('recipient.phone')}</Label>
                <Input id="intl-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>{t('poBox.deliverTo')}</Label>
                <FilterTabs value={destination} onValueChange={(v) => setDestination(v as 'address' | 'po_box')}>
                  <FilterList aria-label={t('poBox.deliverTo')}>
                    <FilterTrigger value="address">{t('poBox.toAddress')}</FilterTrigger>
                    <FilterTrigger value="po_box">{t('poBox.toPoBox')}</FilterTrigger>
                  </FilterList>
                </FilterTabs>
              </div>
              <div className="sm:col-span-2">
                {destination === 'po_box' ? (
                  <PoBoxPicker onChange={(box) => {
                    setPoBox(box);
                    if (box?.holder_name && !recipient) setRecipient(box.holder_name);
                  }} />
                ) : (
                  <div className="space-y-2">
                  <RecipientSearchPicker
                    onAddressSelect={(a, name) => { setAddress(a); setUnit(a.unit ?? null); if (name && !recipient) setRecipient(name); }}
                    onClear={() => { setAddress(null); setUnit(null); }}
                  />
                  {address && <OrderUnitFields uac={address.uac} initial={address.unit} onChange={setUnit} />}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-type">{t('package.type')}</Label>
                <Select value={packageType} onValueChange={(v) => setPackageType(v as PackageType)}>
                  <SelectTrigger id="intl-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PACKAGE_TYPES.map((p) => <SelectItem key={p} value={p}>{t(`package.types.${p}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-weight">{t('package.weight')}</Label>
                <Input id="intl-weight" type="number" min={1} value={weight} onChange={(e) => setWeight(e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="intl-contents">{t('international.contents')} *</Label>
                <Input id="intl-contents" value={contents} onChange={(e) => setContents(e.target.value)}
                  placeholder={t('international.contentsPlaceholder')} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-value">{t('international.declaredValue')}</Label>
                <Input id="intl-value" type="number" min={0} step="0.01" value={value} onChange={(e) => setValue(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="intl-currency">{t('international.currency')}</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger id="intl-currency"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-start justify-between gap-4 rounded-md border p-3">
              <div>
                <Label htmlFor="intl-hold" className="font-medium">{t('international.holdForCustoms')}</Label>
                <p className="text-xs text-muted-foreground">{t('international.holdHint')}</p>
              </div>
              <Switch id="intl-hold" checked={hold} onCheckedChange={setHold} />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => onClose(false)}>{t('common:buttons.cancel')}</Button>
              <Button type="submit" disabled={busy || !ready}>{t('international.receive')}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
