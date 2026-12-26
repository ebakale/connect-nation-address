import { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useDeliveryOrders } from '@/hooks/useDeliveryOrders';
import { usePostalRole } from '@/hooks/usePostalRole';
import { DeliveryStatus } from '@/types/postal';
import { DeliveryOrderDetail } from './DeliveryOrderDetail';
import { useDetailParam } from '@/hooks/useDetailParam';
import { OrderAssignmentPanel } from './OrderAssignmentPanel';
import { OrderStatusFilter } from './OrderStatusFilter';
import { Package, MapPin, Clock, User, ChevronRight, ArrowRight, Loader2, Users } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { statusTone } from '@/lib/statusTone';
import { OrderDestination } from './OrderDestination';
import { ALL_OFFICES, NO_OFFICE, OfficeFilter } from './OfficeFilter';
import { AssignOfficeBar } from './AssignOfficeBar';
import { countryName } from '@/lib/international';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { useMyPostOffice } from '@/hooks/usePostOfficeStaff';
interface DeliveryOrdersListProps {
  showAssignmentPanel?: boolean;
  /** Change it to load the orders again, e.g. after one was added */
  reloadKey?: number;
}

// Role-specific default filters
const getRoleDefaultFilter = (
  isClerk: boolean,
  isDispatcher: boolean,
  isAgent: boolean
): DeliveryStatus | 'all' => {
  if (isClerk) return 'pending_intake';
  if (isDispatcher) return 'ready_for_assignment';
  return 'all';
};

