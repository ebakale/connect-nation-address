// System statistics for verifiers and registrars.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, Database, Network, Home } from 'lucide-react';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const OperationalOverview = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const {
    isAdmin,
    isRegistrar,
    isVerifier,
    t,
    unifiedStats,
  } = dashboard;
  return (
    <>
      {((isVerifier || isRegistrar) && !isAdmin) && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-primary">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:narAddresses')}</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{unifiedStats.totalNARAddresses}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:nationalRegistry')}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-secondary">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:carAddresses')}</CardTitle>
                <Home className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{unifiedStats.totalCARAddresses}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:citizenAddresses')}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-warning">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:pendingVerifications')}</CardTitle>
                <Clock className="h-4 w-4 text-warning" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-warning">{unifiedStats.pendingCARVerifications + unifiedStats.pendingResidencyVerifications}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:requiresReview')}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-success">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:integrationStatus')}</CardTitle>
                <Network className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-success">{t('dashboard:active')}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:narCarSync')}</p>
              </CardContent>
            </Card>
          </div>

          {/* Integration Status Alert */}
          <Alert>
            <Network className="h-4 w-4" />
            <AlertDescription>
              {t('dashboard:integrationDescription')}
            </AlertDescription>
          </Alert>
        </>
      )}
    </>
  );
};
