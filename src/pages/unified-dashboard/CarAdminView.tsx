// CAR administration: one row of tabs (CARAdministrativeOverview), with the
// registry analytics and bulk operations added to it. Residency reviews have their
// own menu item, so they are not repeated here.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Badge } from '@/components/ui/badge';
import { Lock } from 'lucide-react';
import { CARAdministrativeOverview, CARQualityMetrics, CARCoverageAnalytics, CARPrivacyAnalytics, CARBulkOperations } from './components';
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
      <CARAdministrativeOverview
        extraTabs={[
          {
            value: 'analytics',
            label: t('dashboard:analytics'),
            // All registry analytics on one page: coverage, quality, privacy
            content: (
              <div className="space-y-10">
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
              </div>
            ),
          },
          { value: 'operations', label: t('dashboard:bulkOperations'), content: <CARBulkOperations /> },
        ]}
      />
    </div>
  );
};
