// My work: everything waiting for the signed-in staff member, across every
// area they work in, on one page (queues: src/lib/myWork.ts).
import { useMemo } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueries, useQuery } from '@tanstack/react-query';
import { formatDistanceToNowStrict } from 'date-fns';
import { ChevronRight, Database, Globe, Home, Inbox, RefreshCw, Sparkles } from 'lucide-react';
import { showOnboarding } from '@/lib/tour';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StaffLayout } from '@/components/staff/StaffLayout';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useStaffMenuState } from '@/hooks/useStaffMenu';
import { hasRegistryWork, hasStaffWork } from '@/lib/staffMenu';
import { supabase } from '@/integrations/supabase/client';
import { buildWorkQueues, type WorkContext, type WorkItem, type WorkQueue, type WorkQueueResult } from '@/lib/myWork';
import { cn } from '@/lib/utils';

/** Waiting lists refresh on their own this often */
const REFRESH_MS = 60_000;

const priorityTone = (priority?: number) =>
  priority === 1 ? 'bg-destructive/10 text-destructive border-destructive/30'
    : priority === 2 ? 'bg-warning/10 text-warning border-warning/30'
    : null;

const MyWorkPage = () => {
  const { t } = useTranslation(['common', 'admin']);
  const { user } = useAuth();
  const { roleMetadata } = useUserRole();
  const { areas, ready } = useStaffMenuState();
  const queues = useMemo(() => buildWorkQueues(areas), [areas]);

  const city = roleMetadata.find((m) => m.scope_type === 'city')?.scope_value ?? null;
  const context: WorkContext = {
    userId: user?.id ?? '',
    city,
    label: (key, fallback) => t(key, { defaultValue: fallback }),
  };

  const results = useQueries({
    queries: queues.map((queue) => ({
      queryKey: ['my-work', queue.id, user?.id, city],
      queryFn: () => queue.load(context),
      enabled: !!user,
      refetchInterval: REFRESH_MS,
    })),
  });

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
              {allLoaded
                ? waiting > 0 ? t('myWork.summary', { count: waiting }) : t('myWork.allClear')
                : t('myWork.intro')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={showOnboarding} className="text-muted-foreground">
              <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
              {t('tour.showAgain')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => results.forEach((r) => r.refetch())}>
              <RefreshCw className={cn('mr-2 h-4 w-4', results.some((r) => r.isFetching) && 'animate-spin')} aria-hidden="true" />
              {t('myWork.refresh')}
            </Button>
          </div>
        </div>

        {hasRegistryWork(areas) && <RegistryFigures />}

        {queues.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
              <Inbox className="h-10 w-10" aria-hidden="true" />
              <p>{t('myWork.noQueues')}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {queues.map((queue, index) => (
              <QueueCard key={queue.id} queue={queue} result={results[index]?.data} loading={!!results[index]?.isLoading} failed={!!results[index]?.isError} />
            ))}
          </div>
        )}
      </div>
    </StaffLayout>
  );
};

// Totals for the registry, for people who work in it (this used to be on the Overview page).
// Staff limited to an area see that area's figures.
const RegistryFigures = () => {
  const { t } = useTranslation(['common']);
  const { roles, roleMetadata } = useUserRole();
  const national = roles.includes('admin') || roles.includes('ndaa_admin');
  const scope = national ? undefined : roleMetadata.find((m) => ['city', 'region', 'province'].includes(m.scope_type));
  const { data, isError } = useQuery({
    queryKey: ['my-work', 'registry-figures', scope?.scope_type, scope?.scope_value],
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

export default MyWorkPage;
