// Address requests, for verifiers and registrars: one list of addresses,
// organisations and homes in buildings of their area, the oldest first. A
// request is reviewed in three steps: the place, the proof, the decision.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { AddressCheckResult } from '@/components/AddressCheckResult';
import { AddressMapDialog } from '@/components/AddressMapDialog';
import { BuildingUnits, PendingHome, PendingUnit, useHomeVisits, usePendingUnits, useWaitingHomes, type Applicant, type Unit } from '@/components/AddressUnits';
import { DuplicateAddressDialog, type DuplicateAnalysis, type DuplicateMatch } from '@/components/DuplicateAddressDialog';
import { FieldVisitPanel } from '@/components/FieldVisitPanel';
import { PlaceMap } from '@/components/PlaceMap';
import { RejectedAddressesPanel } from '@/components/RejectedAddressesPanel';
import { RequestDocument } from '@/components/RequestDocument';
import { PlaceForm, type PlaceValues } from '@/components/registry/PlaceForm';
import { Button } from '@/components/ui/button';
import { readAddressCheck } from '@/lib/addressCheck';
import { formatPlace } from '@/lib/addressPlace';
import { approveRequest, isOrganization, organizationOf, type AddressRequestRow } from '@/lib/addressReview';
import { isInstitution } from '@/lib/organizations';
import { reviewScopeFilter, useReviewScope } from '@/lib/reviewScope';
import { formatUnit } from '@/lib/units';
import { ReviewQueue, type QueueItem } from './ReviewQueue';
import { ReasonForm, Steps, useTexts } from './ReviewSteps';

type Item = QueueItem & ({ request: AddressRequestRow } | { unit: Unit } | { home: Applicant });

