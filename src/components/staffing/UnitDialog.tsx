// Creates a unit or changes its details.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UnitPlaceFields } from '@/components/emergency/UnitPlaceFields';
import { UnitServiceFields } from '@/components/emergency/UnitServiceFields';
import { supabase } from '@/integrations/supabase/client';
import { serviceOf } from '@/lib/emergencyServices';
import { updateUnit } from '@/lib/unitStatus';
import type { StaffUnit } from './useStaffing';

export const UnitDialog = ({ unit, onClose }: { unit: StaffUnit | null; onClose: () => void }) => {
  const { t } = useTranslation(['dashboard', 'common']);
  const client = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    unit_code: unit?.unit_code ?? '',
    unit_name: unit?.unit_name ?? '',
    unit_type: unit?.unit_type ?? 'patrol',
    service: unit ? serviceOf(unit) as string : 'police',
    coverage_region: unit?.coverage_region ?? '',
    coverage_city: unit?.coverage_city ?? '',
    radio_frequency: unit?.radio_frequency ?? '',
    vehicle_id: unit?.vehicle_id ?? '',
  });
  const complete = !!(form.unit_code.trim() && form.unit_name.trim() && form.coverage_city);

  const save = async () => {
    setSaving(true);
    try {
      const values = {
        ...form, unit_code: form.unit_code.trim(), unit_name: form.unit_name.trim(),
        radio_frequency: form.radio_frequency.trim() || null, vehicle_id: form.vehicle_id.trim() || null,
      };
      if (unit) await updateUnit(unit.id, values);
      else {
        const { error } = await supabase.from('emergency_units').insert({ ...values, status: 'available' });
        if (error) throw error;
      }
      await client.invalidateQueries({ queryKey: ['staffing'] });
      toast.success(unit ? t('unitManagement.unitUpdatedSuccessfully') : t('common:notices.unitCreatedIn', { code: values.unit_code, city: values.coverage_city }));
      onClose();
    } catch (error) {
      console.error('Unit not saved:', error);
      // Why the database refused the unit's place, or the general message
      const reason = (error as { message?: string } | null)?.message ?? '';
      toast.error(t(reason.includes('UNIT_CITY_REQUIRED') ? 'unitManagement.cityRequired'
        : reason.includes('UNIT_OUTSIDE_AREA') ? 'unitManagement.outsideArea'
        : unit ? 'unitManagement.failedToUpdateUnit' : 'unitManagement.failedToCreateUnit'));
    } finally {
      setSaving(false);
    }
  };

  const text = (field: 'unit_name' | 'unit_code' | 'radio_frequency' | 'vehicle_id', label: string) => (
    <div className="space-y-2">
      <Label htmlFor={`unit_${field}`}>{label}</Label>
      <Input id={`unit_${field}`} value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t(unit ? 'unitManagement.editUnitInformation' : 'unitManagement.createNewUnit')}</DialogTitle>
          <DialogDescription>{t('unitsProfiles.unitDialogHint')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {text('unit_name', t('unitManagement.unitName'))}
          {text('unit_code', t('unitManagement.unitCode'))}
          <UnitServiceFields idPrefix="unit" value={form} onChange={(next) => setForm((f) => ({ ...f, ...next }))} />
          <UnitPlaceFields idPrefix="unit" value={form} onChange={(next) => setForm((f) => ({ ...f, ...next }))} />
          {text('vehicle_id', t('unitManagement.vehicleId'))}
          {text('radio_frequency', t('unitManagement.radioFrequency'))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>{t('unitManagement.cancel')}</Button>
          <Button disabled={!complete || saving} onClick={() => void save()}>{t(unit ? 'unitManagement.save' : 'unitManagement.create')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
