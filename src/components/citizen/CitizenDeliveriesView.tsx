import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { Package, Truck, CheckCircle2, XCircle, Clock, RotateCcw, ChevronRight, Inbox, Building2, Globe } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { statusTone } from '@/lib/statusTone';
import { FilterTabs, FilterList, FilterTrigger, FilterContent } from '@/components/ui/filter-tabs';
import { useCitizenDeliveries, CitizenDelivery } from '@/hooks/useCitizenDeliveries';
import { CitizenDeliveryDetailSheet } from './CitizenDeliveryDetailSheet';
import { EmptyState } from '@/components/ui/empty-state';

interface CitizenDeliveriesViewProps {
  /** Shown as the empty list's action when given. */
  onRequestPickup?: () => void;
}

const CitizenDeliveriesView: React.FC<CitizenDeliveriesViewProps> = ({ onRequestPickup }) => {
  const { t, i18n } = useTranslation('postal');
  const { deliveries, loading, error, filter, setFilter, refetch } = useCitizenDeliveries();
  const [selectedDelivery, setSelectedDelivery] = useState<CitizenDelivery | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle2 className="h-4 w-4 text-primary" />;
      case 'out_for_delivery':
        return <Truck className="h-4 w-4 text-secondary" />;
      case 'failed_delivery':
      case 'address_not_found':
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'returned_to_sender':
        return <RotateCcw className="h-4 w-4 text-warning" />;
      case 'in_po_box':
        return <Inbox className="h-4 w-4 text-primary" />;
      case 'awaiting_collection':
        return <Building2 className="h-4 w-4 text-warning" />;
      case 'held_at_customs':
        return <Globe className="h-4 w-4 text-warning" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => statusTone(status);

  const handleOpenDetail = (delivery: CitizenDelivery) => {
    setSelectedDelivery(delivery);
    setDetailOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">{t('common:buttons.loading', 'Loading...')}</div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-destructive">
            <XCircle className="h-12 w-12 mx-auto mb-4" />
            <p>{error}</p>
            <Button onClick={refetch} variant="outline" className="mt-4">
              {t('common:buttons.retry', 'Retry')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" key={i18n.resolvedLanguage}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            {t('myDeliveries.title', 'My Deliveries')}
          </CardTitle>
          <CardDescription>
            {t('myDeliveries.description', 'Track packages being delivered to your registered addresses')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FilterTabs value={filter} onValueChange={(v) => setFilter(v as any)}>
            <FilterList>
              <FilterTrigger value="all">{t('myDeliveries.all', 'All')}</FilterTrigger>
              <FilterTrigger value="active">{t('myDeliveries.active', 'Active')}</FilterTrigger>
              <FilterTrigger value="completed">{t('myDeliveries.completed', 'Completed')}</FilterTrigger>
            </FilterList>

            <FilterContent value={filter} className="mt-0">
              {deliveries.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title={t('myDeliveries.noDeliveries', 'No deliveries found')}
                  description={t('myDeliveries.noDeliveriesDesc', 'Packages sent to your registered addresses will appear here')}
                  action={onRequestPickup ? {
                    label: t('myDeliveries.requestPickup', 'Request a Pickup'),
                    onClick: onRequestPickup,
                    variant: 'outline',
                  } : undefined}
                />
              ) : (
                <div className="space-y-2">
                  {deliveries.map((delivery) => (
                    <button
                      key={delivery.id}
                      onClick={() => handleOpenDetail(delivery)}
                      className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left border rounded-lg"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {getStatusIcon(delivery.status)}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-medium">{delivery.order_number}</span>
                            <Badge variant={getStatusBadgeVariant(delivery.status)} className="text-xs">
                              {t(`status.${delivery.status}`)}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground flex flex-wrap gap-2">
                            <span>{t(`package.types.${delivery.package_type}`)}</span>
                            <span>•</span>
                            <span>{format(new Date(delivery.created_at), 'MMM d, yyyy')}</span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </FilterContent>
          </FilterTabs>
        </CardContent>
      </Card>

      <CitizenDeliveryDetailSheet
        delivery={selectedDelivery}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
};

export { CitizenDeliveriesView };
export default CitizenDeliveriesView;
