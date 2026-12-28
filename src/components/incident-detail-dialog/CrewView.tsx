// The incident as a crew needs it: its next step, where and what, the dangers,
// then notes and photographs. Everything else waits under "More".
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UnitSteps } from '@/components/UnitSteps';
import { ActivityLogCard } from './ActivityLogCard';
import { AddNoteCard } from './AddNoteCard';
import { AssignmentCard, FieldNotes } from './AssignmentCard';
import { EmergencyInfoCard } from './EmergencyInfoCard';
import { EvidenceCard } from './EvidenceCard';
import { IncidentHeader } from './IncidentHeader';
import { SafetyCard } from './SafetyCard';
import { TimelineCard } from './TimelineCard';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

export const CrewView = ({ view, onUpdate }: { view: IncidentDetailDialogContext; onUpdate?: () => void }) => {
  const { incident, t, unitNames, userUnits } = view;
  return (
    <div className="space-y-4">
      <IncidentHeader view={view} stacked actions={false} />
      <UnitSteps
        incident={incident}
        unitNames={unitNames}
        canMove={(unit) => userUnits.includes(unit)}
        onChanged={() => { void view.loadIncidentLogs(); onUpdate?.(); }}
      />
      <EmergencyInfoCard view={view} />
      <SafetyCard view={view} />
      <Button className="h-12 w-full text-base" variant="outline" onClick={() => view.setShowEvidenceCapture(true)}>
        <Camera className="mr-2 h-5 w-5" aria-hidden="true" />{t('leadPage.photo')}
      </Button>
      <AddNoteCard view={view} />
      <FieldNotes view={view} />
      {view.canSeeEvidence && <EvidenceCard view={view} />}
      <details className="rounded-lg border p-3" data-testid="incident-more">
        <summary className="cursor-pointer font-medium">{t('leadPage.more')}</summary>
        <div className="mt-4 space-y-4">
          <AssignmentCard view={view} fieldNotes={false} />
          <TimelineCard view={view} />
          <ActivityLogCard view={view} />
        </div>
      </details>
    </div>
  );
};
