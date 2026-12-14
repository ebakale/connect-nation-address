import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { UnitManagementDashboard } from '@/components/UnitManagementDashboard';
import { OfficerProfileDashboard } from '@/components/OfficerProfileDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from 'react-i18next';
import { ROUTE_ROLES } from '@/lib/routeAccess';
import { StaffLayout } from '@/components/staff/StaffLayout';

// Police units and officer profiles, inside the ConEG Work layout. The staff menu
// picks which one (?tab=units or ?tab=officers).
export const UnitsAndProfilesPage: React.FC = () => {
  const { loading, hasAnyRole } = useUserRole();
  const navigate = useNavigate();
  const { t } = useTranslation(['common', 'dashboard']);
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'officers' ? 'officers' : 'units';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Admins, police supervisors and police admins (see ROUTE_ROLES)
  const hasManagementAccess = hasAnyRole(ROUTE_ROLES.unitsProfiles);

  if (!hasManagementAccess) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-2xl font-bold mb-4">{t('accessDenied')}</h2>
            <p className="text-muted-foreground">
              {t('dashboard:unitsProfiles.accessDeniedMessage')}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <StaffLayout
      title={tab === 'units' ? t('dashboard:unitsProfiles.unitManagement') : t('dashboard:unitsProfiles.officerProfilesPerformance')}
      activeItemId={`emergency:${tab}`}
    >
      <div className="mx-auto max-w-7xl">
        {tab === 'units' ? (
          <UnitManagementDashboard onClose={() => navigate('/police')} />
        ) : (
          <OfficerProfileDashboard onClose={() => navigate('/police')} />
        )}
      </div>
    </StaffLayout>
  );
};
