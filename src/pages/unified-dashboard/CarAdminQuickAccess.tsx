// Shortcuts for CAR administrators.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Clock, CheckCircle, TrendingUp } from 'lucide-react';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const CarAdminQuickAccess = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const { isCarAdmin, t, unifiedStats } = dashboard;
  return (
    <>
      {isCarAdmin && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-l-4 border-l-success">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:confirmedAddresses')}</CardTitle>
                <CheckCircle className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-success">{unifiedStats.totalCARAddresses}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:verifiedCitizen')}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-warning">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:pendingAddresses')}</CardTitle>
                <Clock className="h-4 w-4 text-warning" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-warning">{unifiedStats.pendingCARVerifications}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:awaitingYourReview')}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:residencyVerifications')}</CardTitle>
                <Shield className="h-4 w-4 text-info" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-info">{unifiedStats.pendingResidencyVerifications}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:pendingDocuments')}</p>
              </CardContent>
            </Card>

            <Card className="border-l-4 border-l-primary">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard:workloadStatus')}</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">{t('dashboard:active')}</div>
                <p className="text-xs text-muted-foreground mt-1">{t('dashboard:carVerifierOnDuty')}</p>
              </CardContent>
            </Card>
          </div>

          {/* CAR Verifier Actions */}
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              {t('dashboard:carVerifierActions')}
            </AlertDescription>
          </Alert>
        </>
      )}
    </>
  );
};
