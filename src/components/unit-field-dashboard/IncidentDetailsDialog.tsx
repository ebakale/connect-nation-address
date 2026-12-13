// Full details of the selected incident.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import IncidentDetailDialog from '../IncidentDetailDialog';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const IncidentDetailsDialog = ({ field }: { field: UnitFieldDashboardContext }) => {
  const { fetchAssignments, selectedIncident, setSelectedIncident, t } = field;
  return (
    <>
      {selectedIncident && (
        <Dialog open={!!selectedIncident} onOpenChange={() => setSelectedIncident(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
            <DialogTitle>{t('fieldDashboard.incidentDetailsTitle', { number: selectedIncident.incident_number })}</DialogTitle>
            <DialogDescription>
              {t('fieldDashboard.incidentDetailsDescription')}
            </DialogDescription>
            </DialogHeader>
            <IncidentDetailDialog
              incident={selectedIncident}
              onUpdate={() => {
                fetchAssignments();
                setSelectedIncident(null);
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
