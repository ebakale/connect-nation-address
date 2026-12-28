// The registry administrator's page: what waits in each region and who is there
// to do it, the people, their accounts, and the figures.
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNowStrict } from 'date-fns';
import { AlertTriangle, Loader2, Phone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { AnalyticsReports } from '@/components/AnalyticsReports';
import { QualityDashboard } from '@/components/QualityDashboard';
import { Accounts } from '@/components/accounts/Accounts';
import { useUserRole } from '@/hooks/useUserRole';
import { Fold } from '@/components/review/AddressReviews';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { REGIONS, canonicalRegion, regionOfCity } from '@/lib/places';
import { loadResidencyRequests } from '@/lib/residencyReview';
import { telLink } from '@/lib/utils';
import { useWorkRoles } from '@/lib/workRoles';

const ROLES = ['field_agent', 'verifier', 'registrar', 'ndaa_admin'] as const;
type RegistryRole = (typeof ROLES)[number];
interface Area { scope_type: string; scope_value: string }
interface Member { id: string; name: string; email: string | null; phone: string | null; roles: { role: RegistryRole; areas: Area[] }[] }

const PLACES = ['region', 'province', 'city', 'geographic', 'national'];

/** Whether a role held for these areas has some of the region in it. Without an area it covers the country */
export const coversRegion = (areas: Area[], region: string) =>
  areas.length === 0 || areas.some((a) => a.scope_type === 'national' || canonicalRegion(a.scope_value) === region || regionOfCity(a.scope_value) === region);

const useMembers = () => useQuery({
  queryKey: ['registry-team', 'people'],
  queryFn: async (): Promise<Member[]> => {
    const { data: roles, error } = await supabase.from('user_roles')
      .select('user_id, role, user_role_metadata!fk_user_role_metadata_user_role(scope_type, scope_value)').in('role', [...ROLES]);
    if (error) throw error;
    const ids = [...new Set((roles ?? []).map((r) => r.user_id))];
    const people = new Map<string, Member>();
    // In parts: the ids travel in the address
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error: failed } = await supabase.from('profiles').select('user_id, full_name, phone, email').in('user_id', ids.slice(i, i + 100));
      if (failed) throw failed;
      for (const p of data ?? []) people.set(p.user_id, { id: p.user_id, name: p.full_name || p.email || '—', email: p.email, phone: p.phone, roles: [] });
    }
    for (const r of roles ?? []) {
      const areas = ((r.user_role_metadata ?? []) as unknown as Area[]).filter((m) => PLACES.includes(m.scope_type));
      people.get(r.user_id)?.roles.push({ role: r.role as RegistryRole, areas });
    }
    return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const RegistryTeam = () => {
  const { t } = useTranslation('registry');
  const { overseesRegistry } = useWorkRoles();
  const { hasSystemAdminAccess } = useUserRole();
  const [params, setParams] = useSearchParams();
  // The system administrator has everyone's accounts on their own page
  const tabs = ['waiting', 'people', ...(hasSystemAdminAccess ? [] : ['accounts']), 'figures'].map((value) => ({ value, label: t(`team.tabs.${value}`) }));
  const tab = tabs.find((x) => x.value === params.get('tab'))?.value ?? 'waiting';
  const open = (value: string) => {
    const next = new URLSearchParams(params);
    next.set('tab', value);
    setParams(next, { replace: true });
  };
  if (!overseesRegistry) return <p className="py-10 text-center text-muted-foreground">{t('team.notForYou')}</p>;
  return (
    <Tabs value={tab} onValueChange={open} className="space-y-4">
      <ResponsiveTabsList tabs={tabs} value={tab} onValueChange={open} />
      <TabsContent value="waiting"><Waiting /></TabsContent>
      <TabsContent value="people"><People /></TabsContent>
      <TabsContent value="accounts"><Accounts /></TabsContent>
      <TabsContent value="figures" className="space-y-6"><AnalyticsReports /><Fold title={t('team.quality')}><QualityDashboard /></Fold></TabsContent>
    </Tabs>
  );
};

const KINDS = ['requests', 'residency', 'visits'] as const;

const Waiting = () => {
  const { t } = useTranslation('registry');
  const members = useMembers();
  const work = useQuery({
    queryKey: ['registry-team', 'waiting'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const [requests, visits, homes, residency] = await Promise.all([
        supabase.from('address_requests').select('region, created_at').eq('status', 'pending').limit(1000),
        supabase.from('address_requests').select('region, field_visit_requested_at').eq('field_visit_status', 'requested').limit(1000),
        supabase.rpc('home_visits_for_agent', { p_team: true }),
        loadResidencyRequests(),
      ]);
      for (const part of [requests, visits, homes]) if (part.error) throw part.error;
      return {
        requests: (requests.data ?? []).map((r) => ({ region: r.region, since: r.created_at })),
        visits: [
          ...(visits.data ?? []).map((r) => ({ region: r.region, since: r.field_visit_requested_at })),
          ...(homes.data ?? []).map((h) => ({ region: h.region, since: h.requested_at })),
        ],
        residency: residency.map((r) => ({ region: r.place?.region ?? null, since: r.created_at })),
      };
    },
  });

  const rows = useMemo(() => {
    if (!work.data || !members.data) return undefined;
    const holding = (roles: RegistryRole[], region: string) =>
      members.data.filter((m) => m.roles.some((r) => roles.includes(r.role) && coversRegion(r.areas, region))).length;
    return [...REGIONS, null].map((region) => {
      const lists = Object.fromEntries(KINDS.map((k) => [k, work.data[k].filter((x) => canonicalRegion(x.region) === region)]));
      const dates = Object.values(lists).flat().map((x) => x.since).filter((d): d is string => !!d).sort();
      return {
        region, oldest: dates[0],
        counts: Object.fromEntries(KINDS.map((k) => [k, lists[k].length])) as Record<(typeof KINDS)[number], number>,
        reviewers: region ? holding(['verifier', 'registrar'], region) : null, agents: region ? holding(['field_agent'], region) : null,
      };
    }).filter((r) => r.region || Object.values(r.counts).some((n) => n > 0))
      // The region that waits longest comes first
      .sort((a, b) => (a.oldest ?? '9').localeCompare(b.oldest ?? '9'));
  }, [work.data, members.data]);

  if (work.isError || members.isError) return <Failed onRetry={() => { work.refetch(); members.refetch(); }} />;
  if (!rows) return <Loader2 className="mx-auto my-12 h-8 w-8 animate-spin text-muted-foreground" />;
  return (
    <ul className="grid gap-3 md:grid-cols-2" data-testid="regions">
      {rows.map((r) => {
        const toReview = r.counts.requests + r.counts.residency;
        return (
          <li key={r.region ?? 'none'} className="space-y-2 rounded-lg border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{r.region ?? t('team.noRegion')}</h3>
              {r.oldest && <p className="text-xs text-muted-foreground">{t('team.oldest', { time: formatDistanceToNowStrict(new Date(r.oldest), { addSuffix: true }) })}</p>}
            </div>
            {KINDS.every((k) => r.counts[k] === 0) ? <p className="text-sm text-muted-foreground">{t('team.nothing')}</p> : (
              <dl className="grid grid-cols-3 gap-2 text-center">
                {KINDS.map((k) => (
                  <div key={k} className="flex flex-col-reverse justify-end rounded-md bg-muted p-2"><dt className="text-xs text-muted-foreground">{t(`team.${k}`)}</dt><dd className="text-xl font-bold">{r.counts[k]}</dd></div>
                ))}
              </dl>
            )}
            {r.region && <p className="text-sm">{t('team.reviewers', { count: r.reviewers ?? 0 })} · {t('team.agents', { count: r.agents ?? 0 })}</p>}
            {toReview > 0 && r.reviewers === 0 && <Missing text={t('team.noReviewer')} />}
            {r.counts.visits > 0 && r.agents === 0 && <Missing text={t('team.noAgent')} />}
          </li>
        );
      })}
    </ul>
  );
};

const Missing = ({ text }: { text: string }) => (
  <p className="flex items-start gap-2 text-sm font-medium text-destructive"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{text}</p>
);

const Failed = ({ onRetry }: { onRetry: () => void }) => {
  const { t } = useTranslation('registry');
  return <div role="alert" className="space-y-3 py-8 text-center"><p>{t('queue.failed')}</p><Button variant="outline" onClick={onRetry}>{t('queue.retry')}</Button></div>;
};

const People = () => {
  const { t } = useTranslation('registry');
  const { data, isError, refetch } = useMembers();
  const [search, setSearch] = useState('');
  if (isError) return <Failed onRetry={refetch} />;
  if (!data) return <Loader2 className="mx-auto my-12 h-8 w-8 animate-spin text-muted-foreground" />;
  const words = search.trim().toLowerCase();
  const areaText = (areas: Area[]) => (areas.length === 0 || areas.some((a) => a.scope_type === 'national') ? t('team.wholeCountry') : areas.map((a) => a.scope_value).join(', '));
  const found = data.filter((m) => !words || [m.name, m.email, m.phone, ...m.roles.flatMap((r) => [t(`team.roles.${r.role}`), areaText(r.areas)])].some((x) => x?.toLowerCase().includes(words)));
  return (
    <div className="space-y-4">
      <Input className="h-11 max-w-md" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('team.search')} aria-label={t('team.search')} />
      {found.length === 0 ? <p className="text-sm text-muted-foreground">{t('team.nobody')}</p> : (
        <ul className="divide-y rounded-lg border bg-card" data-testid="registry-people">
          {found.map((m) => (
            <li key={m.id} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{m.name}</p>
                {m.roles.map((r) => <p key={r.role} className="text-sm text-muted-foreground">{t(`team.roles.${r.role}`)} · {areaText(r.areas)}</p>)}
              </div>
              {m.phone && <Button asChild variant="outline" size="icon"><a href={telLink(m.phone)} aria-label={t('team.call', { name: m.name })}><Phone className="h-4 w-4" /></a></Button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
