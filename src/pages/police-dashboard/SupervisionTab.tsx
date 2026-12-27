// Supervision: one page for the supervisors of each service (police, fire brigade,
// ambulances) and the dispatch centre manager, in place of the former
// Coordination, Leadership, Management and police Admin pages.
// A supervisor sees their city or region; a country-wide supervisor (formerly
// police admin) sees the whole country and also manages settings and the audit log.
// Units, the supervisor's team, officers and police accounts are on Units & staff
// (/units-profiles). The open section is in the page address (?section=...).
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Link, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { AlertTriangle, Clock, CheckCircle, MessageSquare, Users } from 'lucide-react';
import IncidentList from '@/components/IncidentList';
import { UnitStatusManager } from '@/components/UnitStatusManager';
import { RequestBackupDialog } from '@/components/RequestBackupDialog';
import { BackupNotificationsPanel } from '@/components/BackupNotificationsPanel';
import { BackupRequestsSentPanel } from '@/components/BackupRequestsSentPanel';
import { UnitPerformanceAnalytics } from '@/components/UnitPerformanceAnalytics';
import { ResponseTimeTracker } from '@/components/ResponseTimeTracker';
import SystemConfiguration from '@/components/SystemConfiguration';
import PoliceAnalytics from '@/components/PoliceAnalytics';
import AuditLogViewer from '@/components/AuditLogViewer';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const SupervisionTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    areaIncidents,
    dashboardStats,
    fetchAreaIncidents,
    fetchUserUnit,
    isAdmin,
    isCentreManager,
    isNationalPoliceSupervisor,
    isNationalSupervisor,
    isPoliceSupervisor,
    isServiceSupervisor,
    selectedIncident,
    setSelectedIncident,
    t,
    userCity,
    userUnit,
  } = police;
  const [searchParams, setSearchParams] = useSearchParams();

  if (!isPoliceSupervisor && !isAdmin) return null;

  const area = isNationalSupervisor ? t('wholeCountry') : userUnit?.coverage_city || userCity;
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
  const activeIncidents = areaIncidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length;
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
        <p className="text-sm text-muted-foreground">{t(isCentreManager ? 'responseServices.centreDescription' : 'supervisionDescription')}</p>
      </div>

      <Tabs value={section} onValueChange={setSection} className="space-y-4">
        <ResponsiveTabsList tabs={sections} value={section} onValueChange={setSection} />

        {/* Today: incidents in the area, backup requests and the supervisor's own unit */}
        <TabsContent value="today" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Stat label={t('myAreaIncidents')} value={activeIncidents} icon={AlertTriangle} tone="text-destructive" />
            <Stat label={t('availableUnits')} value={dashboardStats.availableUnits ?? '—'} icon={CheckCircle} tone="text-success" />
            <Stat label={t('avgResponseTime')} value={dashboardStats.avgResponseTime === null ? '—' : `${dashboardStats.avgResponseTime}m`} icon={Clock} tone="text-info" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="h-5 w-5" />
                  {t('areaIncidents')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <IncidentList
                  incidents={areaIncidents}
                  onUpdate={fetchAreaIncidents}
                  selectedIncident={selectedIncident}
                  onSelectIncident={(incident) => setSelectedIncident(incident)}
                />
              </CardContent>
            </Card>

            <div className="space-y-6">
              {/* Requests to decide: units of one's own service; for the centre manager, those nobody answered */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('responseServices.backupToDecide')}</CardTitle>
                  <CardDescription>{t(isCentreManager ? 'responseServices.backupCentreHint' : 'responseServices.backupServiceHint')}</CardDescription>
                </CardHeader>
                <CardContent><BackupNotificationsPanel /></CardContent>
              </Card>
              <BackupRequestsSentPanel />
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('coordinationActions')}</CardTitle>
                  <CardDescription>{t('supervisorCoordinationTools')}</CardDescription>
                </CardHeader>
                <CardContent>
                  {isServiceSupervisor && <RequestBackupDialog
                    unitId={userUnit?.id || ''}
                    unitCode={userUnit?.unit_code || ''}
                    isSupervisor={isPoliceSupervisor}
                  >
                    <Button variant="outline" className="w-full">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      {t('requestRegionalBackup')}
                    </Button>
                  </RequestBackupDialog>}
                  <Button asChild variant="outline" className="mt-2 w-full">
                    <Link to={isCentreManager ? '/units-profiles' : '/units-profiles?tab=team'}>
                      <Users className="mr-2 h-4 w-4" />
                      {t('dashboard:unitsProfiles.title')}
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {userUnit && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">{t('unitStatus')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <UnitStatusManager unit={userUnit} onUpdate={() => fetchUserUnit()} />
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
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

const Stat = ({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: typeof Clock; tone: string }) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>
        </div>
        <Icon className={`ml-2 h-5 w-5 flex-shrink-0 ${tone}`} />
      </div>
    </CardContent>
  </Card>
);

const Figure = ({ value, label }: { value: number | string; label: string }) => (
  <div className="rounded-md bg-muted/50 p-3">
    <p className="text-xl font-bold text-primary">{value}</p>
    <p className="mt-1 text-xs text-muted-foreground">{label}</p>
  </div>
);
