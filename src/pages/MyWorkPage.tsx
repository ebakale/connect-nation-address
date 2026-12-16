// My work: everything waiting for the signed-in staff member to do, across every
// area they work in (queues: src/lib/myWork.ts). Supervisors and admins also get
// the team view: what is waiting for whom, with reassigning (src/lib/teamWork.ts).
import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueries, useQuery } from '@tanstack/react-query';
import { formatDistanceToNowStrict } from 'date-fns';
import { ArrowRightLeft, ChevronRight, Database, Globe, Home, Inbox, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { showOnboarding } from '@/lib/tour';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StaffLayout } from '@/components/staff/StaffLayout';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useStaffMenuState } from '@/hooks/useStaffMenu';
import { hasRegistryWork, hasStaffWork } from '@/lib/staffMenu';
import { supabase } from '@/integrations/supabase/client';
import { buildWorkQueues, type WorkContext, type WorkItem, type WorkQueue, type WorkQueueResult } from '@/lib/myWork';
import { cn } from '@/lib/utils';
import { useWorkRoles } from '@/lib/workRoles';
import { reviewScopeFilter, useReviewScope } from '@/lib/reviewScope';
import { buildTeamGroups, loadReassignTargets, reassign, targetsFor, type TeamGroup, type TeamItem, type TeamRow } from '@/lib/teamWork';

import { FIELD_AGENT_ROLES, POLICE_ROLES, REGISTRY_ROLES, areaOfRoles, cityOfRoles } from '@/lib/roleArea';
/** Waiting lists refresh on their own this often */
const REFRESH_MS = 60_000;

const priorityTone = (priority?: number) =>
  priority === 1 ? 'bg-destructive/10 text-destructive border-destructive/30'
    : priority === 2 ? 'bg-warning/10 text-warning border-warning/30'
    : null;

