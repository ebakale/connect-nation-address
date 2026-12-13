// Unit and officer management tab.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { Shield, Users, TrendingUp } from 'lucide-react';
import { ResponseTimeTracker } from '@/components/ResponseTimeTracker';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const ManagementTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    dashboardStats,
    isAdmin,
    isPoliceSupervisor,
    navigate,
    t,
  } = police;
  return (
    <>
      {(isPoliceSupervisor || isAdmin) && (
        <TabsContent value="management" className="space-y-8">
          <div className="border-b pb-4">
            <div className="flex items-center gap-4 mb-2">
              <Badge variant="outline" className="flex items-center gap-2">
                <Users className="h-3 w-3" />
                {t('unitManagementLabel')}
              </Badge>
            </div>
             <p className="text-muted-foreground">
               {t('manageUnitsOfficers')}
             </p>
          </div>

          {/* Quick Actions Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Users className="h-5 w-5" />
               {t('quickActions')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-1"
                    onClick={() => navigate('/units-profiles')}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h4 className="font-medium">{t('unitsProfilesManagement')}</h4>
                        <p className="text-sm text-muted-foreground">{t('manageUnitsOfficers')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-all hover:-translate-y-1">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                      <Shield className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                        <h4 className="font-medium">Police Operations Module Overview</h4>
                        <p className="text-sm text-muted-foreground">{t('viewSystemHealthStats')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Analytics Section */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              {t('performanceAnalytics')}
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Response Time Analytics */}
              <Card>
                <CardHeader className="pb-4">
                   <CardTitle className="text-base">{t('responseTimeMetrics')}</CardTitle>
                   <CardDescription>
                     {t('unitPerformanceAnalysis')}
                   </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponseTimeTracker showRecentOnly={false} />
                </CardContent>
              </Card>

              {/* System Statistics */}
              <Card>
                <CardHeader className="pb-4">
                   <CardTitle className="text-base">{t('systemStatistics')}</CardTitle>
                   <CardDescription>
                     {t('overallIncidentMetrics')}
                   </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold text-primary">{dashboardStats.totalIncidents}</p>
                      <p className="text-sm text-muted-foreground mt-1">{t('totalIncidents')}</p>
                    </div>
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <p className="text-2xl font-bold text-success">{dashboardStats.resolvedIncidents}</p>
                      <p className="text-sm text-muted-foreground mt-1">{t('resolved')}</p>
                    </div>
                    <div className="text-center p-4 bg-muted/50 rounded-lg col-span-2">
                      <p className="text-xl font-bold text-info">
                        {dashboardStats.totalIncidents > 0 
                          ? ((dashboardStats.resolvedIncidents / dashboardStats.totalIncidents) * 100).toFixed(1)
                          : 0}%
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">{t('resolutionRate')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      )}
    </>
  );
};
