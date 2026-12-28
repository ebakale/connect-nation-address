// The dispatcher's page, without sections: new calls, what needs doing now, the
// map with emergencies and units, the free units, messages, and closed cases.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { useMemo, useState } from 'react';
import { PhoneIncoming } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TabsContent } from '@/components/ui/tabs';
import CallIntakeDialog from '@/components/CallIntakeDialog';
import IncidentDetailDialog from '@/components/IncidentDetailDialog';
import IncidentList from '@/components/IncidentList';
import IncidentMap from '@/components/IncidentMap';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { DetailPanel } from '@/components/staff/DetailPanel';
import { DispatchMessages } from '@/components/dispatch/DispatchMessages';
import { DutySwitch } from '@/components/dispatch/DutySwitch';
import { ToDoList } from '@/components/dispatch/ToDoList';
import { UnitsList } from '@/components/dispatch/UnitsList';
import { useAreaUnits, type Incident } from '@/components/supervision/useSupervision';
import { useDetailParam } from '@/hooks/useDetailParam';
import { useUserRole } from '@/hooks/useUserRole';
import { POLICE_ROLES, areaOfRoles } from '@/lib/roleArea';
import { samePlace } from '@/lib/places';
import type { PoliceDashboardContext } from './usePoliceDashboard';

const DispatchBoard = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    dispatchCities, fetchIncidents, fetchResolvedIncidents, incidents, isAdmin, isPoliceDispatcher, operatorSession,
    resolvedIncidents, selectedIncident, setOperatorSession, setSelectedIncident, t, user, userCity,
  } = police;
  const [callOpen, setCallOpen] = useState(false);
  const detail = useDetailParam('incident');
  // A dispatcher with a region rather than a city: the map opens on the region
  const { scopesByRole } = useUserRole();
  const area = areaOfRoles(scopesByRole, POLICE_ROLES)?.scope_value ?? null;

  const allUnits = useAreaUnits();
  const units = useMemo(() => {
    const cities = isAdmin ? null : userCity ? [userCity] : dispatchCities;
    return (allUnits.data ?? []).filter((u) => !cities || cities.some((c) => samePlace(c, u.coverage_city)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dispatchCities is a new list every time, with the same towns
  }, [allUnits.data, isAdmin, userCity, dispatchCities?.join()]);

  const refresh = () => { void fetchIncidents(); void fetchResolvedIncidents(); void allUnits.refetch(); };
  const opened = incidents.find((i) => i.id === detail.id);
  const open = (incident: (typeof incidents)[number]) => { setSelectedIncident(incident); detail.open(incident.id); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {/* Taking calls is the dispatcher's work; admins watch the board */}
        {isPoliceDispatcher && (
          <Button variant="destructive" className="h-14 px-8 text-lg font-bold" onClick={() => setCallOpen(true)}>
            <PhoneIncoming className="mr-3 h-6 w-6" aria-hidden="true" />{t('emergency:callIntake.newCall')}
          </Button>
        )}
        {user && <DispatchMessages units={units} userId={user.id} />}
        <div className="ml-auto flex flex-wrap items-center gap-4">
          <span className="text-sm text-muted-foreground">{userCity ?? area ?? t('allAreas')}</span>
          {isPoliceDispatcher && <DutySwitch session={operatorSession} onChanged={(s) => setOperatorSession({ ...operatorSession, ...s })} />}
        </div>
      </div>
      {/* The new incident opens, ready to send a unit */}
      <CallIntakeDialog open={callOpen} onOpenChange={setCallOpen} onCreated={(id) => { refresh(); detail.open(id); }} defaultCity={userCity} />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <ToDoList incidents={incidents as unknown as Incident[]} openId={detail.id} onOpen={(i) => open(i as unknown as (typeof incidents)[number])} />
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-lg">{t('map')}</CardTitle></CardHeader>
            <CardContent>
              <MapErrorBoundary>
                <IncidentMap
                  incidents={incidents} units={units} selectedIncident={selectedIncident}
                  onSelectIncident={setSelectedIncident} onOpenIncident={open} focusCity={userCity ?? area}
                />
              </MapErrorBoundary>
            </CardContent>
          </Card>
          <UnitsList units={units} loading={allUnits.isLoading} failed={allUnits.isError} />
        </div>
      </div>

      <details className="rounded-lg border bg-card p-4" data-testid="closed-incidents">
        <summary className="cursor-pointer text-sm font-medium">{t('emergency:dispatchBoard.closed', { count: resolvedIncidents.length })}</summary>
        <div className="mt-4">
          <IncidentList
            incidents={resolvedIncidents} onUpdate={refresh} selectedIncident={selectedIncident} onSelectIncident={setSelectedIncident}
            showStatusFilter={false} isResolvedIncidents
          />
        </div>
      </details>

      {opened && (
        <DetailPanel open onOpenChange={(isOpen) => { if (!isOpen) detail.close(); }} title={t('emergency:incidentDetailsTitle')}>
          <IncidentDetailDialog
            key={opened.id} incident={opened} onUpdate={refresh} hideResolvedOption stacked
            focusAction={!opened.assigned_units?.length ? 'dispatch' : undefined}
          />
        </DetailPanel>
      )}
    </div>
  );
};

export const DispatchTab = ({ police }: { police: PoliceDashboardContext }) =>
  police.isPoliceDispatcher || police.isAdmin ? (
    <TabsContent value="dispatch"><DispatchBoard police={police} /></TabsContent>
  ) : null;
