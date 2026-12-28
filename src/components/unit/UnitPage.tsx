// A crew member's page, top to bottom in the order it is needed: the current
// emergency with its next step and backup in two taps, the team, and messages
// with the dispatch centre. The unit's own status is for its lead, or for
// anybody in it while it has none.
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MapPin, Navigation } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DetailPanel } from '@/components/staff/DetailPanel';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useDetailParam } from '@/hooks/useDetailParam';
import { useMapWindow } from '@/hooks/useMapWindow';
import { useUnitPosition } from '@/hooks/useUnitPosition';
import { serviceOf } from '@/lib/emergencyServices';
import { formatUnit } from '@/lib/units';
import { OUT_OF_SERVICE, stageOf } from '@/lib/unitStatus';
import { AskBackup } from '@/components/AskBackup';
import IncidentDetailDialog from '@/components/IncidentDetailDialog';
import { UnitMessages } from '@/components/UnitMessages';
import { UnitStatusManager } from '@/components/UnitStatusManager';
import { UnitSteps } from '@/components/UnitSteps';
import { UnitTeam, useUnitTeam } from './UnitTeam';
import { useMyUnits, type MyUnit } from './useMyUnits';

const OPEN = ['reported', 'dispatched', 'responding', 'on_scene'];
const LIVE_MS = 15_000;

export const UnitPage = () => {
  const { t } = useTranslation('emergency');
  const { user } = useAuth();
  const units = useMyUnits(user?.id);
  if (units.isError) return <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>;
  if (!units.data) return null;
  if (units.data.length === 0) {
    return <Card><CardContent className="py-10 text-center text-muted-foreground">{t('leadPage.noUnit')}</CardContent></Card>;
  }
  return <Units units={units.data} onRefresh={() => void units.refetch()} />;
};

