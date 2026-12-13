// CAR administration tabs.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CARAdministrativeOverview, ResidencyVerificationManager, CARQualityMetrics, CARBulkOperations } from './components';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const CarAdminView = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const { t } = dashboard;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t('dashboard:carAdministration')}</h2>
          <p className="text-muted-foreground">{t('dashboard:manageCitizenAddressRepository')}</p>
        </div>
        <Badge variant="outline">{t('dashboard:carAdmin')}</Badge>
      </div>
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">{t('dashboard:overview')}</TabsTrigger>
          <TabsTrigger value="verification">{t('dashboard:residencyVerification')}</TabsTrigger>
          <TabsTrigger value="quality">{t('dashboard:qualityMetrics')}</TabsTrigger>
          <TabsTrigger value="operations">{t('dashboard:bulkOperations')}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <CARAdministrativeOverview />
        </TabsContent>
        <TabsContent value="verification">
          <ResidencyVerificationManager />
        </TabsContent>
        <TabsContent value="quality">
          <CARQualityMetrics />
        </TabsContent>
        <TabsContent value="operations">
          <CARBulkOperations />
        </TabsContent>
      </Tabs>
    </div>
  );
};
