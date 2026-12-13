// Citizen pickup requests.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Package } from 'lucide-react';
import { Truck } from 'lucide-react';
import { CitizenPickupRequestCard } from './components';
import type { UnifiedDashboardContext } from './useUnifiedDashboard';

export const PickupRequestView = ({ dashboard }: { dashboard: UnifiedDashboardContext }) => {
  const {
    cancelRequest,
    pickupRequests,
    setPickupRequestOpen,
    t,
    updateRequest,
  } = dashboard;
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t('dashboard:requestPickup')}</h2>
          <p className="text-muted-foreground">{t('dashboard:requestPickupDescription')}</p>
        </div>
        <Badge variant="outline">
          <Package className="h-3 w-3 mr-1" />
          {t('common:postal')}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            {t('dashboard:schedulePickup')}
          </CardTitle>
          <CardDescription>{t('dashboard:schedulePickupDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => setPickupRequestOpen(true)}>
            <Package className="h-4 w-4 mr-2" />
            {t('dashboard:createPickupRequest')}
          </Button>
        </CardContent>
      </Card>

      {pickupRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard:myPickupRequests')}</CardTitle>
            <CardDescription>{t('dashboard:myPickupRequestsDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pickupRequests.map((request) => (
                <CitizenPickupRequestCard
                  key={request.id}
                  request={request}
                  onCancel={cancelRequest}
                  onUpdate={updateRequest}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
