// Action buttons below the incident details.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle } from 'lucide-react';
import type { IncidentDetailDialogContext } from './useIncidentDetailDialog';

// framed: shown in its own box at the top of the panel (opened to dispatch), without the divider
export const IncidentActionButtons = ({ view, framed = false }: { view: IncidentDetailDialogContext; framed?: boolean }) => {
  const {
    availableOfficers,
    canAssignUnits,
    canComplete,
    dispatchingUnit,
    handleDispatchIncident,
    handleMarkComplete,
    incident,
    isEditing,
    setDispatchingUnit,
    t,
  } = view;
  return (
    <>
      {!isEditing && (
          <div className={framed ? 'flex flex-col gap-3' : 'flex flex-col gap-3 pt-4 border-t'}>
          {canComplete && incident.status !== 'resolved' && incident.status !== 'closed' && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleMarkComplete}>
                <CheckCircle className="h-4 w-4 mr-2" />
                {t('incidentDetails.markComplete')}
              </Button>
            </div>
          )}

          {/* Quick Action Section - Supervisor dispatcher assignment removed */}
          {canAssignUnits && (
            <div className="flex flex-col gap-2 w-full">
              <Select onValueChange={setDispatchingUnit} value={dispatchingUnit}>
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder={`${t('incidentDetails.dispatchUnit')}...`} />
                </SelectTrigger>
                <SelectContent className="bg-background z-50 max-w-[90vw]">
                  {availableOfficers.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id} className="max-w-full">
                      <div className="truncate">{unit.label}</div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                onClick={handleDispatchIncident}
                disabled={!dispatchingUnit}
                className="w-full whitespace-nowrap"
              >
                {t('incidentDetails.dispatchUnit')}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
};
