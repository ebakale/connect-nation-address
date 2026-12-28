// The field agent's page: the visits asked for in their area, the way to a new
// address, and what became of the addresses they sent.
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { BuildingUnits } from '@/components/AddressUnits';
import { Fold } from '@/components/review/AddressReviews';
import { ReviewQueue, type QueueItem } from '@/components/review/ReviewQueue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { formatPlace } from '@/lib/addressPlace';
import { formatUnit } from '@/lib/units';
import { useWorkRoles } from '@/lib/workRoles';
import { VisitSteps, type VisitRequest } from './VisitSteps';

const COLUMNS = 'id, street, neighbourhood, landmark, building, city, region, latitude, longitude, photo_url, field_visit_question, field_visit_requested_at';

export const FieldRound = () => {
  const { t } = useTranslation(['registry', 'dashboard', 'address']);
  const { user } = useAuth();
  const { fieldVisits } = useWorkRoles();
  const visiting = !!useSearchParams()[0].get('request');
  const { data, isError, refetch } = useQuery({
    queryKey: ['field-visits', user?.id],
    enabled: !!user && fieldVisits,
    queryFn: async () => {
      // The database gives an agent only the visits of their area
      const [requests, homes] = await Promise.all([
        supabase.from('address_requests').select(COLUMNS).eq('field_visit_status', 'requested').order('field_visit_requested_at', { ascending: true }),
        supabase.rpc('home_visits_for_agent'),
      ]);
      if (requests.error) throw requests.error;
      if (homes.error) throw homes.error;
      const toHomes = (homes.data ?? []).map(({ uac, unit, people, question, requested_at, ...place }): VisitRequest => ({
        ...place, photo_url: null, field_visit_question: question, field_visit_requested_at: requested_at, home: { uac, unit, people },
      }));
      return [...((requests.data ?? []) as VisitRequest[]), ...toHomes]
        .sort((a, b) => (a.field_visit_requested_at ?? '').localeCompare(b.field_visit_requested_at ?? ''));
    },
  });

  if (!fieldVisits) return <p className="py-10 text-center text-muted-foreground">{t('dashboard:fieldVisits.notForYou')}</p>;

  const items = data?.map((v): QueueItem & { visit: VisitRequest } => ({
    id: v.id, visit: v, since: v.field_visit_requested_at ?? new Date().toISOString(),
    title: [v.home?.unit && formatUnit(v.home.unit, t), formatPlace(v)].filter(Boolean).join(' · '),
    detail: [v.city, v.field_visit_question].filter(Boolean).join(' · '),
  }));
  return (
    <div className="space-y-6">
      {!visiting && (
        <Button asChild size="lg" className="h-14 w-full text-base">
          <Link to="/dashboard?view=capture-address"><Plus className="mr-2 h-5 w-5" aria-hidden="true" />{t('registry:round.newAddress')}</Link>
        </Button>
      )}
      <section className="space-y-3">
        {!visiting && <h3 className="text-lg font-semibold">{t('registry:round.visits')}</h3>}
        <ReviewQueue param="request" items={items} failed={isError} onRetry={refetch} empty={t('registry:round.noVisits')}>
          {({ visit }, { next, leave }) => <VisitSteps request={visit} onDone={next} onLeave={leave} />}
        </ReviewQueue>
      </section>
      {!visiting && (
        <>
          <Sent />
          <Button asChild variant="outline" className="w-full"><Link to="/dashboard?view=field-map"><MapPin className="mr-2 h-4 w-4" aria-hidden="true" />{t('registry:round.map')}</Link></Button>
          <Fold title={t('registry:address.buildingHomes')}><BuildingUnits /></Fold>
        </>
      )}
    </div>
  );
};

/** The last addresses the agent sent, and what the reviewer decided */
const Sent = () => {
  const { t, i18n } = useTranslation('registry');
  const { user } = useAuth();
  const { data, isError } = useQuery({
    queryKey: ['my-captures', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('address_requests')
        .select('id, street, neighbourhood, landmark, building, city, status, created_at, rejection_reason, rejection_notes')
        .eq('requester_id', user!.id).eq('claimant_type', 'field_agent').order('created_at', { ascending: false }).limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });
  return (
    <section className="space-y-3" data-testid="my-captures">
      <h3 className="text-lg font-semibold">{t('round.sent')}</h3>
      {isError && <p role="alert" className="text-sm text-destructive">{t('queue.failed')}</p>}
      {!data && !isError && <Skeleton className="h-24 w-full" />}
      {data?.length === 0 && <p className="text-sm text-muted-foreground">{t('round.noneSent')}</p>}
      {!!data?.length && (
        <ul className="divide-y rounded-lg border bg-card">
          {data.map((r) => {
            const status = ['approved', 'rejected'].includes(r.status) ? r.status : 'pending';
            return (
              <li key={r.id} className="space-y-1 p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words font-medium">{[r.building, formatPlace(r)].filter(Boolean).join(', ')}</p>
                  <Badge className="shrink-0" variant={status === 'approved' ? 'success' : status === 'rejected' ? 'destructive' : 'outline'}>{t(`round.status.${status}`)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{r.city} · {new Date(r.created_at).toLocaleDateString(i18n.language)}</p>
                {status === 'rejected' && r.rejection_reason && (
                  <p className="break-words text-sm">{t('round.why', { reason: [r.rejection_reason, r.rejection_notes].filter(Boolean).join('. ') })}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
