// Unit leadership tab.
// Part of PoliceDashboard (../PoliceDashboard.tsx).
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Award } from 'lucide-react';
import { UnitLeadershipDashboard } from '@/components/UnitLeadershipDashboard';
import { UnitPerformanceAnalytics } from '@/components/UnitPerformanceAnalytics';
import type { PoliceDashboardContext } from './usePoliceDashboard';

export const LeadershipTab = ({ police }: { police: PoliceDashboardContext }) => {
  const { isAdmin, isPoliceSupervisor, isUnitLead, t } = police;
  return (
    <>
      {(isPoliceSupervisor || isAdmin || isUnitLead) && (
        <TabsContent value="leadership" className="space-y-6">
          <div className="border-b pb-4">
            <div className="flex items-center gap-4 mb-2">
              <Badge variant="outline" className="flex items-center gap-2">
                <Award className="h-3 w-3" />
                {t('unitLeadershipTools')}
              </Badge>
            </div>
             <p className="text-muted-foreground">
               {t('manageUnitsPerformance')}
             </p>
          </div>

          <Tabs defaultValue="dashboard" className="space-y-4">
            <TabsList>
               <TabsTrigger value="dashboard">{t('teamManagement')}</TabsTrigger>
               <TabsTrigger value="performance">{t('performanceAnalytics')}</TabsTrigger>
            </TabsList>

            <TabsContent value="dashboard">
              <UnitLeadershipDashboard />
            </TabsContent>

            <TabsContent value="performance">
              <UnitPerformanceAnalytics />
            </TabsContent>
          </Tabs>
        </TabsContent>
      )}
    </>
  );
};
