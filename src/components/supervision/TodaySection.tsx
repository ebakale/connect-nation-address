// A supervisor's day on one page: what waits for their answer, the map, their
// units and the open emergencies of their area.
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, Clock, Siren } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import IncidentList from '@/components/IncidentList';
import IncidentMap from '@/components/IncidentMap';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { UnitStatusManager } from '@/components/UnitStatusManager';
import { RequestBackupDialog } from '@/components/RequestBackupDialog';
import { BackupNotificationsPanel } from '@/components/BackupNotificationsPanel';
import { Figure } from '@/components/centre/Figure';
import { useDetailParam } from '@/hooks/useDetailParam';
import { useUserRole } from '@/hooks/useUserRole';
import { citiesInArea } from '@/lib/roleArea';
import { samePlace } from '@/lib/places';
import type { PoliceDashboardContext } from '@/pages/police-dashboard/usePoliceDashboard';
import { DecisionsCard } from './DecisionsCard';
import { UnitsCard } from './UnitsCard';
import { useAreaUnits, useDecisions, type Incident } from './useSupervision';

export const TodaySection = ({ police }: { police: PoliceDashboardContext }) => {
  const { t } = useTranslation('emergency');
  const {
    areaIncidents, dashboardStats, fetchAreaIncidents, fetchUserUnit, isAdmin, isServiceSupervisor, isPoliceSupervisor,
    seesWholeCountry, selectedIncident, setSelectedIncident, supervisedArea, user, userCity, userUnit,
  } = police;
  const { emergencyServices } = useUserRole();
  const detail = useDetailParam('incident');
  const incidents = areaIncidents as unknown as Incident[];
  const allUnits = useAreaUnits();
  const decisions = useDecisions(user?.id, isAdmin ? null : emergencyServices, incidents.map((i) => i.id));
  const { refetch } = decisions;
  // The incidents are live: what they ask for follows at once
  useEffect(() => { void refetch(); }, [areaIncidents, refetch]);

  const units = useMemo(() => {
    const cities = seesWholeCountry || isAdmin ? null : citiesInArea(supervisedArea) ?? (userCity ? [userCity] : null);
    return (allUnits.data ?? []).filter((u) => !cities || cities.some((c) => samePlace(c, u.coverage_city)));
  }, [allUnits.data, seesWholeCountry, isAdmin, supervisedArea, userCity]);

  const changed = () => { void fetchAreaIncidents(); void allUnits.refetch(); void refetch(); };
  const withoutUnit = incidents.filter((i) => !i.assigned_units?.length).length;

  return (
    <div className="space-y-6">
      <DecisionsCard decisions={decisions.data} failed={decisions.isError} units={allUnits.data ?? []} onOpen={detail.open} onChanged={changed} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Figure label={t('centre.now.waiting')} value={withoutUnit} icon={AlertTriangle} tone={withoutUnit ? 'text-destructive' : 'text-success'} />
        <Figure label={t('centre.now.open')} value={incidents.length} icon={Siren} tone="text-info" />
        <Figure label={t('centre.now.unitsFree')} value={allUnits.data ? units.filter((u) => u.status === 'available').length : '—'} icon={CheckCircle} tone="text-success" />
        <Figure label={t('avgResponseTime')} value={dashboardStats.avgResponseTime === null ? '—' : t('centre.minutes', { value: dashboardStats.avgResponseTime })} icon={Clock} tone="text-info" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-lg">{t('map')}</CardTitle></CardHeader>
          <CardContent>
            <MapErrorBoundary>
              <IncidentMap
                incidents={areaIncidents}
                units={units}
                selectedIncident={selectedIncident}
                onSelectIncident={setSelectedIncident}
                onOpenIncident={(i) => detail.open(i.id)}
                focusCity={supervisedArea?.scope_type === 'city' ? supervisedArea.scope_value : userCity}
              />
            </MapErrorBoundary>
          </CardContent>
        </Card>
        <UnitsCard
          units={units} incidents={incidents} loading={allUnits.isLoading} failed={allUnits.isError}
          canPass={isServiceSupervisor || isAdmin} userId={user?.id ?? ''} onOpen={detail.open} onChanged={changed}
        />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">{t('areaIncidents')}</CardTitle></CardHeader>
        <CardContent>
          <IncidentList incidents={areaIncidents} onUpdate={fetchAreaIncidents} selectedIncident={selectedIncident} onSelectIncident={setSelectedIncident} />
        </CardContent>
      </Card>

      {/* Needed now and then: out of the way */}
      <details className="rounded-lg border bg-card p-4">
        <summary className="cursor-pointer font-medium">{t('supervisorPage.more')}</summary>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{t('supervisorPage.history')}</h3>
            <BackupNotificationsPanel />
          </div>
          <div className="space-y-3">
            {isServiceSupervisor && (
              <RequestBackupDialog unitId={userUnit?.id || ''} unitCode={userUnit?.unit_code || ''} isSupervisor={isPoliceSupervisor}>
                <Button variant="outline" className="w-full">{t('requestRegionalBackup')}</Button>
              </RequestBackupDialog>
            )}
            <Button asChild variant="outline" className="w-full">
              <Link to="/units-profiles?tab=team">{t('dashboard:unitsProfiles.title')}</Link>
            </Button>
            {userUnit && <UnitStatusManager unit={userUnit} onUpdate={() => fetchUserUnit()} />}
          </div>
        </div>
      </details>
    </div>
  );
};
