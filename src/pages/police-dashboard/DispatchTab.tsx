// Dispatch tab: incidents, map, units, communications, metrics and backup.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { FilterTabs, FilterList, FilterTrigger, FilterContent } from '@/components/ui/filter-tabs';
import { Shield, AlertTriangle, MapPin, Bell, CheckCircle, Users, TrendingUp, MessageSquare, PhoneIncoming } from 'lucide-react';
import { useState } from 'react';
import CallIntakeDialog from '@/components/CallIntakeDialog';
import { useDetailParam } from '@/hooks/useDetailParam';
import IncidentMap from '@/components/IncidentMap';
import IncidentList from '@/components/IncidentList';
import OperatorStatusPanel from '@/components/OperatorStatusPanel';
import { UnitStatusManager } from '@/components/UnitStatusManager';
import { ResponseTimeTracker } from '@/components/ResponseTimeTracker';
import { BackupRequestsSentPanel } from '@/components/BackupRequestsSentPanel';
import { BackupNotificationsPanel } from '@/components/BackupNotificationsPanel';
import DispatcherCommunications from '@/components/DispatcherCommunications';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import type { PoliceDashboardContext } from './usePoliceDashboard';

import { useUserRole } from '@/hooks/useUserRole';
import { POLICE_ROLES, areaOfRoles } from '@/lib/roleArea';
export const DispatchTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    dashboardStats,
    fetchIncidents,
    fetchResolvedIncidents,
    fetchUserUnit,
    incidents,
    isAdmin,
    isPoliceDispatcher,
    isPoliceSupervisor,
    navigate,
    operatorSession,
    resolvedIncidents,
    selectedIncident,
    setSelectedIncident,
    setShowUnitsOverview,
    t,
    userCity,
    userUnit,
  } = police;
  // Phone calls: most emergencies arrive by phone, so taking one is one click away
  const [callOpen, setCallOpen] = useState(false);
  // A dispatcher with a region rather than a city: the map opens on the region
  const { scopesByRole } = useUserRole();
  const policeArea = areaOfRoles(scopesByRole, POLICE_ROLES)?.scope_value ?? null;
  // "View details" on the map opens the incident in the list's panel
  const [subTab, setSubTab] = useState('incidents');
  const incidentDetail = useDetailParam('incident');
  // Refresh the list and open the new incident, ready to dispatch a unit
  const openCreatedIncident = (incidentId: string) => {
    fetchIncidents();
    incidentDetail.open(incidentId);
  };
  return (
    <>
      {(isPoliceDispatcher || isAdmin) && (
        <TabsContent value="dispatch" className="space-y-4">
          {/* Header Section */}
          <div className="flex items-center justify-between gap-3">
             <p className="text-sm text-muted-foreground">
               {userCity ? `${t('coverage')}: ${userCity}` : t('allAreas')}
             </p>
             {/* Taking calls is the dispatcher's work; admins watch the board */}
             {isPoliceDispatcher && (
               <Button variant="destructive" onClick={() => setCallOpen(true)}>
                 <PhoneIncoming className="mr-2 h-4 w-4" />
                 {t('emergency:callIntake.newCall')}
               </Button>
             )}
          </div>
          <CallIntakeDialog open={callOpen} onOpenChange={setCallOpen} onCreated={openCreatedIncident} defaultCity={userCity} />

          {/* Compact Key Metrics - Improved styling */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <Card className="p-3 sm:p-4 border-l-4 border-l-destructive">
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-destructive">{dashboardStats.activeIncidents}</p>
                <p className="text-xs text-muted-foreground">{t('active')}</p>
              </div>
            </Card>
            <Card className="p-3 sm:p-4 border-l-4 border-l-success">
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-success">{dashboardStats.availableUnits ?? '—'}</p>
                <p className="text-xs text-muted-foreground">{t('units')}</p>
              </div>
            </Card>
            <Card className="p-3 sm:p-4 border-l-4 border-l-primary">
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-info">{dashboardStats.avgResponseTime === null ? '—' : `${dashboardStats.avgResponseTime}m`}</p>
                <p className="text-xs text-muted-foreground">{t('response')}</p>
              </div>
            </Card>
            <Card className="p-3 sm:p-4 border-l-4 border-l-gold">
              <div className="text-center">
                <p className="text-lg sm:text-2xl font-bold text-gold">{dashboardStats.operatorsOnline ?? '—'}</p>
                <p className="text-xs text-muted-foreground">{t('online')}</p>
              </div>
            </Card>
          </div>

          {/* Main Content Tabs */}
          <Tabs value={subTab} onValueChange={setSubTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1">
              <TabsTrigger value="incidents" className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                 {t('emergency:policeAnalytics.incidents')}
              </TabsTrigger>
              <TabsTrigger value="map" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                 {t('map')}
              </TabsTrigger>
              <TabsTrigger value="units" className="flex items-center gap-1">
                <Shield className="h-3 w-3" />
                 {t('units')}
              </TabsTrigger>
              <TabsTrigger value="communications" className="flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                {t('comms')}
              </TabsTrigger>
              <TabsTrigger value="metrics" className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                 {t('metrics')}
              </TabsTrigger>
              <TabsTrigger value="backup" className="flex items-center gap-1">
                <Bell className="h-3 w-3" />
                 {t('backup')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="incidents" className="mt-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5" />
                      {t('emergencyIncidentsTitle')}
                    </CardTitle>
                    <Badge variant="secondary" className="whitespace-nowrap">
                      {incidents.length} {t('active')} • {resolvedIncidents.length} {t('resolved')}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <FilterTabs defaultValue="active" className="w-full">
                    <FilterList>
                      <FilterTrigger value="active" className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" />
                        {t('active')} ({incidents.length})
                      </FilterTrigger>
                      <FilterTrigger value="resolved" className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4" />
                        {t('resolved')} ({resolvedIncidents.length})
                      </FilterTrigger>
                    </FilterList>

                    <FilterContent value="active" className="mt-4">
                      <IncidentList 
                        incidents={incidents}
                        onUpdate={() => {
                          fetchIncidents();
                          fetchResolvedIncidents();
                        }}
                        selectedIncident={selectedIncident}
                        onSelectIncident={(incident) => setSelectedIncident(incident)}
                        showStatusFilter={true}
                        showPriorityFilter={true}
                        isResolvedIncidents={false}
                      />
                    </FilterContent>

                    <FilterContent value="resolved" className="mt-4">
                      <IncidentList 
                        incidents={resolvedIncidents}
                        onUpdate={() => {
                          fetchIncidents();
                          fetchResolvedIncidents();
                        }}
                        selectedIncident={selectedIncident}
                        onSelectIncident={(incident) => setSelectedIncident(incident)}
                        showStatusFilter={false}
                        showPriorityFilter={true}
                        isResolvedIncidents={true}
                      />
                    </FilterContent>
                  </FilterTabs>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="map" className="mt-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    {t('liveIncidentMap')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <MapErrorBoundary>
                    <IncidentMap
                      incidents={incidents}
                      selectedIncident={selectedIncident}
                      onSelectIncident={(incident) => setSelectedIncident(incident)}
                      onOpenIncident={(incident) => {
                        setSelectedIncident(incident);
                        setSubTab('incidents');
                        incidentDetail.open(incident.id);
                      }}
                      focusCity={userCity ?? policeArea}
                    />
                  </MapErrorBoundary>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="units" className="mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">{t('unitsOverview.title')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      onClick={() => setShowUnitsOverview(true)}
                      variant="outline" 
                      className="w-full mb-4"
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      {t('viewAllUnits')}
                    </Button>
                    {userUnit && (
                      <div className="space-y-2">
                        <h4 className="font-medium">{t('myUnit')}</h4>
                        <p className="text-sm text-muted-foreground">
                          {String(userUnit.unit_name || 'Unknown Unit')} ({String(userUnit.unit_code || 'Unknown Code')})
                        </p>
                        <UnitStatusManager 
                          unit={userUnit} 
                          onUpdate={() => fetchUserUnit()} 
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">{t('emergency:unitManagementLabel')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(isPoliceSupervisor || isAdmin) && (
      <Button 
        onClick={() => navigate('/units-profiles')}
        variant="outline" 
        className="w-full mb-4"
      >
        <Users className="h-4 w-4 mr-2" />
        {t('manageUnitsProfiles')}
      </Button>
                    )}
                    <OperatorStatusPanel 
                      operatorSession={operatorSession}
                      onCallCreated={openCreatedIncident}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="communications" className="mt-4">
              <DispatcherCommunications />
            </TabsContent>

            <TabsContent value="metrics" className="mt-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    {t('responseMetrics')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponseTimeTracker showRecentOnly={false} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="backup" className="mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      {t('sentRequests')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <BackupRequestsSentPanel />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      {t('receivedNotifications')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <BackupNotificationsPanel />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </TabsContent>
      )}
    </>
  );
};
