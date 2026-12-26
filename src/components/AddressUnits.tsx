// Units (apartments, shops and offices) of registered buildings, for registry
// staff. Reviewers approve or refuse the units residents and field agents
// proposed in their area; approving one confirms the household that waited for
// it. A second household in the same home is always decided on its own.
// Everyone here can look a building up by its code and add a unit to it: a
// reviewer's is approved at once, a field agent's waits for a reviewer.
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNowStrict } from 'date-fns';
import { Building2, Loader2, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { formatAddressLine } from '@/lib/addressPlace';
import { formatUnit } from '@/lib/units';
import { openHomeFile } from '@/lib/homeFiles';
import { FieldVisitPanel } from '@/components/FieldVisitPanel';
import { HomeDocumentPanel } from '@/components/HomeDocumentPanel';
import { UnitFields } from '@/components/UnitFields';
import { ShortAddressCode } from '@/components/ShortAddressCode';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const fetchUnits = async (uac?: string) => {
  const { data, error } = await supabase.rpc('address_units_for_staff', uac ? { p_uac: uac } : {});
  if (error) throw error;
  return data ?? [];
};
type Unit = Awaited<ReturnType<typeof fetchUnits>>[number];

/** The units waiting for this reviewer */
export const usePendingUnits = () => useQuery({ queryKey: ['address-units', 'pending'], queryFn: () => fetchUnits() });

const fetchApplicants = async () => {
  const { data, error } = await supabase.rpc('home_applicants_for_staff');
  if (error) throw error;
  return data ?? [];
};
type Applicant = Awaited<ReturnType<typeof fetchApplicants>>[number];

/** The households waiting in this reviewer's area, also those in a home not approved yet */
const useApplicants = <T,>(select: (rows: Applicant[]) => T) =>
  useQuery({ queryKey: ['address-units', 'applicants'], queryFn: fetchApplicants, select });

const inApprovedHome = (rows: Applicant[]) => rows.filter((a) => a.unit_status === 'approved');
/** The households waiting in a home where someone else is or was registered */
export const useWaitingHomes = () => useApplicants(inApprovedHome);

const inNewHome = (rows: Applicant[]) => rows.filter((a) => a.unit_status === 'pending');

/** The field visits asked for homes in this reviewer's area */
const useHomeVisits = () => useQuery({
  queryKey: ['address-units', 'visits'],
  queryFn: async () => {
    const { data, error } = await supabase.from('home_visits')
      .select('unit_id, citizen_address_id, question, requested_at, status, visited_at, result, report, latitude, longitude, photo_path')
      .order('requested_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});

export const PendingUnits = () => {
  const { t } = useTranslation(['address', 'common']);
  const pending = usePendingUnits();
  const waiting = useWaitingHomes();
  const units = pending.data ?? [];
  const homes = waiting.data ?? [];
  const isLoading = pending.isLoading || waiting.isLoading;
  const isError = pending.isError || waiting.isError;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('address:units.reviewHint')}</p>
      {isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />}
      {isError && <p className="text-sm text-destructive">{t('address:units.loadFailed')}</p>}
      {!isLoading && !isError && units.length + homes.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">{t('address:units.nonePending')}</p>
      )}
      {units.map((u) => <PendingUnit key={u.id} unit={u} />)}
      {homes.map((h) => <PendingHome key={h.id} home={h} />)}
      <BuildingUnits />
    </div>
  );
};

const PendingUnit = ({ unit }: { unit: Unit }) => {
  const { t } = useTranslation('address');
  const applicants = useApplicants(inNewHome).data?.filter((a) => a.unit_id === unit.id) ?? [];
  return (
    <DecisionCard testId="pending-unit" place={unit}
      note={unit.waiting > 0 && <p>{t('units.waiting', { count: unit.waiting })}</p>}
      about={applicants.map((a) => <SaysLivesHere key={a.id} applicant={a} />)}
      checks={['floor', 'sameHome', 'inside']}
      evidence={(
        <>
          <HomeVisit unitId={unit.id} place={unit} />
          {applicants.map((a) => <ApplicantDocument key={a.id} applicant={a} named={applicants.length > 1} />)}
        </>
      )}
      decide={(approve, reason) => supabase.rpc('decide_address_unit', { p_unit_id: unit.id, p_approve: approve, p_reason: reason })} />
  );
};

const PendingHome = ({ home }: { home: Applicant }) => {
  const { t } = useTranslation('address');
  return (
    <DecisionCard testId="pending-home" place={home}
      about={(
        <>
          <SaysLivesHere applicant={home} />
          {home.living_there > 0 && <p className="text-sm font-medium">{t('units.livingThere', { count: home.living_there })}</p>}
          {home.others_waiting > 0 && <p className="text-sm">{t('units.othersWaiting', { count: home.others_waiting })}</p>}
        </>
      )}
      checks={['livesThere', 'mail']}
      evidence={(
        <>
          <HomeVisit unitId={home.unit_id} addressId={home.id} place={home} />
          <ApplicantDocument applicant={home} />
        </>
      )}
      decide={(approve, reason) => supabase.rpc('decide_home', { p_address_id: home.id, p_approve: approve, p_reason: reason })} />
  );
};

/** Who declared the home; for someone in a person's care, both names */
const applicantName = (a: Applicant, t: TFunction) => {
  const name = a.person_name ?? t('address:units.noName');
  return a.dependent_name ? t('address:units.inCareOf', { name: a.dependent_name, carer: name }) : name;
};

const SaysLivesHere = ({ applicant }: { applicant: Applicant }) => {
  const { t } = useTranslation('address');
  return <p className="text-sm">{t('units.saysLivesHere', { name: applicantName(applicant, t) })}</p>;
};

const ApplicantDocument = ({ applicant, named }: { applicant: Applicant; named?: boolean }) => {
  const { t } = useTranslation('address');
  const queryClient = useQueryClient();
  return (
    <div className="space-y-1">
      {named && <p className="text-xs font-medium">{applicantName(applicant, t)}</p>}
      <HomeDocumentPanel applicant={applicant} onChanged={() => queryClient.invalidateQueries({ queryKey: ['address-units'] })} />
    </div>
  );
};

/** The field visit to a new home, or about one household that waits in a home already approved */
const HomeVisit = ({ unitId, addressId = null, place }: { unitId: string; addressId?: string | null; place: { latitude: number | null; longitude: number | null } }) => {
  const { t } = useTranslation('address');
  const queryClient = useQueryClient();
  const visit = useHomeVisits().data?.find((v) => v.unit_id === unitId && v.citizen_address_id === addressId);
  const photo = visit?.photo_path;
  return (
    <FieldVisitPanel
      request={{
        id: addressId ?? unitId,
        latitude: place.latitude,
        longitude: place.longitude,
        field_visit_status: visit?.status,
        field_visit_requested_at: visit?.requested_at,
        field_visit_question: visit?.question,
        field_visit_at: visit?.visited_at,
        field_visit_result: visit?.result,
        field_visit_report: visit?.report,
        field_visit_latitude: visit?.latitude,
        field_visit_longitude: visit?.longitude,
      }}
      send={(question) => supabase.rpc('request_home_visit', { p_unit_id: unitId, p_address_id: addressId, p_question: question })}
      openPhoto={photo ? () => openHomeFile(photo).catch((error) => {
        console.error('Photo not opened:', error);
        toast.error(t('units.document.openFailed'));
      }) : undefined}
      onChanged={() => queryClient.invalidateQueries({ queryKey: ['address-units'] })}
    />
  );
};

interface DecisionCardProps {
  testId: string;
  place: Pick<Unit, 'id' | 'uac' | 'unit' | 'created_at' | 'building' | 'street' | 'neighbourhood' | 'landmark' | 'city' | 'region'>;
  about?: ReactNode;
  note?: ReactNode;
  /** What to make sure of before approving (address:units.checks) */
  checks: string[];
  /** Field visit and documents */
  evidence: ReactNode;
  decide: (approve: boolean, reason?: string) => PromiseLike<{ error: unknown }>;
}

const DecisionCard = ({ testId, place, about, note, checks, evidence, decide: send }: DecisionCardProps) => {
  const { t } = useTranslation(['address', 'common']);
  const queryClient = useQueryClient();
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const decide = async (approve: boolean) => {
    setBusy(true);
    const { error } = await send(approve, approve ? undefined : reason.trim());
    setBusy(false);
    if (error) {
      console.error('Unit not decided:', error);
      toast.error(t('address:units.decideFailed'));
      return;
    }
    toast.success(approve ? t('address:units.approved') : t('address:units.refused'));
    queryClient.invalidateQueries({ queryKey: ['address-units'] });
  };

  return (
    <Card data-testid={testId}>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{formatUnit(place.unit, t)}</p>
            <p className="flex flex-wrap items-center gap-2 font-mono text-xs">{place.uac}<ShortAddressCode uac={place.uac} /></p>
            <p className="break-words text-sm text-muted-foreground">{formatAddressLine(place)}</p>
            {about}
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>{formatDistanceToNowStrict(new Date(place.created_at), { addSuffix: true })}</p>
            {note}
          </div>
        </div>
        <div className="rounded-md bg-muted p-3 text-sm">
          <p className="font-medium">{t('address:units.checksTitle')}</p>
          <ul className="list-disc space-y-1 pl-5">
            {checks.map((check) => <li key={check}>{t(`address:units.checks.${check}`)}</li>)}
          </ul>
        </div>
        <div className="grid items-start gap-2 sm:grid-cols-2">{evidence}</div>
        {refusing ? (
          <div className="space-y-2">
            <Label htmlFor={`refuse-${place.id}`}>{t('address:units.refuseWhy')}</Label>
            <Input id={`refuse-${place.id}`} value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" onClick={() => decide(false)} disabled={busy || !reason.trim()}>{t('address:units.refuse')}</Button>
              <Button size="sm" variant="outline" onClick={() => setRefusing(false)}>{t('common:buttons.cancel')}</Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => decide(true)} disabled={busy}>{t('address:units.approve')}</Button>
            <Button size="sm" variant="outline" onClick={() => setRefusing(true)} disabled={busy}>{t('address:units.refuse')}</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

/** Look a building up by its code, see its units and add one */
export const BuildingUnits = () => {
  const { t } = useTranslation(['address', 'common']);
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [building, setBuilding] = useState<string | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [unit, setUnit] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);

  const show = async (uac: string) => {
    setBusy(true);
    try {
      const { data: resolved } = await supabase.rpc('resolve_address_code', { p_text: uac });
      const found = resolved || uac.trim().toUpperCase();
      setUnits(await fetchUnits(found));
      setBuilding(found);
    } catch (error) {
      console.error('Units not loaded:', error);
      toast.error(t('address:units.loadFailed'));
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    if (!building || !unit) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('add_address_unit', { p_uac: building, p_unit: unit });
    setBusy(false);
    if (error) {
      toast.error(error.code === 'P0002' ? t('address:units.noBuilding') : error.code === '42501' ? t('address:units.notYourArea') : t('address:units.addFailed'));
      return;
    }
    toast.success(data === 'approved' ? t('address:units.added') : t('address:units.addedWaiting'));
    setUnit(null);
    setRound((n) => n + 1);
    queryClient.invalidateQueries({ queryKey: ['address-units'] });
    show(building);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Building2 className="h-4 w-4" />{t('address:units.buildingTitle')}</CardTitle>
        <CardDescription>{t('address:units.buildingHint')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) show(code); }}>
          <Input value={code} onChange={(e) => setCode(e.target.value)} className="font-mono" autoComplete="off"
            placeholder="MAL-4821-7 · GQ-BN-MAL-…" aria-label={t('address:units.buildingCode')} />
          <Button type="submit" variant="outline" disabled={busy || !code.trim()} aria-label={t('address:units.showUnits')}><Search className="h-4 w-4" /></Button>
        </form>
        {building && (
          <>
            <p className="font-mono text-sm">{building}</p>
            {units.length === 0 ? <p className="text-sm text-muted-foreground">{t('address:units.noneHere')}</p> : (
              <ul className="flex flex-wrap gap-2">
                {units.map((u) => (
                  <li key={u.id}>
                    <Badge variant={u.status === 'approved' ? 'success' : u.status === 'rejected' ? 'destructive' : 'outline'}>
                      {formatUnit(u.unit, t)}{u.status !== 'approved' && ` · ${t(`address:units.status.${u.status}`)}`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            <UnitFields key={round} onChange={setUnit} disabled={busy} />
            <Button onClick={add} disabled={busy || !unit}><Plus className="mr-2 h-4 w-4" />{t('address:units.add')}</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};
