// Shortcuts for citizens.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, Phone, Home, Plus, Package } from 'lucide-react';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const CitizenQuickActions = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const { isCitizen, setActiveView, t } = dashboard;
  return (
    <>
      {isCitizen && (
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle className="text-lg">{t('dashboard:quickActions')}</CardTitle>
            <p className="text-sm text-muted-foreground">{t('dashboard:selectActionBelow', 'Select an action below')}</p>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Button
              variant="outline"
              className="h-auto min-h-[100px] flex flex-col items-center justify-center gap-2 p-4 hover:bg-primary/5"
              onClick={() => setActiveView('unified-address-request')}
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <Plus className="h-5 w-5 text-primary" />
              </div>
              <div className="text-center">
                <div className="font-semibold text-sm">{t('dashboard:registerAddress')}</div>
                <div className="text-xs text-muted-foreground mt-1">{t('dashboard:registerResidentialBusiness')}</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto min-h-[100px] flex flex-col items-center justify-center gap-2 p-4 hover:bg-primary/5"
              onClick={() => setActiveView('address-search')}
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <Search className="h-5 w-5 text-primary" />
              </div>
              <div className="text-center">
                <div className="font-semibold text-sm">{t('dashboard:addressSearch')}</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto min-h-[100px] flex flex-col items-center justify-center gap-2 p-4 hover:bg-primary/5"
              onClick={() => setActiveView('citizen-address-portal')}
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <Home className="h-5 w-5 text-primary" />
              </div>
              <div className="text-center">
                <div className="font-semibold text-sm">{t('dashboard:myAddresses')}</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto min-h-[100px] flex flex-col items-center justify-center gap-2 p-4 hover:bg-primary/5"
              onClick={() => setActiveView('emergency-contacts')}
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <Phone className="h-5 w-5 text-primary" />
              </div>
              <div className="text-center">
                <div className="font-semibold text-sm">{t('dashboard:emergencyContacts')}</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="h-auto min-h-[100px] flex flex-col items-center justify-center gap-2 p-4 hover:bg-primary/5"
              onClick={() => setActiveView('my-deliveries')}
            >
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div className="text-center">
                <div className="font-semibold text-sm">{t('dashboard:myDeliveries')}</div>
                <div className="text-xs text-muted-foreground mt-1">{t('dashboard:myDeliveriesDesc')}</div>
              </div>
            </Button>
          </CardContent>
        </Card>
      )}
    </>
  );
};
