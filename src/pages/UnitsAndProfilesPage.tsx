import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { PeopleList } from '@/components/staffing/PeopleList';
import { UnitsList } from '@/components/staffing/UnitsList';
import { Accounts } from '@/components/accounts/Accounts';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { ResponsiveTabsList } from '@/components/ui/responsive-tabs';
import { useTranslation } from 'react-i18next';
import { ROUTE_ROLES } from '@/lib/routeAccess';
import { StaffLayout } from '@/components/staff/StaffLayout';

// Units & staff: everything about emergency units and the people in them, in one place
// inside the ConEG Work layout. The open tab is in the page address (?tab=...), so
// links, reloads and the back button keep it.
//   Units     – the units of the area: create, edit, their people and lead
//   Staff     – the people of the service: phone and unit
//   Accounts  – staff sign-in accounts (country-wide supervisors and the centre manager;
//               system admins manage accounts in Administration › Accounts)
export const UnitsAndProfilesPage: React.FC = () => {
  const { loading, hasAnyRole, isAdmin, nationalSupervisorOf, isCentreManager } = useUserRole();
  const { t } = useTranslation(['common', 'dashboard']);
  const [searchParams, setSearchParams] = useSearchParams();

  // Each service's country-wide supervisor gives its staff their accounts; the centre
  // manager, the dispatchers theirs. Units belong to their service, not to the centre.
  const managesAccounts = nationalSupervisorOf !== null || isCentreManager;
  const managesUnits = !isCentreManager || isAdmin;
  const tabs = [
    ...(managesUnits ? [{ value: 'units', label: t('dashboard:unitsProfiles.tabUnits') }] : []),
    { value: 'staff', label: t('dashboard:unitsProfiles.tabStaff') },
    ...(managesAccounts ? [{ value: 'accounts', label: t('dashboard:unitsProfiles.tabAccounts') }] : []),
  ];
  const requested = searchParams.get('tab');
  const tab = tabs.some((x) => x.value === requested) ? requested! : tabs[0].value;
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
          {managesUnits && <TabsContent value="units"><UnitsList /></TabsContent>}
          <TabsContent value="staff"><PeopleList /></TabsContent>
          {managesAccounts && <TabsContent value="accounts"><Accounts /></TabsContent>}
        </Tabs>
      </div>
    </StaffLayout>
  );
};
