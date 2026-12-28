// Every registered address of the registrar's area, newest first, so one just
// approved is at the top; and which of them anyone can find. Shops, offices and public buildings may be
// published; homes stay private (set_address_public, migration 20270118120000).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Globe, Home, Loader2, Lock, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { AddressMapDialog } from '@/components/AddressMapDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPlace } from '@/lib/addressPlace';
import { reviewScopeFilter, useReviewScope } from '@/lib/reviewScope';

const LIMIT = 100;
const LISTS = ['all', 'private', 'public'] as const;
const isHome = (type: string) => type === 'residential' || type === 'mixed';

export const AddressPublishing = () => {
  const { t } = useTranslation('registry');
  const [search, setSearch] = useState('');
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('publishing.intro')}</p>
      <Input className="h-11 max-w-md" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('publishing.search')} aria-label={t('publishing.search')} />
      <Tabs defaultValue="all">
        <TabsList>
          {LISTS.map((list) => <TabsTrigger key={list} value={list}>{t(`publishing.${list}`)}</TabsTrigger>)}
        </TabsList>
        {LISTS.map((list) => <TabsContent key={list} value={list}><AddressList list={list} search={search} /></TabsContent>)}
      </Tabs>
    </div>
  );
};

const AddressList = ({ list, search }: { list: typeof LISTS[number]; search: string }) => {
  const { t, i18n } = useTranslation(['registry', 'address']);
  const { scope, ready } = useReviewScope();
  const filter = reviewScopeFilter(scope);
  const [busy, setBusy] = useState<string | null>(null);
  const [onMap, setOnMap] = useState<string | null>(null);
  // Letters, numbers, spaces and dashes only: the text goes into a filter
  const words = search.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim();
  const { data, isError, refetch } = useQuery({
    queryKey: ['publishing', list, filter, words],
    enabled: ready,
    queryFn: async () => {
      let query = supabase.from('addresses').select('id, uac, street, neighbourhood, landmark, building, city, region, country, address_type, public, latitude, longitude, created_at')
        .eq('verified', true);
      if (list !== 'all') query = query.eq('public', list === 'public');
      // What could be published: homes never are
      if (list === 'private') query = query.not('address_type', 'in', '(residential,mixed)');
      if (filter) query = query.or(filter);
      if (words) query = query.or(['uac', 'street', 'landmark', 'building', 'city'].map((c) => `${c}.ilike."%${words}%"`).join(','));
      const { data, error } = await query.order('created_at', { ascending: false }).limit(LIMIT);
      if (error) throw error;
      return data ?? [];
    },
  });

  const change = async (id: string, published: boolean) => {
    setBusy(id);
    const { error } = await supabase.rpc('set_address_public', { p_id: id, p_public: !published });
    if (error) {
      console.error('Address not published or withdrawn:', error);
      toast.error(t('registry:publishing.failed'));
    } else {
      toast.success(published ? t('registry:publishing.withdrawn') : t('registry:publishing.published'));
      await refetch();
    }
    setBusy(null);
  };

  if (isError) return <p role="alert" className="py-8 text-center text-destructive">{t('registry:queue.failed')}</p>;
  if (!data) return <Loader2 className="mx-auto my-12 h-8 w-8 animate-spin text-muted-foreground" />;
  const shown = data.find((a) => a.id === onMap);
  if (!data.length) return <p className="py-8 text-center text-muted-foreground">{words ? t('registry:publishing.notFound') : t(`registry:publishing.none.${list}`)}</p>;
  return (
    <>
      <ul className="divide-y rounded-lg border bg-card" data-testid="publishing-list">
        {data.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="break-words font-medium">{[a.building, formatPlace(a)].filter(Boolean).join(', ')}</p>
              <p className="break-words text-sm text-muted-foreground">{a.city} · {t(`address:buildingTypes.${a.address_type}`, { defaultValue: t(`address:addressTypes.${a.address_type}`, { defaultValue: a.address_type }) })} · {t('registry:publishing.since', { date: new Date(a.created_at).toLocaleDateString(i18n.language) })}</p>
              <p className="break-all font-mono text-xs">{a.uac}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setOnMap(a.id)}><MapPin className="mr-2 h-4 w-4" aria-hidden="true" />{t('registry:publishing.map')}</Button>
            {/* A home public by mistake can still be withdrawn */}
            {isHome(a.address_type) && !a.public
              ? <span className="flex items-center gap-2 text-sm text-muted-foreground"><Home className="h-4 w-4" aria-hidden="true" />{t('registry:publishing.home')}</span>
              : (
                <Button size="sm" variant={a.public ? 'outline' : 'default'} disabled={busy !== null} onClick={() => change(a.id, a.public)}>
                  {busy === a.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : a.public ? <Lock className="mr-2 h-4 w-4" aria-hidden="true" /> : <Globe className="mr-2 h-4 w-4" aria-hidden="true" />}
                  {a.public ? t('registry:publishing.withdraw') : t('registry:publishing.publish')}
                </Button>
              )}
          </li>
        ))}
      </ul>
      {shown && <AddressMapDialog isOpen onClose={() => setOnMap(null)} address={{ ...shown, building: shown.building ?? undefined }} />}
      {data.length === LIMIT && <p className="mt-2 text-sm text-muted-foreground">{t('registry:publishing.limit', { count: LIMIT })}</p>}
    </>
  );
};
