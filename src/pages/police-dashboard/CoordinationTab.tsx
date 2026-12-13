// Supervisor coordination tab.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { AlertTriangle, Clock, CheckCircle, Users, MessageSquare } from 'lucide-react';
import IncidentList from '@/components/IncidentList';
import { UnitStatusManager } from '@/components/UnitStatusManager';
import { RequestBackupDialog } from '@/components/RequestBackupDialog';
import { BackupRequestsSentPanel } from '@/components/BackupRequestsSentPanel';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const CoordinationTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    areaIncidents,
    dashboardStats,
    fetchAreaIncidents,
    fetchUserUnit,
    isPoliceSupervisor,
    navigate,
    selectedIncident,
    setSelectedIncident,
    t,
    userCity,
    userUnit,
  } = police;
  return (
    <>
      {isPoliceSupervisor && (
        <TabsContent value="coordination" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-4">
            <Badge variant="outline" className="flex items-center gap-2 w-fit">
              <Users className="h-3 w-3" />
               {t('coordinationCenter')}
            </Badge>
             <p className="text-xs sm:text-sm text-muted-foreground">
               {t('coordinateOtherUnits')}
             </p>
          </div>

          {/* Simplified Stats for Supervisors */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{t('myAreaIncidents')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-red-600 mt-1">{areaIncidents.filter(i => !['resolved','closed'].includes(i.status)).length}</p>
                  </div>
                  <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-red-600 flex-shrink-0 ml-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{t('availableUnits')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-success mt-1">{dashboardStats.availableUnits}</p>
                  </div>
                  <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-success flex-shrink-0 ml-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{t('avgResponseTime')}</p>
                    <p className="text-xl sm:text-2xl font-bold text-info mt-1">{dashboardStats.avgResponseTime}m</p>
                  </div>
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-info flex-shrink-0 ml-2" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Coordination Tools */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Area Incidents - Filtered by unit coverage area */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                    {t('areaIncidents')}
                   {(userUnit?.coverage_city || userCity) && (
                     <Badge variant="secondary" className="ml-2">
                       {userUnit?.coverage_city || userCity}
                     </Badge>
                   )}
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

            {/* Quick Actions for Supervisors */}
            <div className="space-y-6">
              {/* Backup Requests Panel */}
              <BackupRequestsSentPanel />
              <Card>
                <CardHeader>
                    <CardTitle className="text-lg">{t('coordinationActions')}</CardTitle>
                    <CardDescription>{t('supervisorCoordinationTools')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    onClick={() => navigate('/units-profiles')}
                    variant="outline" 
                    className="w-full"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    {t('manageMyUnits')}
                  </Button>
                  <RequestBackupDialog 
                    unitId={userUnit?.id || ''} 
                    unitCode={userUnit?.unit_code || ''}
                    isSupervisor={isPoliceSupervisor}
                  >
                    <Button 
                      variant="outline" 
                      className="w-full"
                      disabled={!isPoliceSupervisor && !userUnit}
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      {t('requestRegionalBackup')}
                    </Button>
                  </RequestBackupDialog>
                </CardContent>
              </Card>

              {userUnit && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">{t('unitStatus')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <UnitStatusManager 
                      unit={userUnit} 
                      onUpdate={() => fetchUserUnit()} 
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      )}
    </>
  );
};
