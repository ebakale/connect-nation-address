// Map of assigned incidents.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { TabsContent } from '@/components/ui/tabs';
import { MapPin } from 'lucide-react';
import IncidentMap from '../IncidentMap';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const MapTab = ({ field }: { field: UnitFieldDashboardContext }) => {
  const { assignments, selectedIncident, setSelectedIncident, t } = field;
  return (
    <TabsContent value="map" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {t('fieldDashboard.incidentLocations')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96 rounded-lg overflow-hidden">
            <IncidentMap 
              incidents={assignments}
              selectedIncident={selectedIncident}
              onSelectIncident={(incident) => setSelectedIncident(incident)}
            />
          </div>
        </CardContent>
      </Card>
    </TabsContent>
  );
};
