// Corrections a registrar makes to registered addresses: two codes for one
// place, and addresses with something missing. Two addresses become one in a
// single step in the database (merge_addresses, migration 20270118120000), which
// moves the people, homes, mail and businesses first. An address in use cannot
// be deleted at all.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { AddressMapDialog } from '@/components/AddressMapDialog';
import { ReasonForm, useTexts } from '@/components/review/ReviewSteps';
import { ReviewQueue } from '@/components/review/ReviewQueue';
import { PlaceForm, type PlaceValues } from './PlaceForm';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPlace } from '@/lib/addressPlace';
import { reviewScopeFilter, useReviewScope } from '@/lib/reviewScope';

interface Uses { people: number; homes: number; businesses: number; parcels: number }
interface Registered {
  id: string; uac: string; street: string | null; neighbourhood: string | null; landmark: string | null; building: string | null;
  city: string; region: string; country: string; latitude: number; longitude: number; address_type: string; description: string | null;
  photo_url: string | null; verified: boolean; public: boolean; created_at: string; uses: Uses;
}

export const AddressCorrections = () => {
  const { t } = useTranslation('registry');
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('corrections.intro')}</p>
      <Tabs defaultValue="twice">
        <TabsList>
          <TabsTrigger value="twice">{t('corrections.twice')}</TabsTrigger>
          <TabsTrigger value="incomplete">{t('corrections.incomplete')}</TabsTrigger>
        </TabsList>
        <TabsContent value="twice" className="pt-2"><SamePlace /></TabsContent>
        <TabsContent value="incomplete" className="pt-2"><Incomplete /></TabsContent>
      </Tabs>
    </div>
  );
};

const usesText = (uses: Uses, t: (key: string, o?: Record<string, unknown>) => string) => {
  const parts = (['people', 'homes', 'businesses', 'parcels'] as const).filter((k) => uses[k] > 0).map((k) => t(`corrections.uses.${k}`, { count: uses[k] }));
  return parts.length ? parts.join(' · ') : t('corrections.uses.none');
};

