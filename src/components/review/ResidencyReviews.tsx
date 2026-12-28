// Residency and ownership requests, for verifiers and registrars: the oldest
// first, one at a time, in three steps: who and where, the document, the
// decision. A refusal always says why, and a visit reaches the field agents of
// the area (migration 20270118120000).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { FieldVisitPanel } from '@/components/FieldVisitPanel';
import { PlaceMap } from '@/components/PlaceMap';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { formatPlace } from '@/lib/addressPlace';
import { openHomeFile } from '@/lib/homeFiles';
import { loadResidencyRequests, openResidencyDocument, type ResidencyRequest } from '@/lib/residencyReview';
import { formatUnit } from '@/lib/units';
import { ReviewQueue, type QueueItem } from './ReviewQueue';
import { ReasonForm, Steps, useTexts } from './ReviewSteps';

type Item = QueueItem & { request: ResidencyRequest };

export const ResidencyReviews = () => {
  const { t } = useTranslation(['registry', 'admin', 'address']);
  const { data, isError, refetch } = useQuery({ queryKey: ['residency-reviews'], queryFn: loadResidencyRequests });
  const items = data?.map((r): Item => ({
    id: r.id, since: r.created_at, request: r,
    title: r.name ?? t('registry:residency.noName'),
    detail: [typeName(r, t), r.place && formatPlace(r.place), r.place?.city].filter(Boolean).join(' · '),
    note: r.visit?.status === 'requested' ? { text: t('registry:queue.visitAsked'), tone: 'waiting' }
      : r.visit?.status === 'done' ? { text: t('registry:queue.visitDone'), tone: 'ready' }
        // Put aside with one of the statuses there used to be
        : r.status !== 'pending' ? { text: t('registry:residency.started'), tone: 'plain' } : undefined,
  }));
  return (
    <ReviewQueue param="verification" items={items} failed={isError} onRetry={refetch} empty={t('registry:residency.none')}>
      {({ request }, { next, leave }) => (
        <div className="space-y-4">
          <h3 className="break-words text-lg font-semibold">{request.name ?? t('registry:residency.noName')}</h3>
          <Steps onLeave={leave} leaveLabel={t('registry:queue.toList')} steps={[
            { title: t('registry:residency.steps.who'), content: <WhoStep request={request} /> },
            { title: t('registry:residency.steps.document'), content: <DocumentStep request={request} /> },
            { title: t('registry:residency.steps.decide'), content: <DecideStep request={request} onDone={next} /> },
          ]} />
        </div>
      )}
    </ReviewQueue>
  );
};

type T = (key: string, options?: Record<string, unknown>) => string;
const words = (value: string) => value.replace(/_/g, ' ');
const typeName = (r: ResidencyRequest, t: T) => t(`registry:residency.type.${r.verification_type}`, { defaultValue: words(r.verification_type) });

const WhoStep = ({ request: r }: { request: ResidencyRequest }) => {
  const { t } = useTranslation(['registry', 'admin', 'address']);
  const { place } = r;
  return (
    <>
      <div className="space-y-1">
        <p>{t('registry:residency.says', { what: typeName(r, t), as: t(`registry:residency.as.${r.claimant_relationship}`, { defaultValue: words(r.claimant_relationship) }) })}</p>
        {r.email && <p className="break-all text-sm text-muted-foreground">{r.email}</p>}
      </div>
      {place ? (
        <>
          <div className="space-y-1">
            {place.unit && <p className="font-medium">{formatUnit(place.unit, t)}</p>}
            <p className="break-words">{[place.building, formatPlace(place), place.city, place.region].filter(Boolean).join(', ')}</p>
            {place.uac && <p className="break-all font-mono text-sm">{place.uac}</p>}
          </div>
          {place.latitude !== null && place.longitude !== null && (
            <PlaceMap className="h-56 rounded-md border" place={{ lat: place.latitude, lng: place.longitude, title: formatPlace(place) }} />
          )}
        </>
      ) : <p className="rounded-md border p-3 text-sm text-muted-foreground">{t('registry:residency.noPlace')}</p>}
    </>
  );
};

