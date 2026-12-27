// The unit lead's page, top to bottom in the order it is needed: the current
// emergency with its next step and backup in two taps, the team, messages with
// the dispatch centre, and the unit's own status.
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MapPin, Navigation, Phone, Star } from 'lucide-react';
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
import { OUT_OF_SERVICE, stageOf } from '@/lib/unitStatus';
import { AskBackup } from './AskBackup';
import IncidentDetailDialog from './IncidentDetailDialog';
import { UnitMessages } from './UnitMessages';
import { UnitStatusManager } from './UnitStatusManager';
import { UnitSteps } from './UnitSteps';

const OPEN = ['reported', 'dispatched', 'responding', 'on_scene'];
const LIVE_MS = 15_000;

interface UnitLeadDashboardProps {
  userUnit: {
    id: string;
    unit_code: string;
    unit_name: string;
    status: string;
    service?: string | null;
    radio_frequency?: string | null;
    emergency_unit_members?: {
      id: string;
      officer_id: string;
      is_lead: boolean;
      profiles: { full_name: string | null; phone?: string | null } | null;
    }[];
  };
  onRefresh?: () => void;
}

export const UnitLeadDashboard = ({ userUnit: unit, onRefresh }: UnitLeadDashboardProps) => {
  const { t } = useTranslation('emergency');
  const { user } = useAuth();
  const { showRoute } = useMapWindow();
  const detail = useDetailParam('incident');
  const client = useQueryClient();
  const queryKey = ['unit-incidents', unit.unit_code];
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('emergency_incidents')
        .select('*')
        .contains('assigned_units', [unit.unit_code])
        .in('status', OPEN)
        .order('priority_level')
        .order('reported_at');
      if (error) throw error;
      // Who called is read apart, by whoever may know it (decrypt-incident-data)
      return (data ?? []).map((i) => ({ ...i, reporter_contact_info: undefined }));
    },
    refetchInterval: LIVE_MS,
  });
  useUnitPosition(unit.id, !OUT_OF_SERVICE.includes(unit.status));

  useEffect(() => {
    const channel = supabase
      .channel(`unit-lead-${unit.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergency_incidents' }, () => {
        void client.invalidateQueries({ queryKey: ['unit-incidents', unit.unit_code] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [client, unit.id, unit.unit_code]);

  const changed = () => { void query.refetch(); onRefresh?.(); };
  // This unit's part may be over while others still work on it
  const mine = (query.data ?? []).filter((i) => stageOf(i, unit.unit_code) !== 'resolved');
  // What the unit has started comes before what waits
  const started = (i: (typeof mine)[number]) => stageOf(i, unit.unit_code) !== 'dispatched';
  const [current, ...later] = [...mine].sort((a, b) => Number(started(b)) - Number(started(a)));
  const opened = query.data?.find((i) => i.id === detail.id);
  const typeOf = (i: { emergency_type: string }) => t(`emergencyTypeLabels.${i.emergency_type}`, { defaultValue: i.emergency_type });
  const members = [...(unit.emergency_unit_members ?? [])].sort((a, b) => Number(b.is_lead) - Number(a.is_lead));

  return (
    <div className="mx-auto max-w-3xl space-y-4" data-testid="unit-lead">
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
          {query.isSuccess && !current && <p className="text-sm text-muted-foreground">{t('leadPage.none')}</p>}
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
                    {[current.location_address, current.incident_unit, !current.location_address && current.city].filter(Boolean).join(' · ')}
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

      <Card data-testid="unit-team">
        <CardHeader className="pb-3"><CardTitle className="text-lg">{t('leadPage.team')}</CardTitle></CardHeader>
        <CardContent>
          {members.length === 0 && <p className="text-sm text-muted-foreground">{t('unitMemberManager.noMembers')}</p>}
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-medium">{m.profiles?.full_name ?? '—'}</span>
                  {m.is_lead && <Star className="h-4 w-4 shrink-0 text-gold" aria-label={t('unitMemberManager.unitLead')} />}
                </span>
                {m.officer_id !== user?.id && m.profiles?.phone && (
                  <Button asChild variant="outline" size="sm">
                    <a href={`tel:${m.profiles.phone.replace(/[^+\d]/g, '')}`} aria-label={t('supervisorPage.callLead', { name: m.profiles.full_name ?? '' })}>
                      <Phone className="mr-1 h-4 w-4" aria-hidden="true" />{t('leadPage.call')}
                    </a>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-lg">{t('leadPage.messages')}</CardTitle></CardHeader>
        <CardContent>{user && <UnitMessages unitId={unit.id} userId={user.id} />}</CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-lg">{t('unitStatus')}</CardTitle></CardHeader>
        <CardContent><UnitStatusManager unit={unit} onUpdate={changed} /></CardContent>
      </Card>

      {opened && (
        <DetailPanel open onOpenChange={(open) => { if (!open) detail.close(); }} title={t('incidentDetailsTitle')}>
          <IncidentDetailDialog incident={opened} onUpdate={changed} stacked />
        </DetailPanel>
      )}
    </div>
  );
};
