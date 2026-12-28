// How the supervisor's units did in a period: one table, a line for each unit.
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, Clock, Siren } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Figure } from '@/components/centre/Figure';
import { PeriodSelect } from '@/components/centre/PeriodSelect';
import { supabase } from '@/integrations/supabase/client';
import { arrivalMinutes, median } from '@/lib/unitPerformance';
import { samePlace } from '@/lib/places';
import { stageOf } from '@/lib/unitStatus';
import { useAreaUnits } from './useSupervision';

const PAGE = 1000;

const useAttended = (days: number) => useQuery({
  queryKey: ['supervision', 'performance', days],
  queryFn: async () => {
    const from = new Date(Date.now() - days * 86_400_000).toISOString();
    const read = (start: number) => supabase
      .from('emergency_incidents')
      .select('id, status, assigned_units, unit_progress, dispatched_at, responded_at')
      .gte('reported_at', from)
      .is('merged_into_id', null)
      .order('id')
      .range(start, start + PAGE - 1);
    // The server gives a thousand at most each time
    const rows: NonNullable<Awaited<ReturnType<typeof read>>['data']> = [];
    for (;;) {
      const { data, error } = await read(rows.length);
      if (error) throw error;
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < PAGE) return rows;
    }
  },
});

/** cities: the towns of the area; null for the whole country */
export const PerformanceSection = ({ cities }: { cities: string[] | null }) => {
  const { t } = useTranslation('emergency');
  const [days, setDays] = useState(30);
  const units = useAreaUnits();
  const attended = useAttended(days);

  const { rows, totals } = useMemo(() => {
    const own = (units.data ?? []).filter((u) => !cities || cities.some((c) => samePlace(c, u.coverage_city)));
    const codes = new Set(own.map((u) => u.unit_code));
    const mine = (attended.data ?? []).filter((i) => i.assigned_units?.some((code) => codes.has(code)));
    const times: number[] = [];
    const list = own.map((unit) => {
      const cases = mine.filter((i) => i.assigned_units?.includes(unit.unit_code));
      const minutes = cases.map((i) => arrivalMinutes(i, unit.unit_code)).filter((m): m is number => m !== null);
      times.push(...minutes);
      return { unit, cases: cases.length, closed: cases.filter((i) => stageOf(i, unit.unit_code) === 'resolved').length, arrival: median(minutes) };
    });
    return {
      rows: list.sort((a, b) => b.cases - a.cases || a.unit.unit_code.localeCompare(b.unit.unit_code)),
      // An emergency with two units counts once here
      totals: { cases: mine.length, closed: mine.filter((i) => ['resolved', 'closed'].includes(i.status)).length, arrival: median(times) },
    };
  }, [units.data, attended.data, cities]);

  const ready = units.isSuccess && attended.isSuccess;
  const minutes = (value: number | null) => (value === null ? '—' : t('centre.minutes', { value }));

  return (
    <div className="space-y-6">
      <PeriodSelect days={days} onChange={setDays} />
      {(units.isError || attended.isError) && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Figure label={t('performancePage.cases')} value={ready ? totals.cases : '—'} icon={Siren} tone="text-info" />
        <Figure label={t('performancePage.closed')} value={ready ? totals.closed : '—'} icon={CheckCircle} tone="text-success" />
        <Figure label={t('performancePage.arrival')} value={ready ? minutes(totals.arrival) : '—'} icon={Clock} tone="text-primary" />
      </div>
      <Card data-testid="unit-performance">
        <CardHeader>
          <CardTitle className="text-lg">{t('performancePage.byUnit')}</CardTitle>
          <CardDescription>{t('performancePage.hint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {ready && rows.length === 0 && <p className="text-sm text-muted-foreground">{t('centre.now.noUnits')}</p>}
          {ready && rows.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('units')}</TableHead>
                  <TableHead>{t('centre.city')}</TableHead>
                  <TableHead className="text-right">{t('performancePage.cases')}</TableHead>
                  <TableHead className="text-right">{t('performancePage.closed')}</TableHead>
                  <TableHead className="text-right">{t('performancePage.arrival')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.unit.id}>
                    <TableCell className="font-medium">{r.unit.unit_code} · {r.unit.unit_name}</TableCell>
                    <TableCell>{r.unit.coverage_city ?? t('centre.noCity')}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.cases}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.closed}</TableCell>
                    <TableCell className="text-right tabular-nums">{minutes(r.arrival)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
