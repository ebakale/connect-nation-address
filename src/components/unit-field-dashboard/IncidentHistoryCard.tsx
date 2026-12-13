// Recently closed incidents.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { History } from 'lucide-react';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const IncidentHistoryCard = ({ field }: { field: UnitFieldDashboardContext }) => {
  const { incidentHistory, showHistory, t } = field;
  return (
    <>
      {showHistory && incidentHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              {t('fieldDashboard.recentIncidentHistory')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {incidentHistory.slice(0, 10).map((incident) => (
                <div key={incident.id} className="flex items-center justify-between p-2 border rounded text-sm">
                  <div>
                    <span className="font-medium">{incident.incident_number}</span>
                    <span className="ml-2 text-muted-foreground">{incident.emergency_type.replace(/_/g, ' ').toUpperCase()}</span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {incident.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
};