const DocumentStep = ({ request: r }: { request: ResidencyRequest }) => {
  const { t } = useTranslation(['registry', 'admin', 'address']);
  const open = () => openResidencyDocument(r.primary_document_url!).catch((error) => {
    console.error('Document not opened:', error);
    toast.error(t('registry:residency.documentFailed'));
  });
  return (
    <>
      <div className="space-y-2 rounded-md border p-3">
        <p className="font-medium">{t(`admin:documentType.${r.primary_document_type}`, { defaultValue: words(r.primary_document_type) })}</p>
        {r.primary_document_url
          ? <Button variant="outline" onClick={open}><FileText className="mr-2 h-4 w-4" aria-hidden="true" />{t('address:units.document.open')}</Button>
          : <p className="text-sm text-muted-foreground">{t('registry:residency.noDocument')}</p>}
      </div>
      <div className="rounded-md bg-muted p-3 text-sm">
        <p className="font-medium">{t('address:units.checksTitle')}</p>
        <ul className="list-disc space-y-1 pl-5">
          {['name', 'address', 'date'].map((check) => <li key={check}>{t(`registry:residency.checks.${check}`)}</li>)}
        </ul>
      </div>
      {r.verification_notes && (
        <div className="rounded-md border p-3 text-sm">
          <p className="font-medium">{t('registry:residency.lastNote')}</p>
          <p className="whitespace-pre-wrap break-words">{r.verification_notes}</p>
        </div>
      )}
    </>
  );
};

const DecideStep = ({ request: r, onDone }: { request: ResidencyRequest; onDone: () => void }) => {
  const { t } = useTranslation(['registry', 'address']);
  const { user } = useAuth();
  const texts = useTexts();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'choose' | 'document' | 'refuse'>('choose');
  const visitPhoto = r.visit?.photo_path;

  const decide = async (status: 'approved' | 'rejected' | 'requires_additional_documents', notes: string | null) => {
    setBusy(true);
    // Asks for the row back: outside the reviewer's area nothing changes, without an error
    const { data, error } = await supabase.from('residency_ownership_verifications')
      .update({ status, verification_notes: notes, verified_by: user?.id, verified_at: new Date().toISOString() }).eq('id', r.id).select('id');
    setBusy(false);
    if (error || !data?.length) {
      console.error('Residency request not decided:', error);
      toast.error(t('registry:residency.decideFailed'));
      return;
    }
    toast.success(t(`registry:residency.done.${status}`));
    onDone();
  };

  if (mode !== 'choose') {
    const refusing = mode === 'refuse';
    return (
      <ReasonForm key={mode} destructive={refusing} busy={busy} onCancel={() => setMode('choose')}
        title={t(refusing ? 'registry:residency.refuseWhy' : 'registry:residency.documentWhat')}
        reasons={texts(refusing ? 'residency.refuseReasons' : 'residency.documentReasons')}
        action={t(refusing ? 'registry:address.refuseSend' : 'registry:residency.documentSend')}
        onSend={(reason) => void decide(refusing ? 'rejected' : 'requires_additional_documents', reason)} />
    );
  }
  return (
    <>
      <div className="grid gap-2">
        <Button size="lg" disabled={busy} onClick={() => void decide('approved', null)}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{t('registry:address.approve')}
        </Button>
        <Button size="lg" variant="outline" disabled={busy} onClick={() => setMode('document')}>{t('registry:residency.askDocument')}</Button>
        <Button size="lg" variant="outline" className="text-destructive" disabled={busy} onClick={() => setMode('refuse')}>{t('registry:address.refuse')}</Button>
      </div>
      {r.place && (
        <FieldVisitPanel onChanged={onDone}
          request={{
            id: r.id, latitude: r.place.latitude, longitude: r.place.longitude,
            field_visit_status: r.visit?.status, field_visit_requested_at: r.visit?.requested_at, field_visit_question: r.visit?.question,
            field_visit_at: r.visit?.visited_at, field_visit_result: r.visit?.result, field_visit_report: r.visit?.report,
            field_visit_latitude: r.visit?.latitude, field_visit_longitude: r.visit?.longitude,
          }}
          send={(question) => supabase.rpc('request_residency_visit', { p_verification_id: r.id, p_question: question })}
          openPhoto={visitPhoto ? () => void openHomeFile(visitPhoto).catch(() => toast.error(t('address:units.document.openFailed'))) : undefined} />
      )}
    </>
  );
};
