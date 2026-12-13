// Address search and pending requests on the overview.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, MapPin, FileCheck, Building2 } from 'lucide-react';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { AddressSearch, UniversalDashboardLocationMap, BusinessDirectory } from './components';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const OverviewSearchSection = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const {
    hasNDAAAccess,
    isAdmin,
    selectedAddress,
    setActiveView,
    setSelectedAddress,
    t,
  } = dashboard;
  return (
    <>
      {!isAdmin && !hasNDAAAccess && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-3 space-y-6">
            {/* Search Addresses */}
            <Card className="shadow-card w-full">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Search className="h-5 w-5" />
                  {t('dashboard:searchAddresses')}
                </CardTitle>
                <CardDescription className="text-sm">
                  {t('dashboard:findVerifiedAddresses')}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <AddressSearch 
                  onSelectAddress={setSelectedAddress}
                />
              </CardContent>
            </Card>

            {/* Search Tips */}
            <Card className="shadow-card w-full">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">{t('dashboard:searchTips')}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <p className="font-medium text-sm">{t('dashboard:searchByUac')}</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{t('dashboard:searchByUacDesc')}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-sm">{t('dashboard:searchByAddress')}</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{t('dashboard:searchByAddressDesc')}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-sm">{t('dashboard:searchByCity')}</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{t('dashboard:searchByCityDesc')}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Nearby Map and Points of Interest */}
            <Card className="shadow-card w-full">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapPin className="h-5 w-5" />
                  {t('dashboard:nearbyMapPoi')}
                </CardTitle>
                <CardDescription className="text-sm">
                  {t('dashboard:nearbyMapDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="min-h-[400px] sm:min-h-[500px] w-full">
                  <MapErrorBoundary>
                    <UniversalDashboardLocationMap
                      searchedAddress={selectedAddress}
                      onAddressSearched={setSelectedAddress}
                    />
                  </MapErrorBoundary>
                </div>
              </CardContent>
            </Card>

            {/* Business Directory */}
            <Card className="shadow-card w-full">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Building2 className="h-5 w-5" />
                  {t('business:directory.title', { defaultValue: 'Business Directory' })}
                </CardTitle>
                <CardDescription className="text-sm">
                  {t('business:directory.description', { defaultValue: 'Find registered businesses and services' })}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <BusinessDirectory />
              </CardContent>
            </Card>

            {/* Map Features */}
            <Card className="shadow-card w-full">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">{t('dashboard:mapFeatures')}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <p className="font-medium text-sm">{t('dashboard:currentLocation')}</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{t('dashboard:currentLocationDesc')}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-sm">{t('dashboard:nearbyAddresses')}</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{t('dashboard:nearbyAddressesDesc')}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="font-medium text-sm">{t('dashboard:pointsOfInterest')}</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{t('dashboard:pointsOfInterestDesc')}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Only visible on larger screens */}
          <div className="xl:col-span-1 space-y-6">
            <Card className="shadow-card w-full sticky top-6">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">{t('dashboard:quickActions')}</CardTitle>
                <CardDescription className="text-sm">
                  {t('dashboard:additionalToolsShortcuts')}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  <Button 
                    onClick={() => setActiveView('recent-searches')}
                    className="w-full justify-start gap-2 h-auto py-3"
                    variant="outline"
                  >
                    <Search className="h-4 w-4" />
                    <div className="text-left">
                      <div className="font-medium">{t('dashboard:recentSearches')}</div>
                      <div className="text-xs text-muted-foreground">{t('dashboard:recentSearchesDesc')}</div>
                    </div>
                  </Button>

                  <Button 
                    onClick={() => setActiveView('saved-addresses')}
                    className="w-full justify-start gap-2 h-auto py-3"
                    variant="outline"
                  >
                    <MapPin className="h-4 w-4" />
                    <div className="text-left">
                      <div className="font-medium">{t('dashboard:savedAddresses')}</div>
                      <div className="text-xs text-muted-foreground">{t('dashboard:savedAddressesDesc')}</div>
                    </div>
                  </Button>

                  <Button 
                    onClick={() => setActiveView('address-data')}
                    className="w-full justify-start gap-2 h-auto py-3"
                    variant="outline"
                  >
                    <FileCheck className="h-4 w-4" />
                    <div className="text-left">
                      <div className="font-medium">{t('dashboard:exportData')}</div>
                      <div className="text-xs text-muted-foreground">{t('dashboard:exportDataDesc')}</div>
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
};
