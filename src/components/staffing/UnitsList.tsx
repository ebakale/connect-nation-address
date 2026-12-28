// The supervisor's units: who is in each one, who leads it, and its details.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Edit, MapPin, Phone, Plus, Star, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UnitStatusManager } from '@/components/UnitStatusManager';
import { supabase } from '@/integrations/supabase/client';
import { serviceOf, unitTypeKey } from '@/lib/emergencyServices';
import { telLink } from '@/lib/utils';
import { UnitDialog } from './UnitDialog';
import { usePeople, useStaffUnits, type Person, type StaffMember, type StaffUnit } from './useStaffing';

export const UnitsList = () => {
  const { t } = useTranslation(['dashboard', 'emergency']);
  const { units, isError, refetch } = useStaffUnits();
  const { people } = usePeople();
  const [dialog, setDialog] = useState<{ unit: StaffUnit | null } | null>(null);
  const withoutCity = (units ?? []).filter((u) => !u.coverage_city);

  return (
    <div className="space-y-4">
      <Button className="h-11" onClick={() => setDialog({ unit: null })}>
        <Plus className="mr-2 h-4 w-4" aria-hidden="true" />{t('unitManagement.createNewUnit')}
      </Button>
      {isError && <p role="alert" className="text-sm text-destructive">{t('unitManagement.failedToFetchUnits')}</p>}
      {withoutCity.length > 0 && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
          {t('unitManagement.unitsWithoutCity', { units: withoutCity.map((u) => u.unit_code).join(', ') })}
        </p>
      )}
      {units?.length === 0 && <p className="text-sm text-muted-foreground">{t('unitsProfiles.noUnits')}</p>}
      <div className="space-y-2" data-testid="units-list">
        {units?.map((u) => {
          const lead = u.emergency_unit_members.find((m) => m.is_lead);
          return (
            <details key={u.id} className="rounded-lg border bg-card">
              <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 p-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{u.unit_code} · {u.unit_name}</span>
                  <span className={`flex items-center gap-1 text-xs ${u.coverage_city ? 'text-muted-foreground' : 'text-destructive'}`}>
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {u.coverage_city ? [u.coverage_city, u.coverage_region].filter(Boolean).join(', ') : t('unitManagement.noCity')}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {t('unitsProfiles.people', { count: u.emergency_unit_members.length })} · {lead?.profiles?.full_name ?? t('emergency:supervisorPage.noLead')}
                </span>
                <Badge variant={u.status === 'available' ? 'default' : 'secondary'}>{t(`emergency:centre.unitStatus.${u.status}`, { defaultValue: u.status })}</Badge>
              </summary>
              <UnitDetail unit={u} people={people} onEdit={() => setDialog({ unit: u })} onChanged={() => void refetch()} />
            </details>
          );
        })}
      </div>
      {dialog && <UnitDialog unit={dialog.unit} onClose={() => setDialog(null)} />}
    </div>
  );
};

