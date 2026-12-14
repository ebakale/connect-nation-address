import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { Shield, LogOut } from 'lucide-react';
import { KeyboardShortcutsDialog } from '@/components/KeyboardShortcutsDialog';
import { UnitsOverview } from '@/components/UnitsOverview';
import { StaffLayout } from '@/components/staff/StaffLayout';
import { useStaffMenu } from '@/hooks/useStaffMenu';
import { usePoliceDashboard } from './police-dashboard/usePoliceDashboard';
import { FieldOperationsTab } from './police-dashboard/FieldOperationsTab';
import { DispatchTab } from './police-dashboard/DispatchTab';
import { CoordinationTab } from './police-dashboard/CoordinationTab';
import { LeadershipTab } from './police-dashboard/LeadershipTab';
import { ManagementTab } from './police-dashboard/ManagementTab';
import { AdminTab } from './police-dashboard/AdminTab';

// Police dashboard for operators, dispatchers, supervisors and unit leads, inside the
// ConEG Work layout: the staff menu picks the tab (?tab=...). State and actions live
// in usePoliceDashboard; each tab is its own file in ./police-dashboard.
const PoliceDashboard = () => {
  const police = usePoliceDashboard();
  const {
    activeTab,
    hasPoliceAccess,
    loading,
    setShortcutsOpen,
    setShowUnitLeadDashboard,
    setShowUnitsOverview,
    shortcutsOpen,
    showUnitLeadDashboard,
    showUnitsOverview,
    signOut,
    t,
  } = police;

  // Tabs this person may open, from the staff menu; anything else falls back to the first
  const policeItems = (useStaffMenu().find((area) => area.key === 'emergency')?.items ?? [])
    .filter((item) => item.to.startsWith('/police?tab='));
  const current = policeItems.find((item) => item.id === `emergency:${activeTab}`) ?? policeItems[0];
  const tab = current?.id.replace('emergency:', '') ?? activeTab;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasPoliceAccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-96">
          <CardHeader>
             <CardTitle className="flex items-center gap-2 text-red-600">
               <Shield className="h-5 w-5" />
               {t('accessDenied')}
            </CardTitle>
          </CardHeader>
          <CardContent>
             <p className="text-muted-foreground mb-4">
               {t('pleaseLogInToAccess')}
            </p>
            <Button onClick={signOut} variant="outline" className="w-full">
               <LogOut className="mr-2 h-4 w-4" />
               {t('logout')}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <StaffLayout title={current ? t(current.label) : t('policeCommandCenter')} activeItemId={current?.id}>
      <div className="mx-auto max-w-7xl">
        {showUnitsOverview ? (
          <UnitsOverview onClose={() => setShowUnitsOverview(false)} />
        ) : (
          <>
            {showUnitLeadDashboard && (
              <div className="mb-4 flex justify-start">
                <Button variant="outline" onClick={() => setShowUnitLeadDashboard(false)}>
                  {t('returnToFieldOperations')}
                </Button>
              </div>
            )}

            <Tabs value={tab} className="space-y-3">
              <FieldOperationsTab police={police} />
              <DispatchTab police={police} />
              <CoordinationTab police={police} />
              <LeadershipTab police={police} />
              <ManagementTab police={police} />
              <AdminTab police={police} />
            </Tabs>
          </>
        )}
      </div>
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </StaffLayout>
  );
};

export default PoliceDashboard;
