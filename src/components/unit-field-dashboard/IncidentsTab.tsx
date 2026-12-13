// Active incidents assigned to the unit.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TabsContent } from '@/components/ui/tabs';
import { AlertTriangle, MapPin, ArrowRight } from 'lucide-react';
import type { UnitFieldDashboardContext } from './useUnitFieldDashboard';

export const IncidentsTab = ({ field }: { field: UnitFieldDashboardContext }) => {
  const { assignments, setSelectedIncident, t } = field;
  return (
    <TabsContent value="incidents" className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            {t('fieldDashboard.currentAssignments')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {assignments.length > 0 ? (
            <div className="space-y-2">
              {assignments.map((incident) => (
                <div 
                  key={incident.id} 
                  className="border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedIncident(incident)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${
                        incident.priority_level === 1 ? 'bg-red-500' :
                        incident.priority_level === 2 ? 'bg-orange-500' :
                        incident.priority_level === 3 ? 'bg-yellow-500' : 'bg-blue-500'
                      }`} />
                      <div>
                        <p className="font-medium">{incident.incident_number}</p>
                        <p className="text-sm text-muted-foreground">{t(`fieldDashboard.emergencyTypes.${incident.emergency_type}`) || incident.emergency_type.replace(/_/g, ' ').toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{t(`fieldDashboard.statuses.${incident.status}`) || incident.status}</Badge>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>

                  {incident.location_address && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{t('common:navigation.address')}: {(() => {
                        const sanitizeAddressDisplay = (input?: string) => {
                          if (!input) return '';
                          return input.replace(/^\s*(Emergency Location|Dirección)\s*:\s*/i, '').trim();
                        };
                        return sanitizeAddressDisplay(incident.location_address);
                      })()}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">No active assignments</p>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
};
