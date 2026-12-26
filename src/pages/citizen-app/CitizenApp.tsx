// The ConEG app for citizens and businesses: four tabs (Home, Addresses, Deliveries,
// Account) plus an emergency page that is one tap away from everywhere.
// This shell owns what the tabs share: the person's addresses, the map view and the
// forms that more than one tab opens.
import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Home, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUnifiedAuth } from '@/hooks/useUnifiedAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useCitizenAddresses } from '@/hooks/useCAR';
import MobileHeader from '@/components/MobileHeader';
import AddressMapViewer from '@/components/AddressMapViewer';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { UnifiedAddressRequestFlow } from '@/components/UnifiedAddressRequestFlow';
import { DeliveryPreferencesForm } from '@/components/postal';
import { CitizenBottomNav } from './CitizenBottomNav';
import { HomeTab } from './HomeTab';
import { AddressesTab } from './AddressesTab';
import { DeliveriesTab } from './DeliveriesTab';
import { AccountTab } from './AccountTab';
import { EmergencyView } from './EmergencyView';
import type { CitizenAppContext } from './parts';
import type { MapAddress } from './helpers';

const CitizenApp = () => {
  const { user, isAuthenticated, signOut } = useUnifiedAuth();
  const { loading: roleLoading } = useUserRole();
  const { primaryAddress, secondaryAddresses, addressHistory, loading: carLoading, refetch } = useCitizenAddresses();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;

  const [mapAddress, setMapAddress] = useState<MapAddress | null>(null);
  const [addressFlowOpen, setAddressFlowOpen] = useState(false);
  const [flowStart, setFlowStart] = useState<'find' | 'request'>('find');
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  // The map is a step in the page history, so the phone's Back button closes it
  const mapInHistory = Boolean((location.state as { citizenMap?: boolean } | null)?.citizenMap);
  const openMap = (address: MapAddress) => {
    setMapAddress(address);
    navigate(`${pathname}${location.search}`, { state: { citizenMap: true } });
  };
  const closeMap = () => (mapInHistory ? navigate(-1) : setMapAddress(null));
  useEffect(() => {
    if (!mapInHistory) setMapAddress(null);
  }, [mapInHistory]);

  // Keeps notices clear of the tab bar (see "bottom tab bar" in index.css)
  useEffect(() => {
    document.body.dataset.bottomTabs = '';
    return () => { delete document.body.dataset.bottomTabs; };
  }, []);

  if (roleLoading || carLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      </div>
    );
  }

  const userName = user?.profile?.full_name || user?.email?.split('@')[0] || '';

  if (mapAddress) {
    return (
      <div className="min-h-screen bg-background">
        <MobileHeader title={mapAddress.readable} onBack={closeMap} isAuthenticated={isAuthenticated} userName={userName} onSignOut={signOut} />
        <div className="p-4">
          <MapErrorBoundary>
            <AddressMapViewer address={mapAddress} onBack={closeMap} />
          </MapErrorBoundary>
        </div>
      </div>
    );
  }

  const openFlow = (start: 'find' | 'request') => {
    if (!isAuthenticated) return navigate('/auth');
    setFlowStart(start);
    setAddressFlowOpen(true);
  };

  const app: CitizenAppContext = {
    isAuthenticated,
    userId: user?.id,
    userName,
    email: user?.email,
    primaryAddress: primaryAddress ?? null,
    secondaryAddresses,
    addressHistory,
    refetchAddresses: refetch,
    openAddressFlow: () => openFlow('find'),
    requestNewAddress: () => openFlow('request'),
    openPreferences: () => setPreferencesOpen(true),
    showOnMap: openMap,
    signOut,
  };

  const onEmergencyPage = pathname.startsWith('/citizen/emergency');
  // Home has its own large emergency button
  const onHome = pathname === '/citizen' || pathname === '/citizen/';

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <MobileHeader
        title="ConEG"
        isAuthenticated={isAuthenticated}
        userName={userName}
        onSignOut={signOut}
        onSignIn={() => navigate('/auth')}
        onBack={onEmergencyPage ? () => navigate('/citizen') : undefined}
      />

      <main className="flex-1 pb-40">
        <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6">
          <Routes>
            <Route index element={isAuthenticated ? <HomeTab app={app} /> : <Navigate to="addresses?show=search" replace />} />
            <Route path="addresses" element={<AddressesTab app={app} />} />
            <Route path="deliveries" element={<DeliveriesTab app={app} />} />
            <Route path="account" element={<AccountTab app={app} />} />
            <Route path="emergency" element={<EmergencyView app={app} />} />
            <Route path="*" element={<Navigate to="/citizen" replace />} />
          </Routes>
        </div>
      </main>

      {!onEmergencyPage && !onHome && (
        <Link
          to="/citizen/emergency"
          aria-label={t('citizenApp.emergency')}
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-50 flex h-12 items-center gap-2 rounded-full bg-destructive px-4 text-sm font-semibold text-destructive-foreground shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          {t('citizenApp.emergency')}
        </Link>
      )}

      <CitizenBottomNav />

      <Dialog open={addressFlowOpen} onOpenChange={setAddressFlowOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" aria-hidden="true" />
              {t('citizenApp.findOrRegister')}
            </DialogTitle>
            <DialogDescription>{t('citizenApp.noHomeBody')}</DialogDescription>
          </DialogHeader>
          <UnifiedAddressRequestFlow
            start={flowStart}
            onComplete={() => { setAddressFlowOpen(false); refetch(); }}
            onCancel={() => setAddressFlowOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <DeliveryPreferencesForm open={preferencesOpen} onClose={() => setPreferencesOpen(false)} addressUac={primaryAddress?.uac ?? ''} />
    </div>
  );
};

export default CitizenApp;
