// People in my care: children and others who depend on a citizen. They live at
// the citizen's home address and move with them (the database moves them when
// the citizen's home changes). Replaces household groups.
import { useCallback, useEffect, useState } from 'react';
import { Home, Loader2, MapPin, Pencil, Plus, UserMinus, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ShortAddressCode } from '@/components/ShortAddressCode';
import { useToast } from '@/hooks/use-toast';
import { usePerson } from '@/hooks/useCAR';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Relationship = Database['public']['Enums']['dependent_relationship'];
type DependentType = Database['public']['Enums']['dependent_type_enum'];
const RELATIONSHIPS: Relationship[] = ['CHILD', 'ADOPTED_CHILD', 'STEPCHILD', 'WARD', 'GRANDCHILD', 'NIECE_NEPHEW', 'OTHER_RELATIVE'];
const ADULT_TYPES: DependentType[] = ['ADULT_STUDENT', 'ADULT_DISABLED', 'ELDERLY_PARENT', 'OTHER_ADULT'];
const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;

interface Dependent {
  id: string;
  full_name: string;
  date_of_birth: string;
  gender: string | null;
  relationship_to_guardian: Relationship;
  dependent_type: DependentType;
  dependency_reason: string | null;
  expected_dependency_end_date: string | null;
  notes: string | null;
}

interface Form {
  full_name: string;
  date_of_birth: string;
  gender: string;
  relationship_to_guardian: Relationship | '';
  dependent_type: DependentType;
  dependency_reason: string;
  expected_dependency_end_date: string;
  notes: string;
}

const EMPTY: Form = {
  full_name: '', date_of_birth: '', gender: '', relationship_to_guardian: '', dependent_type: 'MINOR',
  dependency_reason: '', expected_dependency_end_date: '', notes: '',
};

/** Whole years between a date of birth and today */
export function ageOn(dateOfBirth: string, today = new Date()): number {
  const b = new Date(`${dateOfBirth}T00:00:00`);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
}

/** The same rules the database checks, as messages to show (translation keys) */
export function formProblems(f: Form, today = new Date()): string[] {
  const out: string[] = [];
  if (!f.full_name.trim()) out.push('address:peopleInCare.needName');
  if (!f.date_of_birth) out.push('address:peopleInCare.needBirth');
  else if (new Date(`${f.date_of_birth}T00:00:00`) > today) out.push('address:peopleInCare.birthInFuture');
  if (!f.relationship_to_guardian) out.push('address:peopleInCare.needRelationship');
  if (f.date_of_birth) {
    const adult = ageOn(f.date_of_birth, today) >= 18;
    if (!adult && f.dependent_type !== 'MINOR') out.push('car:dependents.validation.invalidAge');
    if (adult && f.dependent_type === 'MINOR') out.push('car:dependents.validation.invalidAge');
    if (adult && !f.dependency_reason.trim()) out.push('car:dependents.validation.adultsRequireReason');
  }
  if (f.dependent_type === 'ADULT_STUDENT' && !f.expected_dependency_end_date) out.push('car:dependents.validation.studentsRequireEndDate');
  return Array.from(new Set(out));
}

