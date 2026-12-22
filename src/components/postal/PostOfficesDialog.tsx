// Post offices, kept by postal supervisors: where they are, when they open,
// and the town and region whose mail they deliver.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePostOffices } from '@/hooks/usePoBoxes';
import type { PostOffice } from '@/types/postal';
import { CitySelect, RegionSelect } from '@/components/PlaceSelect';
import { OpeningHoursPicker } from './OpeningHoursPicker';
import { DEFAULT_HOURS, formatOpeningHours, serializeOpeningHours } from '@/lib/openingHours';
import { getErrorMessage } from '@/lib/utils';

type OfficeForm = Pick<PostOffice, 'code' | 'name' | 'city' | 'region'> & {
  id?: string; phone: string; address_uac: string; street_address: string; opening_hours: string; active: boolean;
};
const EMPTY: OfficeForm = { code: '', name: '', city: '', region: '', phone: '', address_uac: '', street_address: '', opening_hours: serializeOpeningHours(DEFAULT_HOURS), active: true };

export const PostOfficesDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation('postal');
  const { offices, saveOffice } = usePostOffices(true);
  const [form, setForm] = useState<OfficeForm | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    // Region and town are picked from lists, which a form cannot mark as required
    if (!form.region || !form.city) {
      toast.error(t('poBox.offices.placeNeeded'));
      return;
    }
    setSaving(true);
    try {
      await saveOffice(form);
      toast.success(t('poBox.offices.saved'));
      setForm(null);
    } catch (err) {
      toast.error(t('poBox.offices.failed'), { description: getErrorMessage(err, '') || undefined });
    } finally {
      setSaving(false);
    }
  };

  const field = (key: 'code' | 'name' | 'city' | 'region' | 'phone' | 'address_uac' | 'street_address' | 'opening_hours', required = false) => (
    <div className="space-y-2">
      <Label htmlFor={`office-${key}`}>{t(`poBox.offices.${key}`)}{required && ' *'}</Label>
      <Input
        id={`office-${key}`}
        value={form?.[key] ?? ''}
        onChange={(e) => form && setForm({ ...form, [key]: e.target.value })}
        required={required}
        {...(key === 'code' ? { maxLength: 10, pattern: '[A-Za-z0-9]{2,10}' } : {})}
      />
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('poBox.offices.title')}</DialogTitle>
          <DialogDescription>{t('poBox.offices.hint')}</DialogDescription>
        </DialogHeader>

        {form ? (
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {field('code', true)}
              {field('name', true)}
              {/* Region and town from the place list, so they match addresses and requests */}
              <div className="space-y-2">
                <Label htmlFor="office-region">{t('poBox.offices.region')} *</Label>
                <RegionSelect id="office-region" value={form.region}
                  onChange={(region) => setForm((prev) => prev && ({ ...prev, region }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="office-city">{t('poBox.offices.city')} *</Label>
                <CitySelect id="office-city" region={form.region} value={form.city}
                  onChange={(city, region) => setForm((prev) => prev && ({ ...prev, city, region: region ?? prev.region }))} />
              </div>
              {field('phone')}
              {field('address_uac')}
              {field('street_address')}
              <OpeningHoursPicker value={form.opening_hours}
                onChange={(opening_hours) => setForm((prev) => prev && ({ ...prev, opening_hours }))} />
            </div>
            <p className="text-xs text-muted-foreground">{t('offices.areaHint')}</p>
            <div className="flex items-center gap-2">
              <Switch id="office-active" checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              <Label htmlFor="office-active">{t('poBox.offices.active')}</Label>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>{t('common:buttons.cancel')}</Button>
              <Button type="submit" disabled={saving}>{t('common:buttons.save')}</Button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <Button size="sm" onClick={() => setForm(EMPTY)}>
              <Plus className="h-4 w-4 mr-1" />
              {t('poBox.offices.add')}
            </Button>
            {offices.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('poBox.noOffices')}</p>
            ) : (
              <ul className="divide-y rounded-md border">
                {offices.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 p-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {o.name} <span className="font-mono text-xs text-muted-foreground">{o.code}</span>
                        {!o.active && <Badge variant="muted" className="ml-2">{t('poBox.offices.inactive')}</Badge>}
                      </p>
                      <p className="text-xs text-muted-foreground">{[o.city, o.region, o.phone].filter(Boolean).join(' · ')}</p>
                      {o.opening_hours && <p className="text-xs text-muted-foreground">{formatOpeningHours(o.opening_hours, t)}</p>}
                    </div>
                    <Button size="icon" variant="ghost" aria-label={t('poBox.offices.edit', { name: o.name })}
                      onClick={() => setForm({ ...o, phone: o.phone ?? '', address_uac: o.address_uac ?? '', street_address: o.street_address ?? '', opening_hours: o.opening_hours ?? '' })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
