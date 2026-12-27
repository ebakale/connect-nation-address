// Centre manager, "Results": the centre's own times (call to first unit sent),
// backup answered late, closed incidents, and how the units did.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Clock, PhoneIncoming, Shield } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import IncidentList from '@/components/IncidentList';
import PoliceAnalytics from '@/components/PoliceAnalytics';
import { ResponseTimeTracker } from '@/components/ResponseTimeTracker';
import { EMERGENCY_SERVICES } from '@/lib/emergencyServices';
import type { PoliceDashboardContext } from '@/pages/police-dashboard/usePoliceDashboard';
import { Figure } from './Figure';
import { PeriodSelect } from './PeriodSelect';
import { useCentreFigures, type FigureRow } from './useCentre';

export const ResultsSection = ({ police }: { police: PoliceDashboardContext }) => {
  const { t } = useTranslation('emergency');
  const { fetchResolvedIncidents, resolvedIncidents, seesWholeCountry, selectedIncident, setSelectedIncident } = police;
  const [days, setDays] = useState(7);
  const { data, isError } = useCentreFigures(days);
  const minutes = (value: number | null | undefined) => (value === null || value === undefined ? '—' : t('centre.minutes', { value }));
  const serviceName = (name: string | null) =>
    (EMERGENCY_SERVICES as readonly string[]).includes(name ?? '') ? t(`responseServices.names.${name}`) : name ?? '—';

  return (
    <div className="space-y-6">
      <PeriodSelect days={days} onChange={setDays} />
      {isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Figure label={t('centre.results.received')} value={data?.incidents ?? '—'} icon={PhoneIncoming} tone="text-info" />
        <Figure label={t('centre.results.median')} value={minutes(data?.median_minutes)} icon={Clock} tone="text-primary" />
        <Figure label={t('centre.results.over5')} value={data ? `${data.over_5} / ${data.sent}` : '—'} icon={AlertTriangle} tone="text-destructive" />
        <Figure label={t('centre.results.backupLate')} value={data ? `${data.backup.late} / ${data.backup.requests}` : '—'} icon={Shield} tone="text-destructive" />
      </div>
      <p className="text-sm text-muted-foreground">{t('centre.results.medianHint')}</p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Breakdown title={t('centre.results.byDispatcher')} rows={data?.by_dispatcher} name={(n) => n ?? t('centre.dispatchers.nobody')} minutes={minutes} />
        <Breakdown title={t('centre.results.byCity')} rows={data?.by_city} name={(n) => n ?? t('centre.noCity')} minutes={minutes} />
        <Breakdown title={t('centre.results.byService')} hint={t('centre.results.byServiceHint')} rows={data?.by_service} name={serviceName} minutes={minutes} />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('responseTimeMetrics')}</CardTitle>
            <CardDescription>{t('centre.results.unitTimes')}</CardDescription>
          </CardHeader>
          <CardContent><ResponseTimeTracker showRecentOnly={false} /></CardContent>
        </Card>
      </div>

      <Card data-testid="centre-closed">
        <CardHeader>
          <CardTitle className="text-lg">{t('centre.results.closed')}</CardTitle>
          <CardDescription>{t('centre.results.closedHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <IncidentList incidents={resolvedIncidents} onUpdate={fetchResolvedIncidents} selectedIncident={selectedIncident}
            onSelectIncident={setSelectedIncident} showStatusFilter={false} isResolvedIncidents />
        </CardContent>
      </Card>
      {/* These figures come for the whole country only */}
      {seesWholeCountry && <PoliceAnalytics />}
    </div>
  );
};

const Breakdown = ({ title, hint, rows, name, minutes }: {
  title: string; hint?: string; rows?: FigureRow[]; name: (n: string | null) => string; minutes: (v: number | null) => string;
}) => {
  const { t } = useTranslation('emergency');
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {hint && <CardDescription>{hint}</CardDescription>}
      </CardHeader>
      <CardContent>
        {!rows?.length ? <p className="text-sm text-muted-foreground">{t('centre.results.nothing')}</p> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead />
                <TableHead className="text-right">{t('centre.results.cases')}</TableHead>
                <TableHead className="text-right">{t('centre.results.closedCount')}</TableHead>
                <TableHead className="text-right">{t('centre.results.time')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{name(r.name)}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.incidents}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.closed}</TableCell>
                  <TableCell className="text-right tabular-nums">{minutes(r.median_minutes)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
