import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useDeliveryOrders } from '@/hooks/useDeliveryOrders';
import { PackageType, CreateDeliveryOrderInput, TimeWindow, PoBox, PostagePayer } from '@/types/postal';
import { FilterTabs, FilterList, FilterTrigger } from '@/components/ui/filter-tabs';
import { RecipientSearchPicker, SelectedRecipientAddress } from './RecipientSearchPicker';
import { CODSection } from './CODSection';
import { PoBoxPicker } from './PoBoxPicker';
import { OrderUnitFields } from './OrderUnitFields';
import { CounterPaymentDialog } from './CounterPaymentDialog';
import { postagePrice, takePostage } from '@/hooks/useCounterPayments';
import { formatFcfa } from '@/lib/counterReceipt';
import type { DeliveryOrder } from '@/types/postal';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { officeForAddress, useMyPostOffice } from '@/hooks/usePostOfficeStaff';

// Choice values for the office pickers
const AUTO = 'auto';
const NONE = 'none';

interface DeliveryOrderFormProps {
  open: boolean;
  onClose: () => void;
}

export const DeliveryOrderForm = ({ open, onClose }: DeliveryOrderFormProps) => {
  const { t, i18n } = useTranslation('postal');
  const { createOrder } = useDeliveryOrders();
  // Postage: shown while filling in, taken once the order exists
  const [postage, setPostage] = useState<number | null>(null);
  const [created, setCreated] = useState<DeliveryOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [validatedAddress, setValidatedAddress] = useState<SelectedRecipientAddress | null>(null);
  // Mail goes to a street address, or to a PO box at a post office
  const [destination, setDestination] = useState<'address' | 'po_box'>('address');
  const [poBox, setPoBox] = useState<PoBox | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  // Offices: accepted at the clerk's own office; delivered by the office the
  // database works out from the address (or the box), unless the clerk picks one
  const { offices } = usePostOffices();
  const { officeId: myOfficeId } = useMyPostOffice();
  const [originChoice, setOriginChoice] = useState<string | null>(null);
  const [deliveryChoice, setDeliveryChoice] = useState<string>(AUTO);
  const [suggestedOfficeId, setSuggestedOfficeId] = useState<string | null>(null);
  const origin = originChoice ?? myOfficeId ?? NONE;
  const officeName = (id: string | null | undefined) => offices.find((o) => o.id === id)?.name;

  useEffect(() => {
    let cancelled = false;
    setSuggestedOfficeId(null);
    if (validatedAddress?.uac) officeForAddress(validatedAddress.uac).then((id) => { if (!cancelled) setSuggestedOfficeId(id); });
    return () => { cancelled = true; };
  }, [validatedAddress?.uac]);
  const [formData, setFormData] = useState<CreateDeliveryOrderInput>({
    sender_name: '',
    recipient_name: '',
    recipient_address_uac: '',
    package_type: 'letter',
    requires_signature: true,
    requires_id_verification: false,
    priority_level: 3,
    cod_required: false,
    postage_paid_by: 'sender',
  });

  useEffect(() => {
    let live = true;
    postagePrice(formData.package_type, formData.weight_grams).then((p) => { if (live) setPostage(p); });
    return () => { live = false; };
  }, [formData.package_type, formData.weight_grams]);

  const packageTypes: PackageType[] = [
    'letter', 'small_parcel', 'medium_parcel', 'large_parcel',
    'document', 'registered_mail', 'express', 'government_document'
  ];

  const timeWindows: TimeWindow[] = ['morning', 'afternoon', 'evening', 'any'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const toBox = destination === 'po_box';
    if (toBox ? !poBox : !formData.recipient_address_uac) return;
    setLoading(true);

    // Exactly one of the two: the database refuses an order with both or neither
    const result = await createOrder({
      ...formData,
      recipient_address_uac: toBox ? null : formData.recipient_address_uac,
      recipient_po_box_id: toBox ? poBox!.id : null,
      ...(!toBox && unit ? { recipient_unit: unit } : {}),
      // Left out, the database fills them in (box mail always goes to the box's office)
      ...(origin !== NONE ? { origin_office_id: origin } : {}),
      ...(!toBox && deliveryChoice !== AUTO ? { delivery_office_id: deliveryChoice } : {}),
      // A box is collected at the counter: no doorstep options
      ...(toBox ? { safe_drop_authorized: false, safe_drop_location: undefined, preferred_time_window: undefined } : {}),
    });
    
    setLoading(false);
    if (result) {
      // Take the postage now from the sender, when there is a price for it;
      // the recipient pays on delivery or collection
      if (postage != null && formData.postage_paid_by !== 'recipient') {
        setCreated(result);
        return;
      }
      onClose();
    }
  };

  if (created) {
    return (
      <CounterPaymentDialog
        title={t('payments.takePostage')}
        item={t('payments.postageFor', { order: created.order_number })}
        price={postage}
        defaultPayer={created.sender_name}
        take={(input) => takePostage(created.id, input)}
        onClose={onClose}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('order.newOrder')}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Sender Section */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">{t('sender.title')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('sender.name')} *</Label>
                <Input
                  value={formData.sender_name}
                  onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>{t('sender.phone')}</Label>
                <Input
                  value={formData.sender_phone || ''}
                  onChange={(e) => setFormData({ ...formData, sender_phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Recipient Section */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">{t('recipient.title')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('recipient.name')} *</Label>
                <Input
                  value={formData.recipient_name}
                  onChange={(e) => setFormData({ ...formData, recipient_name: e.target.value })}
                  required
                />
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
              {destination === 'po_box' ? (
                <div className="sm:col-span-2">
                  <PoBoxPicker
                    onChange={(box) => {
                      setPoBox(box);
                      // The holder's name when none was typed yet
                      if (box?.holder_name) setFormData((f) => (f.recipient_name ? f : { ...f, recipient_name: box.holder_name! }));
                    }}
                  />
                </div>
              ) : (
              <div className="space-y-2 sm:col-span-2">
                <Label>{t('recipient.address')} (UAC) *</Label>
                <RecipientSearchPicker
                  onAddressSelect={(address, recipientName) => {
                    setValidatedAddress(address);
                    setUnit(address.unit ?? null);
                    setFormData({ 
                      ...formData, 
                      recipient_address_uac: address.uac,
                      // Auto-fill recipient name if found via name search
                      recipient_name: recipientName || formData.recipient_name 
                    });
                  }}
                  onClear={() => {
                    setValidatedAddress(null);
                    setUnit(null);
                    setFormData({ ...formData, recipient_address_uac: '' });
                  }}
                />
                {validatedAddress && <OrderUnitFields uac={validatedAddress.uac} initial={validatedAddress.unit} onChange={setUnit} />}
              </div>
              )}
              <div className="space-y-2">
                <Label>{t('recipient.phone')}</Label>
                <Input
                  value={formData.recipient_phone || ''}
                  onChange={(e) => setFormData({ ...formData, recipient_phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('recipient.email')}</Label>
                <Input
                  type="email"
                  value={formData.recipient_email || ''}
                  onChange={(e) => setFormData({ ...formData, recipient_email: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Package Section */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">{t('package.title')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('package.type')} *</Label>
                <Select
                  value={formData.package_type}
                  onValueChange={(v) => setFormData({ ...formData, package_type: v as PackageType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {packageTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`package.types.${type}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="order-weight">{t('package.weight')}</Label>
                <Input
                  id="order-weight"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={formData.weight_grams ?? ''}
                  onChange={(e) => setFormData({ ...formData, weight_grams: e.target.value ? Math.max(1, Math.round(Number(e.target.value))) : undefined })}
                />
                <p className="text-xs text-muted-foreground">
                  {postage == null ? t('payments.noRateShort') : t('payments.postageIs', { price: formatFcfa(postage, i18n.language) })}
                </p>
              </div>
              <div className="space-y-2">
                <Label>{t('payments.whoPays')}</Label>
                <Select
                  value={formData.postage_paid_by ?? 'sender'}
                  onValueChange={(v) => setFormData({ ...formData, postage_paid_by: v as PostagePayer })}
                >
                  <SelectTrigger data-testid="postage-payer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sender">{t('payments.payerSender')}</SelectItem>
                    <SelectItem value="recipient">{t('payments.payerRecipient')}</SelectItem>
                  </SelectContent>
                </Select>
                {formData.postage_paid_by === 'recipient' && (
                  <p className="text-xs text-muted-foreground">{t('payments.payerRecipientHelp')}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>{t('priority.title')}</Label>
                <Select
                  value={String(formData.priority_level)}
                  onValueChange={(v) => setFormData({ ...formData, priority_level: parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <SelectItem key={level} value={String(level)}>
                        {t(`priority.level${level}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {destination === 'address' && (
              <div className="space-y-2">
                <Label>{t('preferences.preferredTimeWindow')}</Label>
                <Select
                  value={formData.preferred_time_window || 'any'}
                  onValueChange={(v) => setFormData({ ...formData, preferred_time_window: v as TimeWindow })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timeWindows.map((window) => (
                      <SelectItem key={window} value={window}>
                        {t(`preferences.timeWindows.${window}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              )}
              <div className="flex items-center justify-between p-3 border rounded-md">
                <Label>{t('package.requiresSignature')}</Label>
                <Switch
                  checked={formData.requires_signature}
                  onCheckedChange={(v) => setFormData({ ...formData, requires_signature: v })}
                />
              </div>
              <div className="flex items-center justify-between p-3 border rounded-md">
                <Label>{t('package.requiresIdVerification')}</Label>
                <Switch
                  checked={formData.requires_id_verification}
                  onCheckedChange={(v) => setFormData({ ...formData, requires_id_verification: v })}
                />
              </div>
              {destination === 'address' && (
              <div className="flex items-center justify-between p-3 border rounded-md">
                <Label>{t('preferences.safeDropAuthorized')}</Label>
                <Switch
                  checked={formData.safe_drop_authorized || false}
                  onCheckedChange={(v) => setFormData({ ...formData, safe_drop_authorized: v })}
                />
              </div>
              )}
            </div>
            {destination === 'address' && formData.safe_drop_authorized && (
              <div className="space-y-2">
                <Label>{t('preferences.safeDropLocation')}</Label>
                <Input
                  value={formData.safe_drop_location || ''}
                  onChange={(e) => setFormData({ ...formData, safe_drop_location: e.target.value })}
                  placeholder={t('preferences.safeDropLocationPlaceholder')}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>{t('package.notes')}</Label>
              <Textarea
                value={formData.notes || ''}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          {/* COD Section */}
          <CODSection
            codRequired={formData.cod_required || false}
            codAmount={formData.cod_amount ?? null}
            onCodRequiredChange={(v) => setFormData({ ...formData, cod_required: v, cod_amount: v ? formData.cod_amount : undefined })}
            onCodAmountChange={(v) => setFormData({ ...formData, cod_amount: v ?? undefined })}
          />

          {/* Post offices */}
          {offices.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">{t('offices.title')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="order-origin-office">{t('offices.acceptedAt')}</Label>
                  <Select value={origin} onValueChange={setOriginChoice}>
                    <SelectTrigger id="order-origin-office">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {!myOfficeId && <SelectItem value={NONE}>{t('offices.noOffice')}</SelectItem>}
                      {offices.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-delivery-office">{t('offices.deliveredByLabel')}</Label>
                  {destination === 'po_box' ? (
                    <p id="order-delivery-office" className="text-sm text-muted-foreground py-2">
                      {poBox?.post_office?.name ?? t('offices.boxOffice')}
                    </p>
                  ) : (
                    <Select value={deliveryChoice} onValueChange={setDeliveryChoice}>
                      <SelectTrigger id="order-delivery-office">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={AUTO}>
                          {suggestedOfficeId
                            ? t('offices.automaticNamed', { name: officeName(suggestedOfficeId) ?? '' })
                            : t('offices.automatic')}
                        </SelectItem>
                        {offices.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
              {t('common:buttons.cancel')}
            </Button>
            <Button type="submit" disabled={loading || (destination === 'po_box' ? !poBox : !validatedAddress)} className="w-full sm:w-auto">
              {loading ? t('common:buttons.loading') : t('order.createOrder')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
