import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, LogOut, Settings, Activity, Users, Radio, Award } from 'lucide-react';
import Footer from '@/components/Footer';
import { KeyboardShortcutsDialog } from '@/components/KeyboardShortcutsDialog';
import { UnitsOverview } from '@/components/UnitsOverview';
import { PoliceAdminDashboard } from '@/components/PoliceAdminDashboard';
import { usePoliceDashboard } from './police-dashboard/usePoliceDashboard';
import { PoliceHeader } from './police-dashboard/PoliceHeader';
import { FieldOperationsTab } from './police-dashboard/FieldOperationsTab';
import { DispatchTab } from './police-dashboard/DispatchTab';
import { CoordinationTab } from './police-dashboard/CoordinationTab';
import { LeadershipTab } from './police-dashboard/LeadershipTab';
import { ManagementTab } from './police-dashboard/ManagementTab';
import { AdminTab } from './police-dashboard/AdminTab';

// Police dashboard for operators, dispatchers, supervisors and unit leads. State and actions live in usePoliceDashboard; the header and each tab are their own files in ./police-dashboard.
const PoliceDashboard = () => {
  const police = usePoliceDashboard();
  const {
    activeTab,
    handleSignOut,
    hasPoliceAccess,
    hasPoliceAdminAccess,
    isAdmin,
    isPoliceDispatcher,
    isPoliceOperator,
    isPoliceSupervisor,
    loading,
    setActiveTab,
    setShortcutsOpen,
    setShowUnitLeadDashboard,
    setShowUnitsOverview,
    shortcutsOpen,
    showUnitLeadDashboard,
    showUnitsOverview,
    signOut,
    t,
  } = police;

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

  // Show units overview if requested
  if (showUnitsOverview) {
    return (
      <div className="min-h-screen bg-background">
       <header className="border-b bg-card">
         <div className="container mx-auto px-4 py-4">
           <div className="flex items-center justify-between">
             <div className="flex items-center gap-4">
               <div className="flex items-center gap-2">
                 <Shield className="h-8 w-8 text-info" />
                 <div>
                    <h1 className="text-2xl font-bold">{t('policeCommandCenter')}</h1>
                    <p className="text-sm text-muted-foreground">{t('emergencyIncidents')}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={handleSignOut} className="flex items-center gap-2">
                   <LogOut className="h-4 w-4" />
                   {t('common:logout')}
                </Button>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-6">
          <UnitsOverview onClose={() => setShowUnitsOverview(false)} />
        </main>
      </div>
    );
  }

  return (
    <>
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header - Government Emergency Styling */}
      <PoliceHeader police={police} />

      {/* Main Content - Optimized Layout */}
      <main className="flex-1 px-2 sm:px-4 py-3 overflow-x-hidden animate-fade-in">
        {/* Show admin panel directly if user has only admin access */}
        {hasPoliceAdminAccess && !isPoliceOperator && !isPoliceDispatcher && !isPoliceSupervisor ? (
          <div className="max-w-7xl mx-auto">
            <PoliceAdminDashboard />
          </div>
        ) : (
          <div className="max-w-7xl mx-auto">
            {/* Return to Field Operations Button - Top of page */}
            {showUnitLeadDashboard && (
              <div className="flex justify-start mb-4">
                <Button 
                  variant="outline" 
                  onClick={() => setShowUnitLeadDashboard(false)}
                >
                  {t('returnToFieldOperations')}
                </Button>
              </div>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
              {/* Compact Tab Navigation */}
              {isPoliceOperator && !isPoliceSupervisor && !isPoliceDispatcher ? (
                <TabsList className="w-fit">
                  <TabsTrigger value="field" className="text-sm">
                    <Radio className="h-4 w-4 mr-2" />
                    {t('myUnit')}
                  </TabsTrigger>
                </TabsList>
              ) : (
                <TabsList className="flex flex-wrap gap-1 h-auto p-1">
                  {!hasPoliceAdminAccess && !isPoliceSupervisor && isPoliceOperator && (
                    <TabsTrigger value="field" className="text-sm">
                      <Radio className="h-4 w-4 mr-2" />
                      {t('myUnit')}
                    </TabsTrigger>
                  )}
                  {(isPoliceDispatcher || isAdmin) && (
                    <TabsTrigger value="dispatch" className="text-sm">
                      <Activity className="h-4 w-4 mr-2" />
                      {t('dispatchCenter')}
                    </TabsTrigger>
                  )}
                  {isPoliceSupervisor && (
                    <TabsTrigger value="coordination" className="text-sm">
                      <Users className="h-4 w-4 mr-2" />
                      {t('coordinationCenter')}
                    </TabsTrigger>
                  )}
                   {(isPoliceSupervisor || isAdmin) && (
                     <TabsTrigger value="leadership" className="text-sm">
                       <Award className="h-4 w-4 mr-2" />
                        {t('leadership')}
                     </TabsTrigger>
                   )}
                   {(isPoliceSupervisor || isAdmin) && (
                     <TabsTrigger value="management" className="text-sm">
                       <Users className="h-4 w-4 mr-2" />
                        {t('management')}
                     </TabsTrigger>
                   )}
                  {hasPoliceAdminAccess && (
                    <TabsTrigger value="admin" className="text-sm">
                      <Settings className="h-4 w-4 mr-2" />
                        {t('admin')}
                    </TabsTrigger>
                  )}
                </TabsList>
              )}

          {/* Field Operations Tab */}
          <FieldOperationsTab police={police} />

          {/* Dispatch Center Tab - Compact Tabbed Layout */}
          <DispatchTab police={police} />

          {/* Unit Coordination Tab - Supervisors Only */}
          <CoordinationTab police={police} />


          {/* Leadership Tab - Supervisors and Unit Leads */}
          <LeadershipTab police={police} />

          {/* Management Tab - Supervisors Only */}
          <ManagementTab police={police} />

          {/* Police Admin Tab - Police Admins Only */}
          <AdminTab police={police} />
            </Tabs>
          </div>
        )}
      </main>
      <Footer />
    </div>
    <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </>
  );
};

export default PoliceDashboard;
