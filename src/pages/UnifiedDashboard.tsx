import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { DashboardSidebar } from '@/components/DashboardSidebar';
import { OnboardingWalkthrough } from '@/components/OnboardingWalkthrough';
import { KeyboardShortcutsDialog } from '@/components/KeyboardShortcutsDialog';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { SectionLoader, AddressMapViewer, AddressSearch, AddressDataManager, UnifiedAddressRequestFlow, AddressRequestStatus, AddressCaptureForm, DraftManager, UniversalFieldMap, AddressVerificationQueue, AnalyticsReports, ProvinceManagement, VerificationTools, RecentSearchesManager, SavedLocationsManager, ProfileEditor, UserVerificationRequests, EmergencyContacts, CitizenDeliveriesView, CitizenAddressPortal, ResidencyVerificationManager, AdminPanel, SystemIntegration, RegistrarDashboardView, NARAuthorityDashboard, PickupRequestForm, DeliveryPreferencesForm } from './unified-dashboard/components';
import { useUnifiedDashboard } from './unified-dashboard/useUnifiedDashboard';
import { OverviewView } from './unified-dashboard/OverviewView';
import { CarAdminView } from './unified-dashboard/CarAdminView';
import { PickupRequestView } from './unified-dashboard/PickupRequestView';
import { DeliveryPreferencesView } from './unified-dashboard/DeliveryPreferencesView';
import { DashboardHeader } from './unified-dashboard/DashboardHeader';

// Main dashboard for citizens, field agents, verifiers, registrars and admins. State and actions live in useUnifiedDashboard; larger views are their own files in ./unified-dashboard.
const UnifiedDashboard = () => {
  const dashboard = useUnifiedDashboard();
  const {
    activeView,
    deliveryPreferencesOpen,
    fetchPickupRequests,
    handleSidebarNavigation,
    loading,
    pickupRequestOpen,
    selectedAddress,
    selectedAddressForPrefs,
    setActiveView,
    setDeliveryPreferencesOpen,
    setPickupRequestOpen,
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
      case 'overview':
        return (
          <OverviewView dashboard={dashboard} />
        );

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
        return (
          <div className="max-w-4xl">
            <UnifiedAddressRequestFlow
              initialMode="citizen"
              onComplete={() => setActiveView('overview')}
              onCancel={() => setActiveView('overview')}
            />
          </div>
        );

      case 'request-status':
      case 'my-address-requests':
        return (
          <div className="max-w-4xl">
            <AddressRequestStatus />
          </div>
        );

      case 'capture-address':
        return (
          <div className="max-w-4xl">
            <AddressCaptureForm 
              onCancel={() => setActiveView('overview')}
            />
          </div>
        );

      case 'field-drafts':
        return (
          <div className="max-w-6xl">
            <DraftManager />
          </div>
        );

      case 'field-map':
        return (
          <div className="max-w-7xl">
            <MapErrorBoundary>
              <UniversalFieldMap />
            </MapErrorBoundary>
          </div>
        );

      case 'verification-queue':
        return (
          <div className="max-w-6xl">
            <AddressVerificationQueue />
          </div>
        );

      case 'analytics':
        return (
          <div className="max-w-6xl">
            <AnalyticsReports />
          </div>
        );

      case 'province-management':
        return (
          <div className="max-w-4xl">
            <ProvinceManagement />
          </div>
        );

      case 'verification-tools':
        return (
          <div className="max-w-4xl">
            <VerificationTools />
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
                onClick={() => window.dispatchEvent(new Event('show-onboarding'))}
                className="gap-2 text-muted-foreground"
              >
                <Sparkles className="h-4 w-4" />
                Show Tour Again
              </Button>
            </div>
          </div>
        );

      case 'residency-verification-dashboard':
        return (
          <div className="max-w-6xl">
            <UserVerificationRequests />
          </div>
        );

      case 'emergency-contacts':
        return (
          <div className="max-w-4xl">
            <EmergencyContacts />
          </div>
        );

      case 'my-deliveries':
        return (
          <div className="max-w-6xl">
            <CitizenDeliveriesView />
          </div>
        );

      case 'citizen-address-portal':
        return (
          <div className="max-w-6xl">
            <CitizenAddressPortal onNavigateToRegister={() => setActiveView('unified-address-request')} />
          </div>
        );


      case 'residency-verification':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">{t('dashboard:residencyVerification')}</h2>
                <p className="text-muted-foreground">{t('dashboard:manageResidencyVerifications')}</p>
              </div>
              <Badge variant="outline">{t('dashboard:carVerifier')}</Badge>
            </div>
            <ResidencyVerificationManager />
          </div>
        );


      case 'car-admin':
        return (
          <CarAdminView dashboard={dashboard} />
        );

      case 'car-analytics':
        // Redirect to car-admin for consolidated interface
        setActiveView('car-admin');
        return null;

      case 'admin-panel':
        return (
          <div className="max-w-6xl space-y-6">
            <AdminPanel />
          </div>
        );

      case 'integration':
        return (
          <div className="max-w-7xl">
            <SystemIntegration />
          </div>
        );

      case 'registrar-dashboard':
        return (
          <div className="max-w-7xl">
            <RegistrarDashboardView />
          </div>
        );

      case 'nar-authority-dashboard':
        return (
          <div className="max-w-7xl">
            <NARAuthorityDashboard />
          </div>
        );

      case 'request-pickup':
        return (
          <PickupRequestView dashboard={dashboard} />
        );

      case 'delivery-preferences':
        return (
          <DeliveryPreferencesView dashboard={dashboard} />
        );

      default:
        return (
          <div className="text-center py-12">
            <p className="text-muted-foreground">{t('dashboard:selectOptionHelp')}</p>
          </div>
        );
    }
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen w-full flex bg-background overflow-x-hidden">
        <DashboardSidebar 
          onNavigationClick={handleSidebarNavigation}
          pendingCount={stats.pendingApprovals}
          activeItemId={activeView}
        />
        
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Header */}
          <DashboardHeader dashboard={dashboard} />

          {/* Main Content */}
          <main className="flex-1 overflow-x-hidden overflow-y-auto">
            <div className="p-4 sm:p-6 max-w-full animate-fade-in">
              <Suspense fallback={<SectionLoader />}>
                {renderActiveView()}
              </Suspense>
            </div>
          </main>
        </div>

        {/* Pickup Request Dialog (code is downloaded the first time it opens) */}
        {pickupRequestOpen && (
          <Suspense fallback={null}>
            <PickupRequestForm 
              open={pickupRequestOpen} 
              onClose={() => {
                setPickupRequestOpen(false);
                fetchPickupRequests();
              }}
            />
          </Suspense>
        )}

        {/* Delivery Preferences Dialog (code is downloaded the first time it opens) */}
        {deliveryPreferencesOpen && (
          <Suspense fallback={null}>
            <DeliveryPreferencesForm 
              open={deliveryPreferencesOpen} 
              onClose={() => setDeliveryPreferencesOpen(false)}
              addressUac={selectedAddressForPrefs}
            />
          </Suspense>
        )}

        {/* Onboarding Walkthrough */}
        <OnboardingWalkthrough onNavigate={handleSidebarNavigation} />

        {/* Keyboard Shortcuts Dialog */}
        <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      </div>
    </SidebarProvider>
  );
};

export default UnifiedDashboard;
