// Incident number, status and quick actions.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Calendar, Edit, Radio, Camera, ExternalLink } from 'lucide-react';
import { RequestBackupDialog } from '@/components/RequestBackupDialog';
import { IncidentStatusUpdateDialog } from '@/components/IncidentStatusUpdateDialog';
import { getStatusColor, getPriorityColor } from './utils';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';
import { cn } from '@/lib/utils';

export const IncidentHeader = ({ view, stacked = false, actions = true, actionsOnly = false }: {
  view: IncidentDetailDialogContext;
  stacked?: boolean;
  /** Without the buttons */
  actions?: boolean;
  /** Only the buttons */
  actionsOnly?: boolean;
}) => {
  const {
    canReopenIncident,
    canRequestBackup,
    canUpdateStatus,
    handleNavigate,
    handleReopenIncident,
    hideResolvedOption,
    incident,
    isPoliceOperator,
    isResolved,
    onUpdate,
    setShowEvidenceCapture,
    t,
  } = view;
  const buttons = (
    <div className="flex flex-wrap gap-1 sm:gap-2">
      {/* Navigation Button */}
      {incident.location_latitude && incident.location_longitude && (
        <Button variant="outline" size="sm" className="text-xs" onClick={handleNavigate}>
          <ExternalLink className="h-3 w-3 mr-1" />
          {t('navigation.navigate')}
        </Button>
      )}

      {/* Evidence Capture Button */}
      {isPoliceOperator && !isResolved && (
        <Button variant="outline" size="sm" className="text-xs" onClick={() => setShowEvidenceCapture(true)}>
          <Camera className="h-3 w-3 mr-1" />
          {t('evidence.capture')}
        </Button>
      )}

      {canRequestBackup && (
        <RequestBackupDialog incidentId={incident.id}>
          <Button variant="outline" size="sm" className="text-xs">
            <Radio className="h-3 w-3 mr-1" />
            {t('backup')}
          </Button>
        </RequestBackupDialog>
      )}

      {canUpdateStatus && (
        <IncidentStatusUpdateDialog incident={incident} onUpdate={onUpdate} hideResolvedOption={hideResolvedOption}>
          <Button variant="outline" size="sm" className="text-xs">
            <Edit className="h-3 w-3 mr-1" />
            {t('status')}
          </Button>
        </IncidentStatusUpdateDialog>
      )}

      {canReopenIncident && (
        <Button variant="outline" size="sm" className="text-xs" onClick={handleReopenIncident}>
          <AlertTriangle className="h-3 w-3 mr-1" />
          {t('reopen')}
        </Button>
      )}
    </div>
  );
  if (actionsOnly) return buttons;
  return (
    <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-3 sm:p-4 md:p-6 rounded-lg border border-primary/20">
      <div className={cn('flex flex-col gap-3 md:gap-4', !stacked && 'xl:flex-row xl:items-center xl:justify-between')}>
        <div className="space-y-2">
          <div className="flex items-center gap-1 sm:gap-3 overflow-x-auto pb-1">
            <Badge variant="outline" className="font-mono text-xs sm:text-base px-2 sm:px-3 py-1 whitespace-nowrap shrink-0">
              {incident.incident_number}
            </Badge>
            <Badge variant="secondary" className={`${getStatusColor(incident.status)} text-xs sm:text-sm whitespace-nowrap shrink-0`}>
              {t(`statusLabels.${incident.status}`)}
            </Badge>
            <Badge variant="outline" className={`${getPriorityColor(incident.priority_level)} text-xs sm:text-sm whitespace-nowrap shrink-0`}>
              {t('priorityLevel', { level: incident.priority_level })}
            </Badge>
          </div>
          <h3 className="text-xl font-semibold capitalize text-primary">
            {t(`emergencyTypeLabels.${incident.emergency_type}`, incident.emergency_type.replace(/_/g, ' ').toUpperCase())}
          </h3>
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {t('reported')}: {new Date(incident.reported_at).toLocaleString()}
          </p>
        </div>

        {actions && buttons}
      </div>
    </div>
  );
};
