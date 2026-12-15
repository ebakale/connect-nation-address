// Picks a PO box for an order: the post office, then the box number.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { isRentExpired } from '@/lib/poBox';
import type { PoBox } from '@/types/postal';

interface PoBoxPickerProps {
  /** Called with the box found, or null while none matches */
  onChange: (box: PoBox | null) => void;
}

export const PoBoxPicker = ({ onChange }: PoBoxPickerProps) => {
  const { t } = useTranslation('postal');
  const { offices, loading } = usePostOffices();
  const [officeId, setOfficeId] = useState('');
  const [number, setNumber] = useState('');
  const [box, setBox] = useState<PoBox | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const boxNumber = number.trim().toUpperCase();
    if (!officeId || !boxNumber) { setBox(null); setSearched(false); onChange(null); return; }
    let live = true;
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('po_boxes')
        .select('*, post_office:post_offices(id, code, name, city)')
        .eq('post_office_id', officeId)
        .eq('box_number', boxNumber)
        .maybeSingle();
      if (!live) return;
      const found = (data as PoBox | null) ?? null;
      setBox(found);
      setSearched(true);
      onChange(found);
    }, 300);
    return () => { live = false; clearTimeout(timer); };
    // onChange is the parent's setter; only the inputs should trigger a lookup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [officeId, number]);

  // Mail can be addressed to a box that is not in use, but it will wait at the counter
  const warning = box && (box.status !== 'active'
    ? t(`poBox.picker.notInUse.${box.status}`)
    : isRentExpired(box) ? t('poBox.picker.rentExpired') : null);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label>{t('poBox.office')} *</Label>
        <Select value={officeId} onValueChange={setOfficeId} disabled={loading}>
          <SelectTrigger>
            <SelectValue placeholder={offices.length === 0 && !loading ? t('poBox.noOffices') : t('poBox.chooseOffice')} />
          </SelectTrigger>
          <SelectContent>
            {offices.map((o) => (
              <SelectItem key={o.id} value={o.id}>{o.name} · {o.city}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="order-po-box-number">{t('poBox.number')} *</Label>
        <Input
          id="order-po-box-number"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="123"
          disabled={!officeId}
        />
      </div>
      {searched && (
        <div className="sm:col-span-2 text-sm">
          {!box ? (
            <p className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" /> {t('poBox.picker.notFound')}
            </p>
          ) : (
            <div className="space-y-1">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                {box.holder_name ? t('poBox.picker.heldBy', { name: box.holder_name }) : t('poBox.picker.noHolder')}
              </p>
              {warning && (
                <p className="flex items-center gap-2 text-warning-foreground">
                  <AlertTriangle className="h-4 w-4 text-warning" /> {warning}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
