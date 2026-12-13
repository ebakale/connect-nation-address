// Confirm a field action on an incident.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatLocation } from './utils';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const FieldActionDialog = ({ field }: { field: UnitFieldDashboardContext }) => {
  const {
    actionDialog,
    actionNotes,
    executeFieldAction,
    setActionDialog,
    setActionNotes,
    t,
  } = field;
  return (
    <>
      {actionDialog && (
        <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {actionDialog.action.label} - {actionDialog.incident.incident_number}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="p-4 bg-muted/30 rounded">
                <p className="font-medium">{actionDialog.incident.emergency_type.replace(/_/g, ' ').toUpperCase()}</p>
                <p className="text-sm text-muted-foreground">
                  Priority {actionDialog.incident.priority_level} • {formatLocation(actionDialog.incident)}
                </p>
              </div>

              {actionDialog.action.requiresNotes && (
                <div>
                  <label className="text-sm font-medium">
                    {actionDialog.action.action === 'request_backup' ? t('fieldDashboard.reasonForBackup') : t('fieldDashboard.notes')}
                  </label>
                  <Textarea
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    placeholder={actionDialog.action.action === 'request_backup' 
                      ? t('fieldDashboard.describeBackupSituation')
                      : t('fieldDashboard.addNotesPlaceholder')
                    }
                    rows={3}
                  />
                </div>
              )}

              <Button 
                onClick={executeFieldAction} 
                className="w-full"
                disabled={actionDialog.action.requiresNotes && !actionNotes.trim()}
              >
                {t('fieldDashboard.confirmAction', { action: actionDialog.action.label })}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
