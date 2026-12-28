// The incident as a dispatcher needs it: what to do now first (backup, units
// to send, the next step of each unit), then where, who called and dangers.
// Everything else waits under "More".
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BackupCard } from '@/components/dispatch/BackupCard';
import { DispatchUnits } from '@/components/DispatchUnits';
import { UnitSteps } from '@/components/UnitSteps';
import { backupToSend } from '@/lib/dispatchUnits';
import { ActivityLogCard } from './ActivityLogCard';
import { AddNoteCard } from './AddNoteCard';
import { AssignmentCard, FieldNotes } from './AssignmentCard';
import { EmergencyInfoCard } from './EmergencyInfoCard';
import { IncidentHeader } from './IncidentHeader';
import { MergeCard } from './MergeCard';
import { SafetyCard } from './SafetyCard';
import { TimelineCard } from './TimelineCard';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const DispatcherView = ({ view, onUpdate }: { view: IncidentDetailDialogContext; onUpdate?: () => void }) => {
  const { incident, t, unitNames } = view;
  const [more, setMore] = useState(false);
  const backup = backupToSend(incident);
  const sent = !!incident.assigned_units?.length;
  const changed = () => { void view.loadIncidentLogs(); onUpdate?.(); };

  return (
    <div className="space-y-4">
      <IncidentHeader view={view} stacked actions={false} />
      <BackupCard incident={incident} unitNames={unitNames} onChanged={changed} />
      {(!sent || backup || more) && (
        <section className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-3" data-testid="incident-focus-action">
          <h4 className="text-sm font-semibold">{t('dispatchUnits.title')}</h4>
          {/* Read again when backup is approved while the incident is open */}
          <DispatchUnits key={backup ?? ''} incidentId={incident.id} onSent={() => { setMore(false); changed(); }} />
        </section>
      )}
      <UnitSteps incident={incident} unitNames={unitNames} canMove={() => true} onChanged={changed} />
      {sent && !backup && !more && (
        <Button variant="outline" className="h-11 w-full" onClick={() => setMore(true)}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />{t('dispatchBoard.sendMore')}
        </Button>
      )}
      <MergeCard incident={incident} onChanged={onUpdate} when="found" />
      <EmergencyInfoCard view={view} />
      <SafetyCard view={view} />
      <FieldNotes view={view} />
      <AddNoteCard view={view} />
      <details className="rounded-lg border p-3" data-testid="incident-more">
        <summary className="cursor-pointer font-medium">{t('dispatchBoard.more')}</summary>
        <div className="mt-4 space-y-4">
          <IncidentHeader view={view} stacked actionsOnly />
          <AssignmentCard view={view} fieldNotes={false} />
          <MergeCard incident={incident} onChanged={onUpdate} when="notFound" />
          <TimelineCard view={view} />
          <ActivityLogCard view={view} />
        </div>
      </details>
    </div>
  );
};
