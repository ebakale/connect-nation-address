// Centre manager, "Now": what waits for a unit, towns without a dispatcher,
// backup to decide, the map and the units of the three services.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, Clock, Headset } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import IncidentList from '@/components/IncidentList';
import IncidentMap from '@/components/IncidentMap';
import { BackupNotificationsPanel } from '@/components/BackupNotificationsPanel';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { useDetailParam } from '@/hooks/useDetailParam';
import { EMERGENCY_SERVICES, serviceOf } from '@/lib/emergencyServices';
import { canonicalCity, samePlace } from '@/lib/places';
import type { PoliceDashboardContext } from '@/pages/police-dashboard/usePoliceDashboard';
import { Figure } from './Figure';
import { covers, minutesSince, useCentreUnits, useDispatchers } from './useCentre';

/** A call should have a unit on its way within these minutes */
const TARGET_MINUTES = 5;
const OUT_OF_SERVICE = ['offline', 'unavailable', 'maintenance', 'off_duty'];
const ALL = 'all';

export const NowSection = ({ police, cities }: { police: PoliceDashboardContext; cities: string[] | null }) => {
  const { t } = useTranslation('emergency');
  const { areaIncidents, fetchAreaIncidents, selectedIncident, setSelectedIncident, supervisedArea } = police;
  const [service, setService] = useState(ALL);
  const [city, setCity] = useState(ALL);
  const detail = useDetailParam('incident');
  const dispatchers = useDispatchers();
  const units = useCentreUnits();

  const ownUnits = useMemo(
    () => (units.data ?? []).filter((u) => !cities || cities.some((c) => samePlace(c, u.coverage_city))),
    [units.data, cities],
  );
  // The towns to watch: those with units or open incidents
  const towns = useMemo(() => [...new Set(
    [...ownUnits.map((u) => u.coverage_city), ...areaIncidents.map((i) => i.city)].map(canonicalCity).filter((c): c is string => !!c),
  )].sort(), [ownUnits, areaIncidents]);

  const inFilter = (s: string[], c: string | null | undefined) =>
    (service === ALL || s.includes(service)) && (city === ALL || samePlace(c, city));
  const incidents = areaIncidents.filter((i) => inFilter((i as { services?: string[] }).services ?? [], i.city));
  const shownUnits = ownUnits.filter((u) => inFilter([serviceOf(u)], u.coverage_city));
  const waiting = incidents.filter((i) => !i.assigned_units?.length)
    .sort((a, b) => a.reported_at.localeCompare(b.reported_at));

  const onDuty = (dispatchers.data ?? []).filter((d) => d.duty === 'active');
  const uncovered = dispatchers.data ? towns.filter((town) => !onDuty.some((d) => covers(d, town))) : [];
  const available = shownUnits.filter((u) => u.status === 'available').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Figure label={t('centre.now.waiting')} value={waiting.length} icon={AlertTriangle} tone={waiting.length ? 'text-destructive' : 'text-success'} />
        <Figure label={t('centre.now.open')} value={incidents.length} icon={Clock} tone="text-info" />
        <Figure label={t('centre.now.unitsFree')} value={units.data ? available : '—'} icon={CheckCircle} tone="text-success" />
        <Figure label={t('centre.now.onDuty')} value={dispatchers.data ? onDuty.length : '—'} icon={Headset} tone="text-primary" />
      </div>
      {(dispatchers.isError || units.isError) && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}

      {uncovered.length > 0 && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <Headset className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
          <div>
            <p className="font-semibold text-destructive">{t('centre.now.uncovered')}</p>
            <p>{uncovered.join(', ')}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Select value={service} onValueChange={setService}>
          <SelectTrigger className="w-full sm:w-56" aria-label={t('responseServices.label')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('centre.now.allServices')}</SelectItem>
            {EMERGENCY_SERVICES.map((s) => <SelectItem key={s} value={s}>{t(`responseServices.names.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={city} onValueChange={setCity}>
          <SelectTrigger className="w-full sm:w-56" aria-label={t('centre.city')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('centre.now.allCities')}</SelectItem>
            {towns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card data-testid="centre-waiting">
          <CardHeader>
            <CardTitle className="text-lg">{t('centre.now.waitingTitle')}</CardTitle>
            <CardDescription>{t('centre.now.waitingHint', { minutes: TARGET_MINUTES })}</CardDescription>
          </CardHeader>
          <CardContent>
            {waiting.length === 0 ? <p className="text-sm text-muted-foreground">{t('centre.now.nothingWaiting')}</p> : (
              <ul className="max-h-80 divide-y overflow-y-auto">
                {waiting.map((i) => {
                  const minutes = minutesSince(i.reported_at);
                  const dispatcher = dispatchers.data?.find((d) => d.user_id === i.assigned_operator_id);
                  return (
                    <li key={i.id}>
                      <button type="button" onClick={() => detail.open(i.id)} className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-muted/50">
                        <span className="min-w-0">
                          <span className="block font-medium">{i.incident_number} · P{i.priority_level}{(i as { is_officer_down?: boolean }).is_officer_down && <Badge variant="destructive" className="ml-2">{t('officerAlert.title')}</Badge>}</span>
                          <span className="block text-xs text-muted-foreground">
                            {[i.city ?? t('centre.noCity'), dispatcher?.full_name ?? t('centre.dispatchers.nobody')].join(' · ')}
                          </span>
                        </span>
                        <Badge variant={minutes >= TARGET_MINUTES ? 'destructive' : 'secondary'} className="shrink-0">
                          {t('centre.minutes', { value: minutes })}
                        </Badge>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t('responseServices.backupToDecide')}</CardTitle>
            <CardDescription>{t('responseServices.backupCentreHint')}</CardDescription>
          </CardHeader>
          <CardContent><BackupNotificationsPanel /></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-lg">{t('centre.now.incidents')}</CardTitle></CardHeader>
          <CardContent>
            <IncidentList incidents={incidents} onUpdate={fetchAreaIncidents} selectedIncident={selectedIncident} onSelectIncident={setSelectedIncident} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg">{t('map')}</CardTitle>
              <Button asChild variant="outline" size="sm"><Link to="/map">{t('centre.now.fullMap')}</Link></Button>
            </CardHeader>
            <CardContent>
              <MapErrorBoundary>
                <IncidentMap
                  incidents={incidents}
                  selectedIncident={selectedIncident}
                  onSelectIncident={setSelectedIncident}
                  onOpenIncident={(i) => detail.open(i.id)}
                  focusCity={city === ALL ? supervisedArea?.scope_value : city}
                />
              </MapErrorBoundary>
            </CardContent>
          </Card>

          <Card data-testid="centre-units">
            <CardHeader><CardTitle className="text-lg">{t('units')}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {EMERGENCY_SERVICES.filter((s) => service === ALL || s === service).map((s) => {
                const list = shownUnits.filter((u) => serviceOf(u) === s);
                const free = list.filter((u) => u.status === 'available').length;
                const out = list.filter((u) => OUT_OF_SERVICE.includes(u.status ?? '')).length;
                return (
                  <details key={s} className="rounded-md border p-3">
                    <summary className="cursor-pointer text-sm">
                      <span className="font-medium">{t(`responseServices.names.${s}`)}</span>
                      <span className="ml-2 text-muted-foreground">{t('centre.now.unitCounts', { free, busy: list.length - free - out, out })}</span>
                    </summary>
                    {list.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{t('centre.now.noUnits')}</p> : (
                      <ul className="mt-2 divide-y text-sm">
                        {list.map((u) => (
                          <li key={u.id} className="flex items-center justify-between gap-2 py-1.5">
                            <span>{u.unit_code} · {u.unit_name}<span className="text-muted-foreground"> · {u.coverage_city ?? t('centre.noCity')}</span></span>
                            <Badge variant={u.status === 'available' ? 'default' : 'secondary'}>
                              {t(`centre.unitStatus.${u.status}`, { defaultValue: (u.status ?? '—').replace(/_/g, ' ') })}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
