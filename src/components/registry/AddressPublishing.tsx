// Which addresses anyone can find. Shops, offices and public buildings may be
// published; homes stay private (set_address_public, migration 20270118120000).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Globe, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPlace } from '@/lib/addressPlace';
import { reviewScopeFilter, useReviewScope } from '@/lib/reviewScope';

const LIMIT = 100;

export const AddressPublishing = () => {
  const { t } = useTranslation('registry');
  const [search, setSearch] = useState('');
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('publishing.intro')}</p>
      <Input className="h-11 max-w-md" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('publishing.search')} aria-label={t('publishing.search')} />
      <Tabs defaultValue="private">
        <TabsList>
          <TabsTrigger value="private">{t('publishing.private')}</TabsTrigger>
          <TabsTrigger value="public">{t('publishing.public')}</TabsTrigger>
        </TabsList>
        <TabsContent value="private"><AddressList published={false} search={search} /></TabsContent>
        <TabsContent value="public"><AddressList published search={search} /></TabsContent>
      </Tabs>
    </div>
  );
};

const AddressList = ({ published, search }: { published: boolean; search: string }) => {
  const { t } = useTranslation(['registry', 'address']);
  const { scope, ready } = useReviewScope();
  const filter = reviewScopeFilter(scope);
  const [busy, setBusy] = useState<string | null>(null);
  // Letters, numbers, spaces and dashes only: the text goes into a filter
  const words = search.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim();
  const { data, isError, refetch } = useQuery({
    queryKey: ['publishing', published, filter, words],
    enabled: ready,
    queryFn: async () => {
      let query = supabase.from('addresses').select('id, uac, street, neighbourhood, landmark, building, city, region, address_type')
        .eq('verified', true).eq('public', published);
      // A home already public by mistake can still be withdrawn
      if (!published) query = query.not('address_type', 'in', '(residential,mixed)');
      if (filter) query = query.or(filter);
      if (words) query = query.or(['uac', 'street', 'landmark', 'building', 'city'].map((c) => `${c}.ilike."%${words}%"`).join(','));
      const { data, error } = await query.order('created_at', { ascending: false }).limit(LIMIT);
      if (error) throw error;
      return data ?? [];
    },
  });

  const change = async (id: string) => {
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
  if (!data.length) return <p className="py-8 text-center text-muted-foreground">{words ? t('registry:publishing.notFound') : published ? t('registry:publishing.nonePublic') : t('registry:publishing.nonePrivate')}</p>;
  return (
    <>
      <ul className="divide-y rounded-lg border bg-card" data-testid="publishing-list">
        {data.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="break-words font-medium">{[a.building, formatPlace(a)].filter(Boolean).join(', ')}</p>
              <p className="break-words text-sm text-muted-foreground">{a.city} · {t(`address:buildingTypes.${a.address_type}`, { defaultValue: t(`address:addressTypes.${a.address_type}`, { defaultValue: a.address_type }) })}</p>
              <p className="break-all font-mono text-xs">{a.uac}</p>
            </div>
            <Button size="sm" variant={published ? 'outline' : 'default'} disabled={busy !== null} onClick={() => change(a.id)}>
              {busy === a.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : published ? <Lock className="mr-2 h-4 w-4" aria-hidden="true" /> : <Globe className="mr-2 h-4 w-4" aria-hidden="true" />}
              {published ? t('registry:publishing.withdraw') : t('registry:publishing.publish')}
            </Button>
          </li>
        ))}
      </ul>
      {data.length === LIMIT && <p className="mt-2 text-sm text-muted-foreground">{t('registry:publishing.limit', { count: LIMIT })}</p>}
    </>
  );
};
