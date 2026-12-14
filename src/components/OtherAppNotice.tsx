import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useUnifiedAuth } from '@/hooks/useUnifiedAuth';
import { useStaffMenuState } from '@/hooks/useStaffMenu';
import { hasStaffWork } from '@/lib/staffMenu';

/**
 * Says that what was opened belongs to the other phone app (src/lib/appTarget.ts).
 * `staff`: a staff page opened in the citizen app ConEG.
 * `citizen`: someone without staff roles in ConEG Staff.
 */
export const OtherAppNotice = ({ belongsTo }: { belongsTo: 'staff' | 'citizen' }) => {
  const { t } = useTranslation('common');
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md" data-testid="other-app-notice" data-belongs-to={belongsTo}>
        <CardContent className="p-8 text-center space-y-4">
          <Smartphone className="h-10 w-10 mx-auto text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-bold">{t(`otherApp.${belongsTo}.title`)}</h1>
          <p className="text-muted-foreground">{t(`otherApp.${belongsTo}.message`)}</p>
          {belongsTo === 'staff' ? (
            <Button asChild className="w-full">
              <Link to="/citizen">{t('otherApp.staff.back')}</Link>
            </Button>
          ) : (
            user && (
              <Button className="w-full" variant="outline" onClick={() => void signOut()}>
                {t('otherApp.citizen.signOut')}
              </Button>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * In ConEG Staff, lets through only signed-in people with staff work.
 * Staff may still use the citizen pages (their own addresses, say).
 */
export const StaffAppGate = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useUnifiedAuth();
  const { areas, ready } = useStaffMenuState();
  if (loading || (isAuthenticated && !ready)) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Loading">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (!hasStaffWork(areas)) return <OtherAppNotice belongsTo="citizen" />;
  return <>{children}</>;
};
