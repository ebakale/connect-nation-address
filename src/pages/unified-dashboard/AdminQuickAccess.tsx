// Shortcuts for administrators.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Settings, AlertCircle, Network } from 'lucide-react';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const AdminQuickAccess = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const { hasNDAAAccess, isAdmin, setActiveView, t } = dashboard;
  return (
    <>
      {(isAdmin || hasNDAAAccess) && (
        <Card className="shadow-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {t('dashboard:adminFunctions')}
            </CardTitle>
            <CardDescription>
              {t('dashboard:systemAdministration')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-4 bg-muted/20 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Settings className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-medium">{t('dashboard:adminPanel')}</p>
                      <p className="text-sm text-muted-foreground">
                        {t('dashboard:manageUsersPermissions')}
                      </p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => setActiveView('admin-panel')}
                    variant="outline"
                    size="sm"
                  >
                    {t('common:buttons.open')}
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/20 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Network className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-medium">{t('dashboard:systemIntegration')}</p>
                      <p className="text-sm text-muted-foreground">
                        {t('dashboard:apiWebhooks')}
                      </p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => setActiveView('integration')}
                    variant="outline"
                    size="sm"
                  >
                    {t('common:buttons.open')}
                  </Button>
                </div>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {t('dashboard:adminOnlyNote')}
                </AlertDescription>
              </Alert>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
};
