// CAR administration tabs: overview, residency verification, analytics, bulk operations.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Lock } from 'lucide-react';
import { CARAdministrativeOverview, ResidencyVerificationManager, CARQualityMetrics, CARCoverageAnalytics, CARPrivacyAnalytics, CARBulkOperations } from './components';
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
          <TabsTrigger value="analytics">{t('dashboard:analytics')}</TabsTrigger>
          <TabsTrigger value="operations">{t('dashboard:bulkOperations')}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <CARAdministrativeOverview />
        </TabsContent>
        <TabsContent value="verification">
          <ResidencyVerificationManager />
        </TabsContent>
        {/* All registry analytics on one page: coverage, quality, privacy */}
        <TabsContent value="analytics" className="space-y-10">
          <section>
            <CARCoverageAnalytics />
          </section>
          <section className="border-t pt-6">
            <CARQualityMetrics />
          </section>
          <section className="border-t pt-6 space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Lock className="h-4 w-4" />
              {t('admin:carAdministrativeOverview.privacy')}
            </h3>
            <CARPrivacyAnalytics />
          </section>
        </TabsContent>
        <TabsContent value="operations">
          <CARBulkOperations />
        </TabsContent>
      </Tabs>
    </div>
  );
};