const Units = ({ units, onRefresh }: { units: MyUnit[]; onRefresh: () => void }) => {
  const { t } = useTranslation('emergency');
  const { user } = useAuth();
  const { showRoute } = useMapWindow();
  const detail = useDetailParam('incident');
  const client = useQueryClient();
  const [chosen, setChosen] = useState<string | null>(null);
  const codes = units.map((u) => u.unit_code);
  const key = codes.join(',');
  const query = useQuery({
    queryKey: ['unit-incidents', key],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('emergency_incidents')
        .select('*')
        .overlaps('assigned_units', codes)
        .in('status', OPEN)
        .order('priority_level')
        .order('reported_at');
      if (error) throw error;
      // Who called is read apart, by whoever may know it (decrypt-incident-data)
      return (data ?? []).map((i) => ({ ...i, reporter_contact_info: undefined }));
    },
    refetchInterval: LIVE_MS,
  });

  useEffect(() => {
    const channel = supabase
      .channel(`unit-page-${key}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergency_incidents' }, () => {
        void client.invalidateQueries({ queryKey: ['unit-incidents', key] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [client, key]);

  // This unit's part may be over while others still work on it
  const openOf = (code: string) => (query.data ?? []).filter((i) => i.assigned_units?.includes(code) && stageOf(i, code) !== 'resolved');
  // Of several units, the one with an emergency
  const unit = units.find((u) => u.id === chosen) ?? units.find((u) => openOf(u.unit_code).length > 0) ?? units[0];
  useUnitPosition(unit.id, !OUT_OF_SERVICE.includes(unit.status));
  const team = useUnitTeam(unit.id);
  const setsStatus = unit.isLead || (team.isSuccess && !team.data.some((m) => m.is_lead));

  const changed = () => { void query.refetch(); onRefresh(); };
  // What the unit has started comes before what waits
  const started = (i: ReturnType<typeof openOf>[number]) => stageOf(i, unit.unit_code) !== 'dispatched';
  const [current, ...later] = openOf(unit.unit_code).sort((a, b) => Number(started(b)) - Number(started(a)));
  const opened = query.data?.find((i) => i.id === detail.id);
  const typeOf = (i: { emergency_type: string }) => t(`emergencyTypeLabels.${i.emergency_type}`, { defaultValue: i.emergency_type });

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="unit-page">
      {units.length > 1 && (
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('leadPage.myUnits')}>
          {units.map((u) => {
            const waiting = openOf(u.unit_code).length;
            return (
              <Button key={u.id} variant={u.id === unit.id ? 'default' : 'outline'} aria-pressed={u.id === unit.id} className="h-auto min-h-12 whitespace-normal" onClick={() => setChosen(u.id)}>
                {u.unit_name}{waiting > 0 && <Badge variant="destructive" className="ml-2">{waiting}</Badge>}
              </Button>
            );
          })}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold">{unit.unit_name}</h2>
          <p className="text-sm text-muted-foreground">{[unit.unit_code, unit.radio_frequency && t('leadPage.radio', { channel: unit.radio_frequency })].filter(Boolean).join(' · ')}</p>
        </div>
        <Badge variant={unit.status === 'available' ? 'default' : 'secondary'} className="shrink-0">
          {t(`centre.unitStatus.${unit.status}`, { defaultValue: unit.status ?? '—' })}
        </Badge>
      </div>

      <Card className={current ? 'border-2 border-primary' : undefined} data-testid="current-incident">
        <CardHeader className="pb-3"><CardTitle className="text-lg">{t('leadPage.current')}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {query.isError && <p role="alert" className="text-sm text-destructive">{t('centre.loadFailed')}</p>}
          {query.isSuccess && !current && (
            <>
              <p className="text-sm text-muted-foreground">{t('leadPage.none')}</p>
              <AskBackup key={unit.id} incident={null} unit={unit} service={serviceOf(unit)} onChanged={changed} />
            </>
          )}
          {current && (
            <>
              <div className="space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {typeOf(current)}
                  <Badge variant={current.priority_level <= 1 ? 'destructive' : 'outline'}>P{current.priority_level}</Badge>
                  <span className="text-sm font-normal text-muted-foreground">{current.incident_number}</span>
                </p>
                {(current.location_address || current.city) && (
                  <p className="flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {[current.location_address, formatUnit(current.incident_unit, t), !current.location_address && current.city].filter(Boolean).join(' · ')}
                  </p>
                )}
                {!!current.hazards?.length && (
                  <p className="text-sm font-semibold text-destructive">⚠ {current.hazards.map((h) => t(`responseServices.hazardNames.${h}`)).join(', ')}</p>
                )}
              </div>
              <UnitSteps
                incident={current}
                canMove={(code) => code === unit.unit_code}
                unitNames={{ [unit.unit_code]: unit.unit_name }}
                onChanged={changed}
              />
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline" className="h-12" disabled={!current.location_latitude || !current.location_longitude}
                  onClick={() => showRoute({ lat: Number(current.location_latitude), lng: Number(current.location_longitude), title: current.incident_number })}
                >
                  <Navigation className="mr-2 h-5 w-5" aria-hidden="true" />{t('leadPage.navigate')}
                </Button>
                <Button variant="outline" className="h-12" onClick={() => detail.open(current.id)}>{t('leadPage.notes')}</Button>
              </div>
              <AskBackup key={current.id} incident={current} unit={unit} service={serviceOf(unit)} onChanged={changed} />
            </>
          )}
          {later.length > 0 && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm font-medium">{t('leadPage.next')}</p>
              {later.map((i) => (
                <Button key={i.id} variant="outline" className="h-11 w-full justify-between" onClick={() => detail.open(i.id)}>
                  <span className="truncate">{typeOf(i)} · {i.incident_number}</span><span>P{i.priority_level}</span>
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-lg">{t('leadPage.team')}</CardTitle></CardHeader>
        <CardContent>{user && <UnitTeam unitId={unit.id} userId={user.id} />}</CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-lg">{t('leadPage.messages')}</CardTitle></CardHeader>
        <CardContent>{user && <UnitMessages unitId={unit.id} userId={user.id} />}</CardContent>
      </Card>

      {setsStatus && (
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-lg">{t('unitStatus')}</CardTitle></CardHeader>
          <CardContent><UnitStatusManager unit={unit} onUpdate={changed} /></CardContent>
        </Card>
      )}

      {opened && (
        <DetailPanel open onOpenChange={(open) => { if (!open) detail.close(); }} title={t('incidentDetailsTitle')}>
          <IncidentDetailDialog incident={opened} onUpdate={changed} stacked />
        </DetailPanel>
      )}
    </div>
  );
};