const SamePlace = () => {
  const { t, i18n } = useTranslation(['registry', 'address']);
  const queryClient = useQueryClient();
  const [keep, setKeep] = useState<Registered | null>(null);
  const [busy, setBusy] = useState(false);
  const [onMap, setOnMap] = useState<Registered | null>(null);
  const { data, isError, refetch } = useQuery({
    queryKey: ['possible-duplicates'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('possible_duplicate_addresses');
      if (error) throw error;
      return (data ?? []).map((p) => ({ metres: Number(p.metres), both: [p.first, p.second] as unknown as [Registered, Registered] }));
    },
  });
  if (isError) {
    return <div role="alert" className="space-y-3 py-8 text-center"><p>{t('registry:queue.failed')}</p><Button variant="outline" onClick={() => refetch()}>{t('registry:queue.retry')}</Button></div>;
  }
  if (!data) return <Loader2 className="mx-auto my-12 h-8 w-8 animate-spin text-muted-foreground" />;
  const pair = data[0];
  if (!pair) {
    return <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground"><CheckCircle2 className="h-10 w-10" aria-hidden="true" /><p>{t('registry:corrections.noPairs')}</p></div>;
  }
  const other = keep && pair.both.find((a) => a.id !== keep.id);

  const run = async (work: PromiseLike<{ error: unknown }>, done: string) => {
    setBusy(true);
    const { error } = await work;
    setBusy(false);
    setKeep(null);
    if (error) {
      console.error('Correction not saved:', error);
      toast.error(t('registry:corrections.failed'));
    } else toast.success(done);
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['incomplete-addresses'] });
  };

  return (
    <div className="space-y-4" data-testid="same-place">
      <div>
        <h3 className="text-lg font-semibold">{t('registry:corrections.question')}</h3>
        <p className="text-sm text-muted-foreground">{t('registry:corrections.distance', { metres: Math.round(pair.metres) })} · {t('registry:corrections.pairs', { count: data.length })}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {pair.both.map((a) => (
          <Card key={a.id}>
            <CardContent className="space-y-3 p-4">
              <p className="break-all font-mono text-sm font-medium">{a.uac}</p>
              {a.photo_url?.startsWith('https://') && <img src={a.photo_url} alt={t('address:photo')} className="h-40 w-full rounded-md object-cover" />}
              <p className="break-words">{[a.building, formatPlace(a)].filter(Boolean).join(', ')}</p>
              <p className="text-sm text-muted-foreground">{a.city}, {a.region} · {t(`address:buildingTypes.${a.address_type}`, { defaultValue: a.address_type })}</p>
              {a.description && <p className="text-sm">{a.description}</p>}
              <p className="text-sm font-medium">{usesText(a.uses, t)}</p>
              <p className="text-xs text-muted-foreground">{t('registry:corrections.registered', { date: new Date(a.created_at).toLocaleDateString(i18n.language) })}{!a.verified && ` · ${t('registry:corrections.unverified')}`}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setOnMap(a)}>{t('address:viewOnMap')}</Button>
                <Button size="sm" disabled={busy || !a.verified} onClick={() => setKeep(a)}>{t('registry:corrections.keep')}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Button variant="outline" className="w-full sm:w-auto" disabled={busy}
        onClick={() => run(supabase.rpc('addresses_are_different', { p_first: pair.both[0].id, p_second: pair.both[1].id }), t('registry:corrections.differentSaved'))}>
        {t('registry:corrections.different')}
      </Button>
      {onMap && <AddressMapDialog isOpen onClose={() => setOnMap(null)} address={{ ...onMap, building: onMap.building ?? undefined }} />}
      <AlertDialog open={!!keep} onOpenChange={(o) => { if (!o && !busy) setKeep(null); }}>
        <AlertDialogContent>
          {keep && other && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('registry:corrections.confirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-2">
                    <p>{t('registry:corrections.confirmKeep', { uac: keep.uac })}</p>
                    <p>{t('registry:corrections.confirmMove', { uac: other.uac, uses: usesText(other.uses, t) })}</p>
                    <p>{t('registry:corrections.confirmOld')}</p>
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy}>{t('registry:steps.cancel')}</AlertDialogCancel>
                <AlertDialogAction disabled={busy} onClick={(e) => {
                  e.preventDefault();
                  void run(supabase.rpc('merge_addresses', { p_keep: keep.id, p_remove: other.id }), t('registry:corrections.merged'));
                }}>{t('registry:corrections.confirm')}</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const Incomplete = () => {
  const { t } = useTranslation('registry');
  const { scope, ready } = useReviewScope();
  const filter = reviewScopeFilter(scope);
  const { data, isError, refetch } = useQuery({
    queryKey: ['incomplete-addresses', filter],
    enabled: ready,
    queryFn: async () => {
      let query = supabase.from('addresses').select('*').lt('completeness_score', 85);
      if (filter) query = query.or(filter);
      const { data, error } = await query.order('completeness_score', { ascending: true }).limit(300);
      if (error) throw error;
      return (data ?? []) as unknown as Registered[];
    },
  });
  const items = data?.map((a) => ({
    id: a.id, title: [a.building, formatPlace(a)].filter(Boolean).join(', ') || a.uac, detail: `${a.city} · ${missing(a).map((m) => t(`corrections.missing.${m}`)).join(', ')}`,
    since: a.created_at, address: a,
  }));
  return (
    <ReviewQueue param="address" items={items} failed={isError} onRetry={refetch} empty={t('corrections.noIncomplete')}>
      {(item, { next, leave }) => <CompleteAddress address={item.address} onDone={next} onLeave={leave} />}
    </ReviewQueue>
  );
};

const missing = (a: Registered) => [
  !a.street && !a.landmark && 'place', !a.building && 'building', !a.description && 'description', !a.photo_url && 'photo',
].filter(Boolean) as string[];

const CompleteAddress = ({ address, onDone, onLeave }: { address: Registered; onDone: () => void; onLeave: () => void }) => {
  const { t } = useTranslation(['registry', 'address']);
  const texts = useTexts();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const save = async (value: PlaceValues) => {
    setBusy(true);
    const { latitude: _lat, longitude: _lng, ...place } = value;
    // Asks for the row back: the database changes nothing, without an error, outside the registrar's area
    const { data, error } = await supabase.from('addresses').update({ ...place, description: place.description ?? null }).eq('id', address.id).select('id');
    setBusy(false);
    if (error || !data?.length) {
      console.error('Address not corrected:', error);
      toast.error(t('registry:corrections.failed'));
      return;
    }
    toast.success(t('registry:corrections.saved'));
    onDone();
  };
  const remove = async (reason: string) => {
    setBusy(true);
    const { error } = await supabase.rpc('delete_unused_address', { p_id: address.id, p_reason: reason });
    setBusy(false);
    if (error) {
      toast.error(error.code === '55006' ? t('registry:corrections.inUse') : t('registry:corrections.failed'));
      return;
    }
    toast.success(t('registry:corrections.deleted'));
    onDone();
  };

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <p className="break-all font-mono text-sm">{address.uac}</p>
        <div className="flex flex-wrap gap-2">{missing(address).map((m) => <Badge key={m} variant="outline">{t(`registry:corrections.missing.${m}`)}</Badge>)}</div>
        {deleting ? (
          <ReasonForm title={t('registry:corrections.deleteWhy')} reasons={texts('corrections.deleteReasons')} action={t('registry:corrections.delete')} destructive
            busy={busy} onSend={remove} onCancel={() => setDeleting(false)} />
        ) : (
          <>
            <PlaceForm value={address} action={t('registry:corrections.save')} busy={busy} onSave={save} onCancel={onLeave} />
            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleting(true)}>{t('registry:corrections.mistake')}</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};
