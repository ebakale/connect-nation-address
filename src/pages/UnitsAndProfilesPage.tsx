import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { UnitManagementDashboard } from '@/components/UnitManagementDashboard';
import { OfficerProfileDashboard } from '@/components/OfficerProfileDashboard';
import { UnitLeadershipDashboard } from '@/components/UnitLeadershipDashboard';
import UserManager from '@/components/UserManager';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { useTranslation } from 'react-i18next';
import { ROUTE_ROLES } from '@/lib/routeAccess';
import { StaffLayout } from '@/components/staff/StaffLayout';

// Units & staff: everything about police units and the people in them, in one place
// inside the ConEG Work layout. The open tab is in the page address (?tab=...), so
// links, reloads and the back button keep it.
//   Units     – every unit: create, edit, assign officers
//   My team   – the units the person leads: members, incidents, performance, messages
//   Officers  – officer profiles and performance
//   Accounts  – police staff sign-in accounts (country-wide supervisors only;
//               system admins manage accounts in the Admin panel)
export const UnitsAndProfilesPage: React.FC = () => {
  const { loading, hasAnyRole, isNationalPoliceSupervisor } = useUserRole();
  const { t } = useTranslation(['common', 'dashboard']);
  const [searchParams, setSearchParams] = useSearchParams();

  const tabs = [
    { value: 'units', label: t('dashboard:unitsProfiles.tabUnits') },
    { value: 'team', label: t('dashboard:unitsProfiles.tabTeam') },
    { value: 'officers', label: t('dashboard:unitsProfiles.tabOfficers') },
    ...(isNationalPoliceSupervisor ? [{ value: 'accounts', label: t('dashboard:unitsProfiles.tabAccounts') }] : []),
  ];
  const requested = searchParams.get('tab');
  const tab = tabs.some((x) => x.value === requested) ? requested! : 'units';
  // Switching tabs replaces the address, so Back leaves the page rather than stepping through tabs
  const openTab = (value: string) => setSearchParams({ tab: value }, { replace: true });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Admins, police supervisors and police admins (see ROUTE_ROLES)
  if (!hasAnyRole(ROUTE_ROLES.unitsProfiles)) {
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
    <StaffLayout title={t('dashboard:unitsProfiles.title')} activeItemId="emergency:units-staff">
      <div className="mx-auto max-w-7xl">
        <Tabs value={tab} onValueChange={openTab} className="space-y-4">
          <ResponsiveTabsList tabs={tabs} value={tab} onValueChange={openTab} />
          <TabsContent value="units"><UnitManagementDashboard /></TabsContent>
          <TabsContent value="team"><UnitLeadershipDashboard /></TabsContent>
          <TabsContent value="officers"><OfficerProfileDashboard /></TabsContent>
          {isNationalPoliceSupervisor && <TabsContent value="accounts"><UserManager /></TabsContent>}
        </Tabs>
      </div>
    </StaffLayout>
  );
};