export const DeliveryOrdersList = ({ showAssignmentPanel = false, reloadKey = 0 }: DeliveryOrdersListProps) => {
  const { t, i18n } = useTranslation('postal');
  // Lists open on the person's own office; they can switch to another or all.
  // The assignment view counts only the orders an office delivers.
  const { offices } = usePostOffices();
  const { officeId: myOfficeId } = useMyPostOffice();
  const [officeChoice, setOfficeChoice] = useState<string | null>(null);
  const officeValue = officeChoice ?? myOfficeId ?? ALL_OFFICES;
  const withoutOffice = officeValue === NO_OFFICE;
  const officeScope = useMemo(
    () => (officeValue === ALL_OFFICES ? null
      : { officeId: officeValue === NO_OFFICE ? null : officeValue, deliveredOnly: showAssignmentPanel }),
    [officeValue, showAssignmentPanel],
  );
  const officeById = useMemo(() => new Map(offices.map((o) => [o.id, o])), [offices]);
  const { orders, loading, stats, fetchOrders, fetchStats, markAsReadyForAssignment } = useDeliveryOrders(officeScope);
  const { canUpdateOrderStatus, canAssignOrders, isPostalClerk, isPostalDispatcher, isPostalAgent, isPostalSupervisor, isAdmin } = usePostalRole();
  // Supervisors see the orders waiting to be assigned; dispatchers choose and assign them
  const pickable = showAssignmentPanel && canAssignOrders;
  // Supervisors choose orders that have no post office and give them one
  const canGiveOffice = !showAssignmentPanel && withoutOffice && (isPostalSupervisor || isAdmin);
  const selectable = pickable || canGiveOffice;
  // Counter staff see which orders still owe postage
  const isCounterStaff = isPostalClerk || isPostalDispatcher || isPostalSupervisor || isAdmin;
  
  // Initialize filter based on role
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>(() => 
    showAssignmentPanel ? 'ready_for_assignment' : getRoleDefaultFilter(isPostalClerk, isPostalDispatcher, isPostalAgent)
  );
  
  // The open order lives in the page address (?order=<id>)
  const detail = useDetailParam('order');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Fetch orders when a filter changes
  useEffect(() => {
    if (statusFilter === 'all') {
      fetchOrders();
    } else {
      fetchOrders(statusFilter);
    }
  }, [statusFilter, fetchOrders, reloadKey]);

  // Filter orders for assignment view - only show ready_for_assignment.
  // Mail for a PO box is sorted at the counter, never given to an agent.
  const displayOrders = showAssignmentPanel 
    ? orders.filter(o => o.status === 'ready_for_assignment' && !o.recipient_po_box_id)
    : orders;

  const getStatusBadgeVariant = (status: DeliveryStatus) => statusTone(status);

  // ?order=<id> on the assignments page (from My work): choose that order, ready
  // to pick an agent, and bring it into view
  const preselected = useRef<string | null>(null);
  useEffect(() => {
    if (!pickable || !detail.id || preselected.current === detail.id) return;
    if (!displayOrders.some((o) => o.id === detail.id)) return;
    preselected.current = detail.id;
    setSelectedOrderIds([detail.id]);
    requestAnimationFrame(() => document.getElementById(`order-${detail.id}`)?.scrollIntoView({ block: 'center' }));
  }, [pickable, detail.id, displayOrders]);

  const getPriorityLabel = (level: number) => {
    const labels: Record<number, string> = {
      1: t('priority.level1'),
      2: t('priority.level2'),
      3: t('priority.level3'),
      4: t('priority.level4'),
      5: t('priority.level5'),
    };
    return labels[level] || t('priority.level3');
  };

  const selectedOrder = detail.id ? orders.find((o) => o.id === detail.id) ?? null : null;

  const handleOrderClick = (order: typeof orders[0]) => {
    if (showAssignmentPanel) return; // Don't open detail in assignment mode
    detail.open(order.id);
  };

  const handleCheckboxChange = (orderId: string, checked: boolean) => {
    if (checked) {
      setSelectedOrderIds(prev => [...prev, orderId]);
    } else {
      setSelectedOrderIds(prev => prev.filter(id => id !== orderId));
    }
  };

  const handleSelectAll = () => {
    if (selectedOrderIds.length === displayOrders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(displayOrders.map(o => o.id));
    }
  };

  const handleAssignmentComplete = () => {
    setSelectedOrderIds([]);
    fetchOrders(statusFilter === 'all' ? undefined : statusFilter);
  };

  const handleOfficeChange = (value: string) => {
    setOfficeChoice(value);
    setSelectedOrderIds([]);
    // Orders from before the post offices are often past the first steps: show every status
    if (value === NO_OFFICE && !showAssignmentPanel) setStatusFilter('all');
  };

  const handleOfficesGiven = () => {
    setSelectedOrderIds([]);
    fetchOrders(statusFilter === 'all' ? undefined : statusFilter);
    fetchStats();
  };

  const handleMarkReady = async (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation();
    setUpdatingOrderId(orderId);
    try {
      await markAsReadyForAssignment(orderId);
      // Refetch with current filter
      fetchOrders(statusFilter === 'all' ? undefined : statusFilter);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleFilterChange = (newFilter: DeliveryStatus | 'all') => {
    setStatusFilter(newFilter);
    setSelectedOrderIds([]);
  };

  // An open order stays open while the list loads again
  if (loading && !selectedOrder) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">{t('messages.loadingOrders')}</p>
        </CardContent>
      </Card>
    );
  }

  // The offices that deliver the selected orders: agents are picked to match
  const selectedOfficeIds = [...new Set(
    displayOrders.filter((o) => selectedOrderIds.includes(o.id)).map((o) => o.delivery_office_id).filter((id): id is string => !!id),
  )];

  const ordersList = (
    <div className="space-y-3 overflow-hidden">
      <OfficeFilter offices={offices} value={officeValue} onChange={handleOfficeChange} myOfficeId={myOfficeId} offerNone={isCounterStaff} />
      {/* Status Filter - hide in assignment mode since it's already filtered */}
      {!showAssignmentPanel && (
        <OrderStatusFilter
          activeFilter={statusFilter}
          onFilterChange={handleFilterChange}
          stats={stats}
        />
      )}

      {displayOrders.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {withoutOffice
                ? t('offices.noneWithoutOffice')
                : showAssignmentPanel 
                ? t('assignment.noOrdersToAssign', 'No orders ready for assignment')
                : statusFilter !== 'all' 
                  ? t('filters.noOrdersWithStatus', 'No orders with this status')
                  : t('order.noOrders')
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {canGiveOffice && (
            <AssignOfficeBar
              orders={displayOrders.filter((o) => selectedOrderIds.includes(o.id))}
              offices={offices}
              onDone={handleOfficesGiven}
            />
          )}

          {/* Select all, where orders can be chosen */}
          {selectable && displayOrders.length > 0 && (
            <div className="flex items-center gap-3 p-2 bg-muted rounded-lg">
              <Checkbox
                aria-label={t('assignment.selectAll', 'Select all')}
                checked={selectedOrderIds.length === displayOrders.length}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm text-muted-foreground">
                {t('assignment.selectAll', 'Select all')} ({displayOrders.length})
              </span>
            </div>
          )}

          {displayOrders.map((order) => {
            const isSelected = selectedOrderIds.includes(order.id);

            return (
              <Card 
                key={order.id} 
                id={`order-${order.id}`}
                className={cn(
                  'transition-all overflow-hidden',
                  showAssignmentPanel 
                    ? 'cursor-default' 
                    : 'hover:shadow-md cursor-pointer',
                  isSelected && 'ring-2 ring-primary border-primary',
                  detail.id === order.id && 'border-primary bg-primary/5'
                )}
                onClick={() => handleOrderClick(order)}
              >
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    {/* Checkbox, where orders can be chosen */}
                    {selectable && (
                      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label={order.order_number}
                          checked={isSelected}
                          onCheckedChange={(checked) => 
                            handleCheckboxChange(order.id, checked as boolean)
                          }
                        />
                      </div>
                    )}

                    {/* Order Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-medium text-foreground">
                          {order.order_number}
                        </span>
                        <Badge variant={getStatusBadgeVariant(order.status) as any}>
                          {t(`status.${order.status}`)}
                        </Badge>
                        {order.priority_level <= 2 && (
                          <Badge variant="destructive" className="text-xs">
                            {getPriorityLabel(order.priority_level)}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <User className="h-4 w-4 shrink-0" />
                          <span className="truncate">{order.recipient_name}</span>
                        </div>
                        <OrderDestination uac={order.recipient_address_uac} poBoxId={order.recipient_po_box_id} unit={order.recipient_unit} withIcon
                          className="text-sm text-muted-foreground min-w-0 truncate" />
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4 shrink-0" />
                          <span>{format(new Date(order.created_at), 'MMM d, yyyy HH:mm')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Package Type & Actions */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        {t(`package.types.${order.package_type}`)}
                      </Badge>
                      {order.international_item && (
                        <Badge variant="outline" className="text-xs">
                          {t('international.fromCountry', { country: countryName(order.international_item.origin_country, i18n.language) })}
                        </Badge>
                      )}
                      {/* Postage on mail from abroad was paid where it was posted */}
                      {isCounterStaff && order.status !== 'cancelled' && !order.international_item
                        && !order.counter_payments?.some((p) => p.kind === 'postage' && !p.voided_at) && (
                        <Badge variant="warning" className="text-xs">{t('payments.unpaid')}</Badge>
                      )}
                      {order.delivery_office_id && officeById.get(order.delivery_office_id) && (
                        <Badge variant="muted" className="text-xs font-mono" title={t('offices.deliveredBy', { name: officeById.get(order.delivery_office_id)!.name })}>
                          {officeById.get(order.delivery_office_id)!.code}
                        </Badge>
                      )}
                      
                      {/* Quick Mark Ready Button for Clerks */}
                      {!showAssignmentPanel && canUpdateOrderStatus && order.status === 'pending_intake' && (
                        <Button
                          variant="default"
                          size="sm"
                          className="shrink-0"
                          disabled={updatingOrderId === order.id}
                          onClick={(e) => handleMarkReady(e, order.id)}
                        >
                          {updatingOrderId === order.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <>
                              <ArrowRight className="h-3 w-3 mr-1" />
                              {t('actions.markReady')}
                            </>
                          )}
                        </Button>
                      )}
                      
                      {!showAssignmentPanel && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOrderClick(order);
                          }}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );

  // Assignment mode with side panel on desktop, bottom sheet on mobile
  if (pickable) {
    return (
      <div className="space-y-4">
        {/* Mobile: Floating action button + bottom sheet */}
        <div className="lg:hidden">
          {ordersList}
          
          {/* Fixed bottom bar for mobile assignment */}
          {selectedOrderIds.length > 0 && (
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t border-border shadow-elevated z-40">
              <Sheet>
                <SheetTrigger asChild>
                  <Button className="w-full min-h-[48px]">
                    <Users className="h-4 w-4 mr-2" />
                    {t('assignment.assignSelected', 'Assign')} ({selectedOrderIds.length})
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="h-[85vh] overflow-y-auto">
                  <SheetHeader className="mb-4">
                    <SheetTitle>{t('assignment.title')}</SheetTitle>
                  </SheetHeader>
                  <OrderAssignmentPanel
                    selectedOrderIds={selectedOrderIds}
                    officeIds={selectedOfficeIds}
                    onAssignmentComplete={handleAssignmentComplete}
                    onClearSelection={() => setSelectedOrderIds([])}
                  />
                </SheetContent>
              </Sheet>
            </div>
          )}
          
          {/* Add padding at bottom to prevent content being hidden behind fixed bar */}
          {selectedOrderIds.length > 0 && <div className="h-20" />}
        </div>

        {/* Desktop: Side-by-side layout */}
        <div className="hidden lg:grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            {ordersList}
          </div>
          <div className="lg:col-span-1">
            <div className="sticky top-4">
              <OrderAssignmentPanel
                selectedOrderIds={selectedOrderIds}
                officeIds={selectedOfficeIds}
                onAssignmentComplete={handleAssignmentComplete}
                onClearSelection={() => setSelectedOrderIds([])}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {ordersList}
      <DeliveryOrderDetail 
        order={selectedOrder}
        open={!!selectedOrder}
        onOpenChange={(open) => { if (!open) detail.close(); }}
        onOrderUpdated={() => fetchOrders(statusFilter === 'all' ? undefined : statusFilter)}
      />
    </>
  );
};