const UnitDetail = ({ unit, people, onEdit, onChanged }: { unit: StaffUnit; people?: Person[]; onEdit: () => void; onChanged: () => void }) => {
  const { t } = useTranslation(['dashboard', 'emergency']);
  const client = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const members = [...unit.emergency_unit_members].sort((a, b) => Number(b.is_lead) - Number(a.is_lead));
  // A unit takes responders of its own service, each in one unit
  const free = (people ?? []).filter((p) => p.respondsFor === serviceOf(unit) && p.units.length === 0);

  /** The database skips a change it does not allow without an error: no row is a failure */
  const run = async (change: () => Promise<{ data: unknown[] | null; error: unknown }>, done: string) => {
    setSaving(true);
    try {
      const { data, error } = await change();
      if (error) throw error;
      if (!data?.length) throw new Error('Nothing was changed');
      toast.success(done);
      setRemoving(null);
    } catch (error) {
      console.error('Unit members not changed:', error);
      toast.error(t('unitsProfiles.notSaved'));
    } finally {
      setSaving(false);
      void client.invalidateQueries({ queryKey: ['staffing'] });
    }
  };
  const table = () => supabase.from('emergency_unit_members');
  const add = (id: string) => run(
    async () => table().insert({ unit_id: unit.id, officer_id: id, role: 'officer', is_lead: false }).select('id'),
    t('unitsProfiles.added'),
  );
  const remove = (m: StaffMember) => run(async () => table().delete().eq('id', m.id).select('id'), t('unitManagement.officerRemovedSuccessfully'));
  const makeLead = (m: StaffMember) => run(async () => {
    // The new one first: the unit is never left without a lead
    const named = await table().update({ is_lead: true }).eq('id', m.id).select('id');
    if (named.error || !named.data?.length) return named;
    const { error } = await table().update({ is_lead: false }).eq('unit_id', unit.id).eq('is_lead', true).neq('id', m.id);
    return { data: named.data, error };
  }, t('unitsProfiles.leadNamed', { name: m.profiles?.full_name ?? '' }));

  return (
    <div className="grid gap-6 border-t p-4 lg:grid-cols-2">
      <div className="space-y-3">
        <h3 className="font-medium">{t('unitManagement.unitMembers')}</h3>
        {members.length === 0 && <p className="text-sm text-muted-foreground">{t('unitsProfiles.nobody')}</p>}
        <ul className="divide-y">
          {members.map((m) => {
            const name = m.profiles?.full_name ?? '—';
            return (
              <li key={m.id} className="space-y-2 py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex min-w-0 flex-1 items-center gap-2 font-medium">
                    <span className="truncate">{name}</span>
                    {m.is_lead && <Star className="h-4 w-4 shrink-0 text-gold" aria-label={t('emergency:unitMemberManager.unitLead')} />}
                  </span>
                  {m.profiles?.phone && (
                    <Button asChild size="icon" variant="outline">
                      <a href={telLink(m.profiles.phone)} aria-label={t('emergency:supervisorPage.callLead', { name })}><Phone className="h-4 w-4" /></a>
                    </Button>
                  )}
                  {!m.is_lead && (
                    <Button size="sm" variant="outline" disabled={saving} onClick={() => void makeLead(m)}>{t('unitsProfiles.makeLead')}</Button>
                  )}
                  <Button size="icon" variant="outline" disabled={saving} aria-label={t('unitsProfiles.remove', { name })} onClick={() => setRemoving(m.id)}>
                    <UserMinus className="h-4 w-4" />
                  </Button>
                </div>
                {removing === m.id && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={() => setRemoving(null)}>{t('unitManagement.cancel')}</Button>
                    <Button variant="destructive" disabled={saving} onClick={() => void remove(m)}>{t('unitsProfiles.confirmRemove')}</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {free.length > 0 ? (
          <Select value="" disabled={saving} onValueChange={(id) => void add(id)}>
            <SelectTrigger className="h-11" aria-label={t('unitsProfiles.addPerson')}><SelectValue placeholder={t('unitsProfiles.addPerson')} /></SelectTrigger>
            <SelectContent>{free.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        ) : people && <p className="text-xs text-muted-foreground">{t('unitsProfiles.nobodyFree')}</p>}
      </div>
      <div className="space-y-4">
        <div className="space-y-1 text-sm">
          <p>{t(`emergency:unitManagement.unitTypes.${unitTypeKey(unit.unit_type)}`, { defaultValue: unit.unit_type.replace(/_/g, ' ') })}</p>
          {unit.radio_frequency && <p>{t('unitManagement.radioFrequency')}: {unit.radio_frequency}</p>}
          {unit.vehicle_id && <p>{t('unitManagement.vehicleId')}: {unit.vehicle_id}</p>}
        </div>
        <Button variant="outline" onClick={onEdit}><Edit className="mr-2 h-4 w-4" aria-hidden="true" />{t('unitManagement.editUnit')}</Button>
        <UnitStatusManager unit={unit} onUpdate={onChanged} />
      </div>
    </div>
  );
};