export function PeopleInMyCare() {
  const { t } = useTranslation(['address', 'car', 'common']);
  const { toast } = useToast();
  const { person, loading: personLoading } = usePerson();
  const [people, setPeople] = useState<Dependent[]>([]);
  const [homes, setHomes] = useState<Record<string, { uac: string; unit_uac: string | null }>>({});
  const [myHome, setMyHome] = useState<{ uac: string; unit_uac: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Dependent | 'new' | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<Dependent | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!person?.id) return;
    setLoading(true);
    const [{ data: deps }, { data: mine }] = await Promise.all([
      supabase.from('household_dependents')
        .select('id, full_name, date_of_birth, gender, relationship_to_guardian, dependent_type, dependency_reason, expected_dependency_end_date, notes')
        .eq('guardian_person_id', person.id).eq('is_active', true).eq('claimed_own_account', false)
        .order('date_of_birth', { ascending: true }),
      supabase.from('citizen_address').select('uac, unit_uac')
        .eq('person_id', person.id).eq('address_kind', 'PRIMARY').is('effective_to', null).maybeSingle(),
    ]);
    const list = (deps ?? []) as Dependent[];
    setPeople(list);
    setMyHome(mine ?? null);
    if (list.length) {
      const { data: addr } = await supabase.from('citizen_address').select('dependent_id, uac, unit_uac')
        .in('dependent_id', list.map((d) => d.id)).eq('address_kind', 'PRIMARY').is('effective_to', null);
      setHomes(Object.fromEntries((addr ?? []).map((a) => [a.dependent_id as string, { uac: a.uac, unit_uac: a.unit_uac }])));
    } else {
      setHomes({});
    }
    setLoading(false);
  }, [person?.id]);

  useEffect(() => { load(); }, [load]);

  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const problems = formProblems(form);
  const adult = form.date_of_birth ? ageOn(form.date_of_birth) >= 18 : false;

  const openNew = () => { setForm(EMPTY); setTried(false); setEditing('new'); };
  const openEdit = (d: Dependent) => {
    setForm({
      full_name: d.full_name, date_of_birth: d.date_of_birth, gender: d.gender ?? '', relationship_to_guardian: d.relationship_to_guardian,
      dependent_type: d.dependent_type, dependency_reason: d.dependency_reason ?? '', expected_dependency_end_date: d.expected_dependency_end_date ?? '', notes: d.notes ?? '',
    });
    setTried(false);
    setEditing(d);
  };

  const livesWithMe = async (id: string, quiet = false) => {
    setBusy(id);
    const { error } = await supabase.rpc('set_dependent_home_to_mine', { p_dependent_id: id });
    setBusy(null);
    if (error) {
      toast({ title: t('common:error'), description: error.code === 'P0002' ? t('address:peopleInCare.setHomeFirst') : t('address:peopleInCare.failed'), variant: 'destructive' });
      return false;
    }
    if (!quiet) toast({ title: t('address:peopleInCare.livesWithMeDone') });
    return true;
  };

  const save = async () => {
    setTried(true);
    if (problems.length || !person?.id || !person.auth_user_id || !form.relationship_to_guardian) return;
    const me = person.auth_user_id;
    setSaving(true);
    const fields = {
      full_name: form.full_name.trim(),
      date_of_birth: form.date_of_birth,
      gender: form.gender || null,
      relationship_to_guardian: form.relationship_to_guardian,
      dependent_type: form.dependent_type,
      dependency_reason: form.dependency_reason.trim() || null,
      expected_dependency_end_date: form.expected_dependency_end_date || null,
      notes: form.notes.trim() || null,
    };
    if (editing === 'new') {
      const { data, error } = await supabase.from('household_dependents')
        .insert({ ...fields, guardian_person_id: person.id, guardian_user_id: me, created_by: me })
        .select('id').single();
      if (error || !data) {
        setSaving(false);
        toast({ title: t('common:error'), description: t('address:peopleInCare.failed'), variant: 'destructive' });
        return;
      }
      const housed = myHome ? await livesWithMe(data.id, true) : false;
      toast({ title: t('car:dependents.messages.registered'), description: housed ? t('address:peopleInCare.addedAtHome') : t('address:peopleInCare.addedNoHome') });
    } else if (editing) {
      const { error } = await supabase.from('household_dependents').update(fields).eq('id', editing.id);
      if (error) {
        setSaving(false);
        toast({ title: t('common:error'), description: t('address:peopleInCare.failed'), variant: 'destructive' });
        return;
      }
      toast({ title: t('car:dependents.messages.updated') });
    }
    setSaving(false);
    setEditing(null);
    load();
  };

  const remove = async () => {
    if (!removing) return;
    const { error } = await supabase.from('household_dependents').update({ is_active: false }).eq('id', removing.id);
    if (error) {
      toast({ title: t('common:error'), description: t('address:peopleInCare.failed'), variant: 'destructive' });
    } else {
      toast({ title: t('address:peopleInCare.removed', { name: removing.full_name }) });
      load();
    }
    setRemoving(null);
  };

  if (personLoading || (loading && person?.id)) {
    return <div className="flex justify-center p-6"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  const sameHome = (h?: { uac: string; unit_uac: string | null }) =>
    !!h && !!myHome && h.uac === myHome.uac && (h.unit_uac ?? null) === (myHome.unit_uac ?? null);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />{t('address:peopleInCare.title')}</CardTitle>
            <CardDescription>{t('address:peopleInCare.description')}</CardDescription>
          </div>
          <Button onClick={openNew} className="min-h-[44px]"><Plus className="mr-2 h-4 w-4" />{t('address:peopleInCare.add')}</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!myHome && <p className="text-sm text-muted-foreground">{t('address:peopleInCare.setHomeFirst')}</p>}
        {people.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('address:peopleInCare.none')}</p>
        ) : (
          <ul className="space-y-3">
            {people.map((d) => {
              const home = homes[d.id];
              const withMe = sameHome(home);
              return (
                <li key={d.id} className="rounded-md border border-border p-3" data-testid="person-in-care">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">{d.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {t(`car:dependents.relationships.${d.relationship_to_guardian}`)} · {t('address:peopleInCare.age', { count: ageOn(d.date_of_birth) })}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="muted">{t(`car:dependents.dependentTypes.${d.dependent_type}`)}</Badge>
                        {withMe ? (
                          <Badge variant="success"><Home className="mr-1 h-3 w-3" />{t('address:peopleInCare.livesWithYou')}</Badge>
                        ) : home ? (
                          <Badge variant="outline"><MapPin className="mr-1 h-3 w-3" />{t('address:peopleInCare.livesElsewhere')}</Badge>
                        ) : (
                          <Badge variant="outline">{t('address:peopleInCare.noHome')}</Badge>
                        )}
                      </div>
                      {home && !withMe && (
                        <p className="flex flex-wrap items-center gap-2 font-mono text-xs">{home.uac}<ShortAddressCode uac={home.uac} /></p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!withMe && myHome && (
                        <Button variant="outline" size="sm" onClick={() => livesWithMe(d.id).then((done) => { if (done) load(); })} disabled={busy === d.id}>
                          <Home className="mr-1 h-4 w-4" />{t('address:peopleInCare.livesWithMe')}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => openEdit(d)} aria-label={t('address:peopleInCare.editNamed', { name: d.full_name })}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setRemoving(d)} aria-label={t('address:peopleInCare.removeNamed', { name: d.full_name })}>
                        <UserMinus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">{t('address:peopleInCare.movesWithYou')}</p>
      </CardContent>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? t('address:peopleInCare.add') : t('car:dependents.editDependent')}</DialogTitle>
            <DialogDescription>{t('address:peopleInCare.formHint')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="care-name">{t('car:dependents.form.fullName')}</Label>
              <Input id="care-name" value={form.full_name} onChange={(e) => set('full_name')(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="care-birth">{t('car:dependents.form.dateOfBirth')}</Label>
                <Input id="care-birth" type="date" value={form.date_of_birth}
                  onChange={(e) => {
                    const v = e.target.value;
                    setForm((f) => ({ ...f, date_of_birth: v, dependent_type: v && ageOn(v) < 18 ? 'MINOR' : f.dependent_type === 'MINOR' && v ? 'OTHER_ADULT' : f.dependent_type }));
                  }} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="care-gender">{t('car:dependents.form.gender')}</Label>
                <Select value={form.gender} onValueChange={set('gender')}>
                  <SelectTrigger id="care-gender"><SelectValue placeholder={t('car:dependents.form.selectGender')} /></SelectTrigger>
                  <SelectContent>{GENDERS.map((g) => <SelectItem key={g} value={g}>{t(`car:dependents.form.genderOptions.${g}`)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="care-relationship">{t('car:dependents.form.relationship')}</Label>
                <Select value={form.relationship_to_guardian} onValueChange={(v) => set('relationship_to_guardian')(v as Relationship)}>
                  <SelectTrigger id="care-relationship"><SelectValue placeholder={t('car:dependents.form.selectRelationship')} /></SelectTrigger>
                  <SelectContent>{RELATIONSHIPS.map((r) => <SelectItem key={r} value={r}>{t(`car:dependents.relationships.${r}`)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="care-type">{t('car:dependents.form.dependentType')}</Label>
                <Select value={form.dependent_type} onValueChange={(v) => set('dependent_type')(v as DependentType)} disabled={!adult}>
                  <SelectTrigger id="care-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(adult ? ADULT_TYPES : (['MINOR'] as DependentType[])).map((k) => (
                      <SelectItem key={k} value={k}>{t(`car:dependents.dependentTypes.${k}`)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {adult && (
              <div className="space-y-1.5">
                <Label htmlFor="care-reason">{t('car:dependents.form.dependencyReason')}</Label>
                <Textarea id="care-reason" rows={2} value={form.dependency_reason} onChange={(e) => set('dependency_reason')(e.target.value)}
                  placeholder={t('car:dependents.form.dependencyReasonPlaceholder')} />
              </div>
            )}
            {form.dependent_type === 'ADULT_STUDENT' && (
              <div className="space-y-1.5">
                <Label htmlFor="care-end">{t('car:dependents.form.expectedEndDate')}</Label>
                <Input id="care-end" type="date" value={form.expected_dependency_end_date} onChange={(e) => set('expected_dependency_end_date')(e.target.value)} />
                <p className="text-xs text-muted-foreground">{t('car:dependents.form.expectedEndDateHelper')}</p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="care-notes">{t('car:dependents.form.notes')}</Label>
              <Textarea id="care-notes" rows={2} value={form.notes} onChange={(e) => set('notes')(e.target.value)} />
            </div>
            {tried && problems.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-sm text-destructive" role="alert">
                {problems.map((p) => <li key={p}>{t(p)}</li>)}
              </ul>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>{t('common:buttons.cancel')}</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{t('common:buttons.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('address:peopleInCare.removeTitle', { name: removing?.full_name ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('address:peopleInCare.removeBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common:buttons.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>{t('address:peopleInCare.remove')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
