// The dispatcher's emergencies, in the order they need something done:
// colleagues in danger, those without a unit, approved backup to send, and
// those under way with the step of each unit.
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { possibleDuplicateIds } from '@/lib/incidentDuplicates';
import { backupToSend } from '@/lib/dispatchUnits';
import { stageOf } from '@/lib/unitStatus';
import { minutesSince } from '@/components/centre/useCentre';
import type { Incident } from '@/components/supervision/useSupervision';

/** A call should have a unit on its way within these minutes */
const TARGET_MINUTES = 5;
const GROUPS = ['danger', 'waiting', 'backup', 'underWay'] as const;
type Group = (typeof GROUPS)[number];

const groupOf = (i: Incident): Group =>
  i.is_officer_down ? 'danger' : !i.assigned_units?.length ? 'waiting' : backupToSend(i) ? 'backup' : 'underWay';

/** The most urgent first, then the one that waits longest */
const byNeed = (a: Incident, b: Incident) => a.priority_level - b.priority_level || a.reported_at.localeCompare(b.reported_at);

interface ToDoListProps {
  incidents: Incident[];
  openId: string | null;
  onOpen: (incident: Incident) => void;
}

export const ToDoList = ({ incidents, openId, onOpen }: ToDoListProps) => {
  const { t } = useTranslation('emergency');
  const duplicates = useMemo(() => possibleDuplicateIds(incidents), [incidents]);
  const sorted = useMemo(() => [...incidents].sort(byNeed), [incidents]);

  return (
    <Card data-testid="to-do">
      <CardHeader className="pb-3"><CardTitle className="text-lg">{t('dispatchBoard.toDo')}</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        {incidents.length === 0 && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle className="h-5 w-5 text-success" aria-hidden="true" />{t('dispatchBoard.nothing')}
          </p>
        )}
        {GROUPS.map((group) => {
          const rows = sorted.filter((i) => groupOf(i) === group);
          if (rows.length === 0) return null;
          const urgent = group !== 'underWay';
          return (
            <section key={group} data-testid={`to-do-${group}`}>
              <h3 className={cn('mb-2 flex items-center gap-2 text-sm font-semibold', urgent && 'text-destructive')}>
                {t(`dispatchBoard.groups.${group}`)}
                <Badge variant={urgent ? 'destructive' : 'secondary'}>{rows.length}</Badge>
              </h3>
              <ul className="space-y-2">
                {rows.map((i) => {
                  const backup = backupToSend(i);
                  const waited = minutesSince(backup && group === 'backup' ? i.backup_approved_at ?? i.reported_at : i.reported_at);
                  const asked = i.backup_requested && ['pending', 'acknowledged', 'escalated'].includes(i.backup_request_status ?? 'pending');
                  return (
                    <li key={i.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(i)}
                        className={cn(
                          'w-full rounded-lg border p-3 text-left hover:bg-muted/50',
                          urgent && 'border-l-4 border-l-destructive',
                          openId === i.id && 'border-primary bg-primary/5',
                        )}
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block font-semibold">{t(`emergencyTypeLabels.${i.emergency_type}`, { defaultValue: i.emergency_type })}</span>
                            <span className="block truncate text-sm text-muted-foreground">
                              {[i.location_address || i.incident_uac, i.city].filter(Boolean).join(' · ') || t('dispatchBoard.noPlace')}
                            </span>
                            <span className="block text-xs text-muted-foreground">{i.incident_number}</span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1">
                            <Badge variant={i.priority_level <= 1 ? 'destructive' : 'outline'}>P{i.priority_level}</Badge>
                            <Badge variant={group === 'waiting' && waited >= TARGET_MINUTES ? 'destructive' : 'secondary'}>{t('centre.minutes', { value: waited })}</Badge>
                          </span>
                        </span>
                        {(i.is_officer_down || backup || asked || duplicates.has(i.id) || !!i.hazards?.length) && (
                          <span className="mt-2 flex flex-wrap gap-1">
                            {i.is_officer_down && <Badge variant="destructive">{t('officerAlert.title')}</Badge>}
                            {backup && <Badge variant="destructive">{t('dispatchBoard.sendBackup', { service: t(`responseServices.short.${backup}`) })}</Badge>}
                            {asked && <Badge variant="warning">{t('dispatchBoard.backupAsked', { service: t(`responseServices.short.${i.backup_service ?? 'police'}`) })}</Badge>}
                            {duplicates.has(i.id) && <Badge variant="warning">{t('merge.possibleDuplicate')}</Badge>}
                            {i.hazards?.map((h) => <Badge key={h} variant="destructive">{t(`responseServices.hazardNames.${h}`)}</Badge>)}
                          </span>
                        )}
                        {!!i.assigned_units?.length && (
                          <span className="mt-2 flex flex-wrap gap-1">
                            {i.assigned_units.map((u) => <Badge key={u} variant="outline">{u} · {t(`unitSteps.stage.${stageOf(i, u)}`)}</Badge>)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </CardContent>
    </Card>
  );
};
