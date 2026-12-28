import { EvidenceCaptureDialog } from '@/components/EvidenceCaptureDialog';
import { IncidentDetailDialogProps } from './incident-detail-dialog/types';
import { useIncidentDetailDialog } from './incident-detail-dialog/useIncidentDetailDialog';
import { IncidentHeader } from './incident-detail-dialog/IncidentHeader';
import { AddNoteCard } from './incident-detail-dialog/AddNoteCard';
import { EmergencyInfoCard } from './incident-detail-dialog/EmergencyInfoCard';
import { AssignmentCard } from './incident-detail-dialog/AssignmentCard';
import { SafetyCard } from './incident-detail-dialog/SafetyCard';
import { MergeCard } from './incident-detail-dialog/MergeCard';
import { EvidenceCard } from './incident-detail-dialog/EvidenceCard';
import { UnitSteps } from '@/components/UnitSteps';
import { IncidentActionButtons } from './incident-detail-dialog/IncidentActionButtons';
import { TimelineCard } from './incident-detail-dialog/TimelineCard';
import { ActivityLogCard } from './incident-detail-dialog/ActivityLogCard';
import { BackupCard } from '@/components/dispatch/BackupCard';
import { AskBackup } from '@/components/AskBackup';
import { serviceOf } from '@/lib/emergencyServices';
import { CrewView } from './incident-detail-dialog/CrewView';
import { DispatcherView } from './incident-detail-dialog/DispatcherView';
import { cn } from '@/lib/utils';

// Incident details for emergency staff. State and actions live in useIncidentDetailDialog; each card is its own file in ./incident-detail-dialog.
const IncidentDetailDialog = (props: IncidentDetailDialogProps) => {
  const view = useIncidentDetailDialog(props);
  const { incident, setEvidenceRefresh, setShowEvidenceCapture, showEvidenceCapture } = view;

  // People who only dispatch get their own order; those with other roles too keep all their tools
  if (view.isPoliceDispatcher && !view.isPoliceOperator && !view.isPoliceSupervisor && !view.isAdmin && !view.isResolved) {
    return <DispatcherView view={view} onUpdate={props.onUpdate} />;
  }

  const evidenceCapture = (
    <EvidenceCaptureDialog
      open={showEvidenceCapture}
      onOpenChange={setShowEvidenceCapture}
      incidentId={incident.id}
      incidentNumber={incident.incident_number}
      onEvidenceUploaded={() => setEvidenceRefresh(prev => prev + 1)}
    />
  );
  // The same for a crew: the next step first, and the rest at hand
  if (view.isPoliceOperator && !view.isPoliceDispatcher && !view.isPoliceSupervisor && !view.isAdmin && !view.isResolved) {
    return <>{evidenceCapture}<CrewView view={view} onUpdate={props.onUpdate} /></>;
  }
  // A supervisor asks another service for help on behalf of the first unit sent
  const asking = view.isServiceSupervisor && !view.isResolved ? incident.assigned_units?.[0] : undefined;

  return (
    <div className="space-y-6">
      {/* Header with Key Information */}
      <IncidentHeader view={view} stacked={props.stacked} />
      {/* The next step of each unit, one button at a time */}
      {!view.isResolved && (
        <UnitSteps
          incident={incident}
          unitNames={view.unitNames}
          canMove={(unit) => view.isPoliceDispatcher || view.isAdmin || view.userUnits.includes(unit)}
          onChanged={() => { void view.loadIncidentLogs(); props.onUpdate?.(); }}
        />
      )}
      {asking && <AskBackup key={incident.id} incident={incident} unit={{ unit_code: asking }} service={serviceOf({ service: view.emergencyServices[0] })} onChanged={() => props.onUpdate?.()} />}
      {view.canAssignUnits && <BackupCard incident={incident} unitNames={view.unitNames} onChanged={() => props.onUpdate?.()} />}
      {/* Opened from My work to dispatch: the dispatch controls first */}
      {props.focusAction === 'dispatch' && view.canAssignUnits && (
        <div data-testid="incident-focus-action" className="rounded-lg border border-primary/40 bg-primary/5 p-3">
          <IncidentActionButtons view={view} framed />
        </div>
      )}

      {evidenceCapture}

      {/* Services attending, command at the scene and dangers */}
      <SafetyCard view={view} />

      {/* Several reports of the same emergency */}
      <MergeCard incident={incident} onChanged={props.onUpdate} />

      {/* Add Note Section - Available for all incidents including resolved */}
      <AddNoteCard view={view} />

      <div className={cn('grid grid-cols-1 gap-3 md:gap-4', !props.stacked && 'xl:grid-cols-3')}>
        {/* Column 1: Emergency Information */}
        <div className={cn('space-y-3 md:space-y-4', !props.stacked && 'xl:col-span-2')}>
          {/* Emergency Information - Now Primary */}
          <EmergencyInfoCard view={view} />

          {/* Assignment Information */}
          <AssignmentCard view={view} />

        {/* Evidence Section */}
        {view.canSeeEvidence && <EvidenceCard view={view} />}


        {/* Action Buttons (shown at the top instead when opened to dispatch) */}
        {!(props.focusAction === 'dispatch' && view.canAssignUnits) && <IncidentActionButtons view={view} />}
      </div>

      {/* Right Column - Timeline and Detailed Logs */}
      <div className="space-y-3 md:space-y-4">
        <TimelineCard view={view} />

        {/* Detailed Activity Log */}
        <ActivityLogCard view={view} />
      </div>
      </div>
    </div>
  );
};

export default IncidentDetailDialog;