const MyWorkPage = () => {
  const { t } = useTranslation(['common', 'admin']);
  const { user } = useAuth();
  const { scopesByRole } = useUserRole();
  const { areas, ready } = useStaffMenuState();
  const work = useWorkRoles();
  const queues = useMemo(() => buildWorkQueues(work), [work]);
  const teamGroups = useMemo(() => buildTeamGroups(work), [work]);

  // A dispatcher's city, from their police roles only (src/lib/roleArea.ts)
  const city = cityOfRoles(scopesByRole, POLICE_ROLES);
  const { scope: reviewScopeValue, ready: scopeReady } = useReviewScope();
  const reviewArea = reviewScopeFilter(reviewScopeValue);
  const context: WorkContext = {
    userId: user?.id ?? '',
    city,
    reviewArea,
    label: (key, fallback) => t(key, { defaultValue: fallback }),
  };

  const results = useQueries({
    queries: queues.map((queue) => ({
      queryKey: ['my-work', queue.id, user?.id, city, reviewArea],
      queryFn: () => queue.load(context),
      // Wait for the roles, so a reviewer's list is never read without their area
      enabled: !!user && scopeReady,
      refetchInterval: REFRESH_MS,
    })),
  });
  const teamResults = useQueries({
    queries: teamGroups.map((group) => ({
      queryKey: ['my-work', 'team', group.id, user?.id],
      queryFn: () => group.load({ label: context.label }),
      enabled: !!user,
      refetchInterval: REFRESH_MS,
    })),
  });
  const refreshAll = () => [...results, ...teamResults].forEach((r) => r.refetch());

  // Citizens have no work queues: their home is the ConEG app
  if (ready && !hasStaffWork(areas)) return <Navigate to="/citizen" replace />;

  const waiting = results.reduce((sum, r) => sum + (r.data?.count ?? 0), 0);
  const allLoaded = results.length > 0 && results.every((r) => r.isSuccess);

  return (
    <StaffLayout title={t('staffMenu.myWork')} activeItemId="work:home" badges={waiting ? { 'work:home': waiting } : undefined}>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{t('myWork.heading')}</h2>
            <p className="text-sm text-muted-foreground">
              {queues.length === 0
                ? t('myWork.teamIntro')
                : allLoaded
                  ? waiting > 0 ? t('myWork.summary', { count: waiting }) : t('myWork.allClear')
                  : t('myWork.intro')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={showOnboarding} className="text-muted-foreground">
              <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
              {t('tour.showAgain')}
            </Button>
            <Button variant="outline" size="sm" onClick={refreshAll}>
              <RefreshCw className={cn('mr-2 h-4 w-4', [...results, ...teamResults].some((r) => r.isFetching) && 'animate-spin')} aria-hidden="true" />
              {t('myWork.refresh')}
            </Button>
          </div>
        </div>

        {hasRegistryWork(areas) && <RegistryFigures />}

        {queues.length === 0 && teamGroups.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
              <Inbox className="h-10 w-10" aria-hidden="true" />
              <p>{t('myWork.noQueues')}</p>
            </CardContent>
          </Card>
        )}
        {queues.length > 0 && (
          <div className="grid gap-4 lg:grid-cols-2">
            {queues.map((queue, index) => (
              <QueueCard key={queue.id} queue={queue} result={results[index]?.data} loading={!!results[index]?.isLoading} failed={!!results[index]?.isError} />
            ))}
          </div>
        )}

        {teamGroups.length > 0 && (
          <section aria-labelledby="team-heading" className="space-y-3" data-testid="team-view">
            <div>
              <h3 id="team-heading" className="text-lg font-semibold">{t('myWork.team.heading')}</h3>
              <p className="text-sm text-muted-foreground">{t('myWork.team.intro')}</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {teamGroups.map((group, index) => (
                <TeamCard
                  key={group.id}
                  group={group}
                  rows={teamResults[index]?.data}
                  loading={!!teamResults[index]?.isLoading}
                  failed={!!teamResults[index]?.isError}
                  onChanged={() => teamResults[index]?.refetch()}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </StaffLayout>
  );
};

// Totals for the registry, for people who work in it (this used to be on the Overview page).
// Staff limited to an area see that area's figures.
const RegistryFigures = () => {
  const { t } = useTranslation(['common']);
  const { roles, scopesByRole, loading: rolesLoading, rolesReady } = useUserRole();
  const national = roles.includes('admin') || roles.includes('ndaa_admin');
  // The area of the person's registry roles only (src/lib/roleArea.ts)
  const scope = national ? undefined : areaOfRoles(scopesByRole, [...REGISTRY_ROLES, ...FIELD_AGENT_ROLES], ['city', 'region', 'province']) ?? undefined;
  const { data, isError } = useQuery({
    queryKey: ['my-work', 'registry-figures', scope?.scope_type, scope?.scope_value],
    // Wait for the roles, so figures are never read for the whole country by mistake
    enabled: !rolesLoading && rolesReady,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('unified-address-statistics', {
        body: scope ? { scope_type: scope.scope_type, scope_value: scope.scope_value } : {},
      });
      if (error) throw error;
      return data as { totalNARAddresses?: number; totalCARAddresses?: number; publishedAddresses?: number };
    },
    staleTime: REFRESH_MS,
  });
  if (isError) return null;
  const figures = [
    { key: 'narAddresses', icon: Database, value: data?.totalNARAddresses },
    { key: 'carAddresses', icon: Home, value: data?.totalCARAddresses },
    { key: 'publishedAddresses', icon: Globe, value: data?.publishedAddresses },
  ];
  return (
    <section aria-label={t('myWork.registryFigures')} data-testid="registry-figures">
      <h3 className="mb-2 text-sm font-medium text-muted-foreground">
        {t('myWork.registryFigures')}{scope ? ` · ${t('myWork.figuresInArea', { area: scope.scope_value })}` : ''}
      </h3>
      <div className="grid gap-3 sm:grid-cols-3">
        {figures.map(({ key, icon: Icon, value }) => (
          <Card key={key}>
            <CardContent className="flex items-center gap-3 p-4">
              <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">{t(`myWork.${key}`)}</p>
                {data ? <p className="text-xl font-bold">{(value ?? 0).toLocaleString()}</p> : <Skeleton className="mt-1 h-6 w-16" />}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
};

interface QueueCardProps {
  queue: WorkQueue;
  result?: WorkQueueResult;
  loading: boolean;
  failed: boolean;
}

const QueueCard = ({ queue, result, loading, failed }: QueueCardProps) => {
  const { t } = useTranslation();
  const Icon = queue.icon;
  const count = result?.count ?? 0;
  const more = result ? count - result.items.length : 0;

  return (
    <Card data-testid={`work-queue-${queue.id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          {t(queue.title)}
        </CardTitle>
        {result && (
          <Badge variant={count > 0 ? 'default' : 'secondary'} aria-label={t('myWork.waitingCount', { count })}>
            {count}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-1 pt-0">
        {loading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
        {failed && <p className="py-3 text-sm text-destructive">{t('myWork.couldNotLoad')}</p>}
        {result && count === 0 && <p className="py-3 text-sm text-muted-foreground">{t(queue.empty)}</p>}
        {result && result.items.length > 0 && (
          <ul className="divide-y divide-border">
            {result.items.map((item) => <WorkRow key={item.id} item={item} />)}
          </ul>
        )}
        {result && count > 0 && (
          <Link
            to={queue.seeAll}
            className="flex items-center justify-end gap-1 pt-2 text-sm font-medium text-primary hover:underline"
          >
            {more > 0 ? t('myWork.seeAllMore', { count: more }) : t('myWork.seeAll')}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </CardContent>
    </Card>
  );
};

const WorkRow = ({ item }: { item: WorkItem }) => {
  const tone = priorityTone(item.priority);
  return (
    <li>
      <Link
        to={item.to}
        className="flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-sm font-medium">{item.title}</p>
          {item.detail && <p className="truncate text-xs text-muted-foreground">{item.detail}</p>}
        </div>
        {tone && <Badge variant="outline" className={cn('shrink-0', tone)}>P{item.priority}</Badge>}
        {item.since && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatDistanceToNowStrict(new Date(item.since), { addSuffix: true })}
          </span>
        )}
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  );
};

interface TeamCardProps {
  group: TeamGroup;
  rows?: TeamRow[];
  loading: boolean;
  failed: boolean;
  onChanged: () => void;
}

// One team list: who or where work is waiting, how much and for how long
const TeamCard = ({ group, rows, loading, failed, onChanged }: TeamCardProps) => {
  const { t } = useTranslation();
  const [reassigning, setReassigning] = useState<TeamRow | null>(null);
  const Icon = group.icon;
  const total = rows?.reduce((sum, r) => sum + r.count, 0) ?? 0;

  return (
    <Card data-testid={`team-group-${group.id}`}>
      <CardHeader className="space-y-1 pb-3">
        <div className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            {t(group.title)}
          </CardTitle>
          {rows && <Badge variant={total > 0 ? 'default' : 'secondary'}>{total}</Badge>}
        </div>
        <p className="text-xs text-muted-foreground">{t(group.help)}</p>
      </CardHeader>
      <CardContent className="space-y-1 pt-0">
        {loading && [0, 1].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
        {failed && <p className="py-3 text-sm text-destructive">{t('myWork.couldNotLoad')}</p>}
        {rows && rows.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t(group.empty)}</p>}
        {rows && rows.length > 0 && (
          <ul className="divide-y divide-border">
            {rows.map((row) => (
              // On a phone the count and Reassign go under the name, so names are not cut short
              <li key={row.key} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-2 py-2.5 sm:flex-nowrap">
                <div className="min-w-0 basis-full sm:basis-auto sm:flex-1">
                  <p className="break-words text-sm font-medium sm:truncate">{row.label}</p>
                  {row.oldest && (
                    <p className="text-xs text-muted-foreground">
                      {t('myWork.team.oldest', { time: formatDistanceToNowStrict(new Date(row.oldest), { addSuffix: true }) })}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="shrink-0">{t('myWork.team.count', { count: row.count })}</Badge>
                {group.kind === 'person' && row.items && row.items.length > 0 && (
                  <Button variant="ghost" size="sm" className="ml-auto sm:ml-0" onClick={() => setReassigning(row)}>
                    <ArrowRightLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                    {t('myWork.team.reassign')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {reassigning && (
        <ReassignDialog row={reassigning} onClose={() => setReassigning(null)} onChanged={onChanged} />
      )}
    </Card>
  );
};

// Hands records from one unit or agent to another, one record at a time
const ReassignDialog = ({ row, onClose, onChanged }: { row: TeamRow; onClose: () => void; onChanged: () => void }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const items = row.items ?? [];
  const kind = items[0]?.kind ?? 'delivery';
  const targetsKind = kind === 'incident' ? 'incident' : 'delivery';
  const { data: targets, isLoading } = useQuery({
    queryKey: ['my-work', 'reassign-targets', targetsKind],
    queryFn: () => loadReassignTargets(targetsKind),
  });
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());

  const handOver = async (item: TeamItem) => {
    const to = choice[item.id];
    if (!to || !user) return;
    setSaving(item.id);
    try {
      await reassign(item, row.key, to, user.id);
      setDone((prev) => new Set(prev).add(item.id));
      toast.success(t('myWork.team.reassigned', { item: item.title }));
      onChanged();
    } catch (error) {
      console.error('Reassign failed', error);
      toast.error(t('myWork.team.reassignFailed'));
    } finally {
      setSaving(null);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('myWork.team.reassignTitle', { name: row.label })}</DialogTitle>
          <DialogDescription>{t('myWork.team.reassignIntro')}</DialogDescription>
        </DialogHeader>
        <ul className="max-h-[60vh] space-y-3 overflow-y-auto">
          {items.map((item) => (
            <li key={`${item.kind}-${item.id}`} className="space-y-2 rounded-md border p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-medium">{item.title}</p>
                  {item.detail && <p className="truncate text-xs text-muted-foreground">{item.detail}</p>}
                </div>
                <Badge variant="outline" className="shrink-0">{t(`myWork.team.kind.${item.kind}`)}</Badge>
              </div>
              {done.has(item.id) ? (
                <p className="text-sm text-muted-foreground">{t('myWork.team.handedOver')}</p>
              ) : targets && targetsFor(item, targets).filter((x) => x.id !== row.key).length === 0 ? (
                <p className="text-sm text-muted-foreground">{t(`myWork.team.noTargets.${item.kind}`)}</p>
              ) : (
                <div className="flex gap-2">
                  <Select value={choice[item.id] ?? ''} onValueChange={(v) => setChoice((prev) => ({ ...prev, [item.id]: v }))}>
                    <SelectTrigger className="flex-1" aria-label={t('myWork.team.handTo')}>
                      <SelectValue placeholder={isLoading ? t('myWork.team.loadingTargets') : t('myWork.team.handTo')} />
                    </SelectTrigger>
                    <SelectContent>
                      {targetsFor(item, targets ?? []).filter((x) => x.id !== row.key).map((x) => (
                        <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={() => handOver(item)} disabled={!choice[item.id] || saving === item.id}>
                    {t('myWork.team.handOver')}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
};

export default MyWorkPage;
