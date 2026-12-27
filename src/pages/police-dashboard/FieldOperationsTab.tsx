// Field operations tab for officers.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { Radio } from 'lucide-react';
import { UnitFieldDashboard } from '@/components/UnitFieldDashboard';
import { UnitLeadDashboard } from '@/components/UnitLeadDashboard';
import { OfficerAlertButton } from '@/components/OfficerAlertButton';
import { UnitLeadActions } from '@/components/UnitLeadActions';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const FieldOperationsTab = ({ police }: { police: PoliceDashboardContext }) => {
  const {
    fetchUnitIncidents,
    fetchUserUnit,
    isPoliceDispatcher,
    isPoliceOperator,
    isPoliceSupervisor,
    isUnitLead,
    setShowUnitLeadDashboard,
    showUnitLeadDashboard,
    t,
    unitIncidents,
    unitLeadReady,
    userUnit,
  } = police;
  return (
    <TabsContent value="field" className="space-y-4">
      {/* Always in sight, whatever the officer has open */}
      <OfficerAlertButton />
      {!showUnitLeadDashboard && <div className="flex items-center gap-3 flex-wrap">
        <Badge variant="outline" className="flex items-center gap-2">
          <Radio className="h-3 w-3" />
           {isPoliceOperator && !isPoliceSupervisor && !isPoliceDispatcher 
             ? t('myFieldOperations')
             : t('fieldOperations')
           }
        </Badge>
        <p className="text-sm text-muted-foreground">
           {isPoliceOperator && !isPoliceSupervisor && !isPoliceDispatcher 
             ? t('manageAssignments')
             : t('manageUnitAssignments')
           }
        </p>
      </div>}

      {/* Show Unit Lead Dashboard if user is a unit lead */}
      {showUnitLeadDashboard && isUnitLead && userUnit && (
        <UnitLeadDashboard 
          userUnit={userUnit}
          onRefresh={() => {
            fetchUserUnit();
            fetchUnitIncidents();
          }}
        />
      )}

      {/* The field dashboard for everyone else, once it is known that they are not a lead */}
      {!showUnitLeadDashboard && (unitLeadReady || !isPoliceOperator) && (
        <UnitFieldDashboard 
          unitIncidents={unitIncidents} 
          isFieldOperatorMode={isPoliceOperator && !isPoliceSupervisor && !isPoliceDispatcher}
        />
      )}

      {/* Unit Lead Actions Panel */}
      {isUnitLead && !showUnitLeadDashboard && (
        <UnitLeadActions 
          onOpenUnitDashboard={() => setShowUnitLeadDashboard(true)}
        />
      )}

    </TabsContent>
  );
};
