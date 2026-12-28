import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import { StaffLayout } from '@/components/staff/StaffLayout';
import { showOnboarding } from '@/lib/tour';
import { KeyboardShortcutsDialog } from '@/components/KeyboardShortcutsDialog';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { SectionLoader, AddressMapViewer, AddressSearch, AddressDataManager, UnifiedAddressRequestFlow, AddressRequestStatus, CaptureSteps, FieldRound, UniversalFieldMap, AddressReviews, AddressCorrections, AddressPublishing, RegistryTeam, ProvinceManagement, RecentSearchesManager, SavedLocationsManager, ProfileEditor, ResidencyReviews, ResidencyVerificationManager, Accounts, SystemStatus } from './unified-dashboard/components';
import { useUnifiedDashboard } from './unified-dashboard/useUnifiedDashboard';
import { useWorkRoles } from '@/lib/workRoles';
import { CarAdminView } from './unified-dashboard/CarAdminView';

// Main dashboard for citizens, field agents, verifiers, registrars and admins. State and actions live in useUnifiedDashboard; larger views are their own files in ./unified-dashboard.
const UnifiedDashboard = () => {
  const dashboard = useUnifiedDashboard();
  const work = useWorkRoles();
  const {
    activeView,
    getViewTitle,
    goBack,
    hasSystemAdminAccess,
    loading,
    selectedAddress,
    setActiveView,
    setSelectedAddress,
    setShortcutsOpen,
    setShowMapView,
    shortcutsOpen,
    showMapView,
    stats,
    t,
  } = dashboard;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
          <p className="text-sm text-muted-foreground">{t('common:buttons.loading')}</p>
        </div>
      </div>
    );
  }

  // If showing map view for selected address
  if (showMapView && selectedAddress) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
        <div className="container mx-auto px-4 py-8">
          <MapErrorBoundary>
            <Suspense fallback={<SectionLoader />}>
              <AddressMapViewer
                address={selectedAddress}
                onBack={() => {
                  setShowMapView(false);
                  setSelectedAddress(null);
                }}
              />
            </Suspense>
          </MapErrorBoundary>
        </div>
      </div>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      case 'home':
        // On its way to My work (see useUnifiedDashboard)
        return <SectionLoader />;

      case 'address-search':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">{t('dashboard:addressSearch')}</h2>
                <p className="text-muted-foreground">{t('dashboard:searchNationalRegistry')}</p>
              </div>
              <Badge variant="outline">{t('dashboard:narPublicAccess')}</Badge>
            </div>
            <AddressSearch onRegisterAddress={() => setActiveView('unified-address-request')} />
          </div>
        );

      case 'address-data':
        return (
          <div className="max-w-6xl">
            <AddressDataManager />
          </div>
        );

      case 'submit-request':
      case 'unified-address-request':
        // Staff who capture addresses have their own steps for it
        if (work.registrar || work.fieldVisits) return <Navigate to="/dashboard?view=capture-address" replace />;
        return (
          <div className="max-w-4xl">
            <UnifiedAddressRequestFlow
              onComplete={goBack}
              onCancel={goBack}
            />
          </div>
        );

      case 'request-status':
        return (
          <div className="max-w-4xl">
            <AddressRequestStatus />
          </div>
        );

      case 'capture-address':
        // A field agent goes back to the round, a registrar to where they were
        return <div className="mx-auto max-w-2xl"><CaptureSteps onLeave={goBack} /></div>;

      case 'field-visits':
        return <div className="mx-auto max-w-2xl"><FieldRound /></div>;

      case 'field-map':
        return (
          <div className="max-w-7xl">
            <MapErrorBoundary>
              <UniversalFieldMap />
            </MapErrorBoundary>
          </div>
        );

      case 'verification-queue':
        return <div className="mx-auto max-w-3xl"><AddressReviews /></div>;

      case 'address-corrections':
        return <div className="mx-auto max-w-4xl"><AddressCorrections /></div>;

      case 'address-publishing':
        return <div className="mx-auto max-w-4xl"><AddressPublishing /></div>;

      case 'registry-team':
        return <div className="mx-auto max-w-6xl"><RegistryTeam /></div>;

      case 'analytics':
        // Older links: the figures are part of the team page
        return <Navigate to="/dashboard?view=registry-team&tab=figures" replace />;

      case 'province-management':
        return (
          <div className="max-w-4xl">
            <ProvinceManagement />
          </div>
        );

      case 'recent-searches':
        return (
          <div className="max-w-6xl">
            <RecentSearchesManager 
              onSearchSelect={(query) => {
                setActiveView('address-search');
                // Here you could pass the query to the search component
              }}
            />
          </div>
        );

      case 'saved-addresses':
        return (
          <div className="max-w-6xl">
            <SavedLocationsManager />
          </div>
        );

      case 'profile':
        return (
          <div className="max-w-4xl space-y-6">
            <ProfileEditor />
            <div className="flex justify-center">
              <Button 
                variant="outline" 
                size="sm"
                onClick={showOnboarding}
                className="gap-2 text-muted-foreground"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t('common:tour.showAgain')}
              </Button>
            </div>
          </div>
        );

      case 'residency-verification':
        // Reviewers decide; who oversees them looks the requests up
        if (work.reviewResidency) return <div className="mx-auto max-w-3xl"><ResidencyReviews /></div>;
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">{t('dashboard:residencyVerification')}</h2>
                <p className="text-muted-foreground">{t('dashboard:manageResidencyVerifications')}</p>
              </div>
            </div>
            <ResidencyVerificationManager />
          </div>
        );

      case 'car-admin':
        return (
          <CarAdminView dashboard={dashboard} />
        );

      case 'car-analytics':
        // Older links: the figures are part of CAR Administration
        return <CarAdminView dashboard={dashboard} />;

      case 'accounts':
        // Everyone's accounts are the system administrator's; the registry's are in the team page
        if (!hasSystemAdminAccess) return <Navigate to="/dashboard?view=registry-team&tab=accounts" replace />;
        return <div className="mx-auto max-w-3xl"><Accounts /></div>;

      case 'system-status':
        if (!hasSystemAdminAccess) return <Navigate to="/dashboard?view=registry-team" replace />;
        return <div className="mx-auto max-w-3xl"><SystemStatus /></div>;

      case 'admin-panel':
      case 'integration':
        // Older links to the former administrator's page
        return <Navigate to={`/dashboard?view=${hasSystemAdminAccess ? 'accounts' : 'registry-team'}`} replace />;

      default:
        return (
          <div className="text-center py-12">
            <p className="text-muted-foreground">{t('dashboard:selectOptionHelp')}</p>
          </div>
        );
    }
  };

  return (
    <StaffLayout
      title={getViewTitle()}
      activeItemId={`registry:${activeView}`}
      badges={{ 'registry:verification-queue': stats.pendingApprovals }}
    >
      <Suspense fallback={<SectionLoader />}>
        {renderActiveView()}
      </Suspense>

      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </StaffLayout>
  );
};

export default UnifiedDashboard;
