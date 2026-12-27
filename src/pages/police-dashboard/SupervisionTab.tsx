// Supervision: one page for the supervisors of each service (police, fire brigade,
// ambulances), in place of the former
// Coordination, Leadership, Management and police Admin pages.
// A supervisor sees their city or region; a country-wide supervisor (formerly
// police admin) sees the whole country and also manages settings and the audit log.
// Units, the supervisor's team, officers and police accounts are on Units & staff
// (/units-profiles). The open section is in the page address (?section=...).
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { TodaySection } from '@/components/supervision/TodaySection';
import { UnitPerformanceAnalytics } from '@/components/UnitPerformanceAnalytics';
import { ResponseTimeTracker } from '@/components/ResponseTimeTracker';
import SystemConfiguration from '@/components/SystemConfiguration';
import PoliceAnalytics from '@/components/PoliceAnalytics';
import AuditLogViewer from '@/components/AuditLogViewer';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const SupervisionTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    dashboardStats,
    isAdmin,
    isNationalPoliceSupervisor,
    isNationalSupervisor,
    isPoliceSupervisor,
    t,
    supervisedArea,
    userCity,
    userUnit,
  } = police;
  const [searchParams, setSearchParams] = useSearchParams();

  if (!isPoliceSupervisor && !isAdmin) return null;

  const area = isNationalSupervisor ? t('wholeCountry') : supervisedArea?.scope_value || userUnit?.coverage_city || userCity;
  const sections = [
    { value: 'today', label: t('supervisionSections.today') },
    { value: 'performance', label: t('supervisionSections.performance') },
    ...(isNationalPoliceSupervisor || isAdmin
      ? [
          { value: 'settings', label: t('supervisionSections.settings') },
          { value: 'audit', label: t('supervisionSections.audit') },
        ]
      : []),
  ];
  const requested = searchParams.get('section');
  const section = sections.some((x) => x.value === requested) ? requested! : 'today';
  // Replaces the address, so Back leaves the page rather than stepping through sections
  const setSection = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'today') next.delete('section'); else next.set('section', value);
    setSearchParams(next, { replace: true });
  };
  const resolutionRate = dashboardStats.totalIncidents > 0
    ? ((dashboardStats.resolvedIncidents / dashboardStats.totalIncidents) * 100).toFixed(1)
    : '0';

  return (
    <TabsContent value="supervision" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        {area && (
          <Badge variant="outline" className="w-fit">
            {area}
          </Badge>
        )}
        <p className="text-sm text-muted-foreground">{t('supervisionDescription')}</p>
      </div>

      <Tabs value={section} onValueChange={setSection} className="space-y-4">
        <ResponsiveTabsList tabs={sections} value={section} onValueChange={setSection} />

        <TabsContent value="today">
          <TodaySection police={police} />
        </TabsContent>

        {/* Performance: response times and results */}
        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">{t('responseTimeMetrics')}</CardTitle>
                <CardDescription>{t('unitPerformanceAnalysis')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponseTimeTracker showRecentOnly={false} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">{t('systemStatistics')}</CardTitle>
                <CardDescription>{t('overallIncidentMetrics')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <Figure value={dashboardStats.totalIncidents} label={t('totalIncidents')} />
                  <Figure value={dashboardStats.resolvedIncidents} label={t('resolved')} />
                  <Figure value={`${resolutionRate}%`} label={t('resolutionRate')} />
                </div>
              </CardContent>
            </Card>
          </div>
          <UnitPerformanceAnalytics />
          {(isNationalSupervisor || isAdmin) && <PoliceAnalytics />}
        </TabsContent>

        {(isNationalPoliceSupervisor || isAdmin) && (
          <>
            <TabsContent value="settings">
              <SystemConfiguration />
            </TabsContent>
            <TabsContent value="audit">
              <AuditLogViewer />
            </TabsContent>
          </>
        )}
      </Tabs>
    </TabsContent>
  );
};

const Figure = ({ value, label }: { value: number | string; label: string }) => (
  <div className="rounded-md bg-muted/50 p-3">
    <p className="text-xl font-bold text-primary">{value}</p>
    <p className="mt-1 text-xs text-muted-foreground">{label}</p>
  </div>
);