export const AddressReviews = () => {
  const { t } = useTranslation(['registry', 'address']);
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const onlyHomes = params.has('units');
  const { scope, ready } = useReviewScope();
  const filter = reviewScopeFilter(scope);
  const units = usePendingUnits();
  const homes = useWaitingHomes();
  const visits = useHomeVisits().data ?? [];
  const requests = useQuery({
    queryKey: ['address-reviews', filter],
    enabled: ready,
    queryFn: async () => {
      let query = supabase.from('address_requests').select('*').eq('status', 'pending');
      if (filter) query = query.or(filter);
      const { data, error } = await query.order('created_at', { ascending: true }).limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const visitNote = (status?: string | null): QueueItem['note'] =>
    status === 'requested' ? { text: t('registry:queue.visitAsked'), tone: 'waiting' } : status === 'done' ? { text: t('registry:queue.visitDone'), tone: 'ready' } : undefined;
  const homeNote = (unitId: string, addressId: string | null) => visitNote(visits.find((v) => v.unit_id === unitId && v.citizen_address_id === addressId)?.status);

  const loaded = requests.data && units.data && homes.data;
  const items: Item[] | undefined = loaded && [
    ...(onlyHomes ? [] : requests.data.map((r): Item => ({
      id: r.id, since: r.created_at, note: visitNote(r.field_visit_status), request: r,
      title: isOrganization(r) ? organizationOf(r).organization_name || t('registry:address.noName') : placeOf(r),
      detail: `${t(isOrganization(r) ? 'registry:address.organization' : 'registry:address.newAddress')} · ${isOrganization(r) ? `${placeOf(r)}, ` : ''}${r.city}`,
    }))),
    ...units.data.map((u): Item => ({
      id: u.id, since: u.created_at, note: homeNote(u.id, null), unit: u,
      title: `${formatUnit(u.unit, t)} · ${formatPlace(u)}`, detail: `${t('registry:address.homeInBuilding')} · ${u.city}`,
    })),
    ...homes.data.map((h): Item => ({
      id: h.id, since: h.created_at, note: homeNote(h.unit_id, h.id), home: h,
      title: `${formatUnit(h.unit, t)} · ${formatPlace(h)}`, detail: `${t('registry:address.secondHousehold')} · ${h.city}`,
    })),
  ].sort((a, b) => a.since.localeCompare(b.since));

  const reload = () => {
    requests.refetch();
    queryClient.invalidateQueries({ queryKey: ['address-units'] });
  };
  const listOpen = !params.get('request');

  return (
    <div className="space-y-6">
      <ReviewQueue param="request" items={items} failed={requests.isError || units.isError || homes.isError} onRetry={reload} empty={t('registry:address.none')}>
        {(item, { next, leave }) => (
          'request' in item
            ? <AddressReview request={item.request} onChanged={reload} onDone={next} onLeave={leave} />
            : (
              <div className="space-y-4">
                {'unit' in item ? <PendingUnit unit={item.unit} onDone={next} /> : <PendingHome home={item.home} onDone={next} />}
                <Button variant="ghost" onClick={leave}>{t('registry:queue.toList')}</Button>
              </div>
            )
        )}
      </ReviewQueue>
      {listOpen && (
        <div className="space-y-3 border-t pt-4">
          <Fold title={t('registry:address.buildingHomes')}><BuildingUnits /></Fold>
          <Fold title={t('registry:address.refused')}><RejectedAddressesPanel onUpdate={reload} /></Fold>
        </div>
      )}
    </div>
  );
};

/** Something looked up now and then, out of the way until it is opened */
export const Fold = ({ title, children }: { title: string; children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded-lg border bg-card" onToggle={(e) => { if (e.currentTarget === e.target && e.currentTarget.open) setOpen(true); }}>
      <summary className="cursor-pointer p-3 text-sm font-medium">{title}</summary>
      {open && <div className="p-3 pt-0">{children}</div>}
    </details>
  );
};

const placeOf = (r: { building?: string | null; street: string | null; neighbourhood?: string | null; landmark?: string | null }) =>
  [r.building, formatPlace(r)].filter(Boolean).join(', ');

interface AddressReviewProps {
  request: AddressRequestRow;
  onChanged: () => void;
  onDone: () => void;
  onLeave: () => void;
}

const AddressReview = ({ request, onChanged, onDone, onLeave }: AddressReviewProps) => {
  const { t } = useTranslation('registry');
  return (
    <div className="space-y-4">
      <h3 className="break-words text-lg font-semibold">
        {isOrganization(request) ? organizationOf(request).organization_name || t('address.noName') : placeOf(request)}
      </h3>
      <Steps onLeave={onLeave} leaveLabel={t('queue.toList')} steps={[
        { title: t('address.steps.place'), content: <PlaceStep request={request} onChecked={onChanged} /> },
        { title: t('address.steps.proof'), content: <ProofStep request={request} /> },
        { title: t('address.steps.decide'), content: <DecideStep request={request} onDone={onDone} /> },
      ]} />
    </div>
  );
};

/** Registered addresses close to a place, for staff. Shared with the field agent's capture */
export const useNearby = (place: { latitude: number | null; longitude: number | null; street: string | null; city: string; region: string; country: string }) =>
  useQuery({
    queryKey: ['nearby-addresses', place.latitude, place.longitude, place.street, place.city],
    enabled: place.latitude !== null && place.longitude !== null,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('check_address_duplicates', {
        p_latitude: place.latitude!, p_longitude: place.longitude!, p_street: place.street ?? '', p_city: place.city, p_region: place.region, p_country: place.country,
      });
      if (error) throw error;
      const found = data as unknown as DuplicateAnalysis | null;
      const all = [...(found?.coordinate_duplicates?.matches ?? []), ...(found?.address_duplicates?.matches ?? [])];
      return [...new Map(all.map((m) => [m.id, m])).values()];
    },
  });

export const NearbyList = ({ nearby }: { nearby: DuplicateMatch[] }) => {
  const { t } = useTranslation('registry');
  return (
    <div className="space-y-2 rounded-md border border-warning/40 bg-warning/10 p-3" data-testid="nearby">
      <p className="text-sm font-medium">{t('address.nearby', { count: nearby.length })}</p>
      <ul className="space-y-1 text-sm">
        {nearby.slice(0, 5).map((m) => (
          <li key={m.id} className="break-words">
            {formatPlace(m)} · <span className="break-all font-mono text-xs">{m.uac}</span>{m.distance_meters !== undefined && ` · ${Math.round(m.distance_meters)} m`}
          </li>
        ))}
      </ul>
    </div>
  );
};

const PlaceStep = ({ request, onChecked }: { request: AddressRequestRow; onChecked: () => void }) => {
  const { t } = useTranslation(['registry', 'address']);
  const [map, setMap] = useState(false);
  const [checking, setChecking] = useState(false);
  const check = readAddressCheck(request.auto_verification_analysis);
  const [found, setFound] = useState(check);
  const nearby = useNearby(request).data ?? [];
  const asked = useRef(false);

  // Checked by itself the first time someone opens it
  useEffect(() => {
    if (check || asked.current) return;
    asked.current = true;
    setChecking(true);
    supabase.functions.invoke('auto-verify-address', { body: { requestId: request.id, mode: 'single' } })
      .then(({ data, error }) => {
        if (error) console.error('Request not checked:', error);
        const result = readAddressCheck(data?.check);
        if (result) { setFound(result); onChecked(); }
      })
      .finally(() => setChecking(false));
  }, [check, request.id, onChecked]);

  const hasPoint = request.latitude !== null && request.longitude !== null;
  return (
    <>
      <div className="space-y-1">
        <p className="break-words">{placeOf(request)}, {request.city}, {request.region}</p>
        {request.requested_unit && <p className="font-medium">{formatUnit(request.requested_unit, t)}</p>}
        {request.requested_building_uac && <p className="text-sm text-muted-foreground">{t('registry:address.inBuilding')} <span className="break-all font-mono">{request.requested_building_uac}</span></p>}
        {!isOrganization(request) && <p className="text-sm text-muted-foreground">{t(`address:buildingTypes.${request.address_type}`, { defaultValue: request.address_type })}</p>}
        {request.description && <p className="text-sm">{request.description}</p>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {hasPoint
          ? <PlaceMap className="h-56 rounded-md border" place={{ lat: request.latitude!, lng: request.longitude!, title: placeOf(request) }} />
          : <p className="flex h-24 items-center justify-center rounded-md border p-3 text-sm text-muted-foreground">{t('registry:address.noPosition')}</p>}
        {request.photo_url?.startsWith('https://')
          ? <a href={request.photo_url} target="_blank" rel="noopener noreferrer"><img src={request.photo_url} alt={t('address:photo')} className="h-56 w-full rounded-md border object-cover" /></a>
          : <p className="flex h-24 items-center justify-center rounded-md border p-3 text-sm text-muted-foreground md:h-56">{t('registry:address.noPhoto')}</p>}
      </div>
      {hasPoint && <Button variant="outline" size="sm" onClick={() => setMap(true)}>{t('address:viewOnMap')}</Button>}
      {nearby.length > 0 && <NearbyList nearby={nearby} />}
      {found ? <AddressCheckResult check={found} /> : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {checking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{checking ? t('registry:address.checking') : t('registry:address.notChecked')}
        </p>
      )}
      {map && hasPoint && (
        <AddressMapDialog isOpen onClose={() => setMap(false)}
          address={{ ...request, latitude: request.latitude!, longitude: request.longitude!, building: request.building ?? undefined }} />
      )}
    </>
  );
};

const ProofStep = ({ request }: { request: AddressRequestRow }) => {
  const { t } = useTranslation(['registry', 'address', 'business']);
  const organization = isOrganization(request);
  const org = organizationOf(request);
  const facts: [string, string | number | undefined][] = [
    ['business:approval.category', org.business_category && t(`business:categories.${org.business_category.toUpperCase()}`, { defaultValue: org.business_category })],
    ['business:approval.registrationNumber', org.business_registration_number],
    ['business:approval.taxId', org.tax_identification_number],
    ['registry:address.phone', org.primary_contact_phone],
    ['registry:address.email', org.primary_contact_email],
  ];
  return (
    <>
      {organization && (
        <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {facts.filter(([, value]) => value).map(([label, value]) => (
            <div key={label} className="contents"><dt className="text-muted-foreground">{t(label)}</dt><dd className="break-words">{value}</dd></div>
          ))}
        </dl>
      )}
      {request.justification && (
        <div className="rounded-md bg-muted p-3 text-sm">
          <p className="font-medium">{t('registry:address.why')}</p>
          <p className="break-words">{request.claimant_type === 'field_agent' ? t('registry:address.fromAgent') : request.justification}</p>
        </div>
      )}
      <RequestDocument request={request}
        check={t(organization ? (isInstitution(org.business_category) ? 'address:proof.checkInstitution' : 'address:proof.checkBusiness') : 'address:proof.checkOwner')} />
    </>
  );
};

const DecideStep = ({ request, onDone }: { request: AddressRequestRow; onDone: () => void }) => {
  const { t } = useTranslation(['registry', 'address', 'business']);
  const texts = useTexts();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'choose' | 'correct' | 'refuse'>('choose');
  const [nearby, setNearby] = useState<DuplicateAnalysis | null>(null);
  const org = organizationOf(request);
  const incomplete = isOrganization(request) && (!org.organization_name?.trim() || !org.business_category?.trim());

  const attempt = async (work: () => Promise<string | null>, failure: string) => {
    setBusy(true);
    try {
      const done = await work();
      if (done) { toast.success(done); onDone(); }
    } catch (error) {
      console.error('Request not decided:', error);
      toast.error(failure);
    } finally {
      setBusy(false);
    }
  };

  const asUnit = async (uac: string, unit: string | null) => {
    const { error } = await supabase.rpc('approve_request_as_unit', { p_request_id: request.id, p_uac: uac, p_unit: unit as string });
    if (error) throw error;
    return t('address:units.approvedAsUnit');
  };

  const approve = (ignoreNearby = false, corrected?: PlaceValues) => attempt(async () => {
    if (corrected) {
      const { error } = await supabase.from('address_requests').update(corrected).eq('id', request.id);
      if (error) throw error;
    }
    // It said which registered building it is in
    if (request.requested_building_uac && isOrganization(request)) return asUnit(request.requested_building_uac, request.requested_unit);
    const result = await approveRequest(request, ignoreNearby);
    if (result.outcome === 'approved') return t('registry:address.approved');
    setMode('choose');
    setNearby(result.analysis);
    return null;
  }, t('registry:address.approveFailed'));

  const refuse = (reason: string) => attempt(async () => {
    const { error } = await supabase.rpc('reject_address_request_with_feedback', { p_request_id: request.id, p_rejection_reason: reason });
    if (error) throw error;
    return t('registry:address.refusedDone');
  }, t('registry:address.refuseFailed'));

  if (mode === 'correct') {
    return (
      <PlaceForm position action={t('registry:address.saveAndApprove')} busy={busy} value={request}
        onSave={(value) => void approve(false, value)} onCancel={() => setMode('choose')} />
    );
  }
  if (mode === 'refuse') {
    return (
      <ReasonForm title={t('registry:address.refuseWhy')} reasons={texts('address.refuseReasons')} action={t('registry:address.refuseSend')} destructive
        busy={busy} onSend={refuse} onCancel={() => setMode('choose')} />
    );
  }
  return (
    <>
      {incomplete && <p role="alert" className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">{t('business:approval.incompleteMetadataMessage')}</p>}
      <div className="grid gap-2">
        <Button size="lg" disabled={busy || incomplete} onClick={() => void approve()}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{t('registry:address.approve')}
        </Button>
        {!isOrganization(request) && <Button size="lg" variant="outline" disabled={busy} onClick={() => setMode('correct')}>{t('registry:address.correct')}</Button>}
        <Button size="lg" variant="outline" className="text-destructive" disabled={busy} onClick={() => setMode('refuse')}>{t('registry:address.refuse')}</Button>
      </div>
      <FieldVisitPanel request={request} onChanged={onDone} />
      {nearby && (
        <DuplicateAddressDialog isOpen onClose={() => setNearby(null)} duplicateAnalysis={nearby} requestedUnit={request.requested_unit}
          onProceedAnyway={() => { setNearby(null); void approve(true); }}
          onApproveAsUnit={(uac, unit) => { setNearby(null); void attempt(() => asUnit(uac, unit), t('registry:address.approveFailed')); }}
          onRejectAsDuplicate={() => { setNearby(null); setMode('refuse'); }}
          actionLabel={t('address:duplicates.proceedAnyway')}
          requestCoordinates={request.latitude !== null && request.longitude !== null ? { lat: request.latitude, lng: request.longitude } : undefined} />
      )}
    </>
  );
};
