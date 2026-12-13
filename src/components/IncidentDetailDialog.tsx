import { EvidenceCaptureDialog } from '@/components/EvidenceCaptureDialog';
import { IncidentDetailDialogProps } from './incident-detail-dialog/types';
import { useIncidentDetailDialog } from './incident-detail-dialog/useIncidentDetailDialog';
import { IncidentHeader } from './incident-detail-dialog/IncidentHeader';
import { AddNoteCard } from './incident-detail-dialog/AddNoteCard';
import { EmergencyInfoCard } from './incident-detail-dialog/EmergencyInfoCard';
import { AssignmentCard } from './incident-detail-dialog/AssignmentCard';
import { EvidenceCard } from './incident-detail-dialog/EvidenceCard';
import { IncidentActionButtons } from './incident-detail-dialog/IncidentActionButtons';
import { TimelineCard } from './incident-detail-dialog/TimelineCard';
import { ActivityLogCard } from './incident-detail-dialog/ActivityLogCard';

// Incident details for police staff. State and actions live in useIncidentDetailDialog; each card is its own file in ./incident-detail-dialog.
const IncidentDetailDialog = (props: IncidentDetailDialogProps) => {
  const view = useIncidentDetailDialog(props);
  const { incident, setEvidenceRefresh, setShowEvidenceCapture, showEvidenceCapture } = view;

  return (
    <div className="space-y-6">
      {/* Header with Key Information */}
      <IncidentHeader view={view} />

      {/* Evidence Capture Dialog */}
      <EvidenceCaptureDialog
        open={showEvidenceCapture}
        onOpenChange={setShowEvidenceCapture}
        incidentId={incident.id}
        incidentNumber={incident.incident_number}
        onEvidenceUploaded={() => setEvidenceRefresh(prev => prev + 1)}
      />

      {/* Add Note Section - Available for all incidents including resolved */}
      <AddNoteCard view={view} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 md:gap-4">
        {/* Column 1: Emergency Information */}
        <div className="xl:col-span-2 space-y-3 md:space-y-4">
          {/* Emergency Information - Now Primary */}
          <EmergencyInfoCard view={view} />

          {/* Assignment Information */}
          <AssignmentCard view={view} />

        {/* Evidence Section */}
        <EvidenceCard view={view} />


        {/* Action Buttons */}
        <IncidentActionButtons view={view} />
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
