// Citizen delivery preferences.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings } from 'lucide-react';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const DeliveryPreferencesView = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const {
    addressesLoading,
    citizenAddressDetails,
    setDeliveryPreferencesOpen,
    setSelectedAddressForPrefs,
    t,
  } = dashboard;
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t('dashboard:deliveryPreferences')}</h2>
          <p className="text-muted-foreground">{t('dashboard:deliveryPreferencesDescription')}</p>
        </div>
        <Badge variant="outline">
          <Settings className="h-3 w-3 mr-1" />
          {t('common:preferences')}
        </Badge>
      </div>

      {addressesLoading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground text-center">
              {t('common:loading')}...
            </p>
          </CardContent>
        </Card>
      ) : citizenAddressDetails.length > 0 ? (
        <div className="grid gap-4">
          {citizenAddressDetails.map((address) => (
            <Card key={address.uac}>
              <CardHeader>
                <CardTitle className="text-lg">{address.street}</CardTitle>
                <CardDescription>{address.city} - UAC: {address.uac}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  variant="outline"
                  onClick={() => {
                    setSelectedAddressForPrefs(address.uac);
                    setDeliveryPreferencesOpen(true);
                  }}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  {t('dashboard:managePreferences')}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground text-center">
              {t('dashboard:noAddressesForPreferences')}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
