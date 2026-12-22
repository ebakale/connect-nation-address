import { useState, useEffect, useCallback, useRef } from 'react';
import i18n from '@/i18n/config';
import { supabase } from '@/integrations/supabase/client';
import { DeliveryOrder, DeliveryStatus, CreateDeliveryOrderInput, DeliveryStats } from '@/types/postal';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';
import { useUserRole } from './useUserRole';

import { POSTAL_ROLES, areaOfRoles } from '@/lib/roleArea';
/**
 * Limit orders to one post office: those it accepted or delivers, or only those
 * it delivers. A null office means the orders no office delivers yet.
 */
export interface OfficeScope {
  officeId: string | null;
  deliveredOnly?: boolean;
}

const officeFilter = (scope: OfficeScope) => scope.officeId === null
  ? 'delivery_office_id.is.null'
  : scope.deliveredOnly
  ? `delivery_office_id.eq.${scope.officeId}`
  : `origin_office_id.eq.${scope.officeId},delivery_office_id.eq.${scope.officeId}`;

export const useDeliveryOrders = (office?: OfficeScope | null) => {
  const officeKey = office ? officeFilter(office) : null;
  // Only the latest request's answer is shown, when filters change quickly
  const latestRequest = useRef(0);
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DeliveryStats | null>(null);
  const { user } = useAuth();
  const { isPostalSupervisor, isPostalDispatcher, isAdmin, scopesByRole } = useUserRole();

  // Get geographic scope for postal dispatchers/supervisors
  const getGeographicFilter = useCallback(() => {
    // Admins see all
    if (isAdmin) return null;
    
    // Find geographic scope from metadata
    const geoScope = (areaOfRoles(scopesByRole, POSTAL_ROLES, ['region', 'city', 'province']) ?? undefined);
    
    return geoScope || null;
  }, [scopesByRole, isAdmin]);

  const fetchOrders = useCallback(async (statusFilter?: DeliveryStatus | DeliveryStatus[]) => {
    if (!user) return;
    
    const request = ++latestRequest.current;
    setLoading(true);
    try {
      let query = supabase
        .from('delivery_orders')
        .select(`
          *,
          delivery_assignments (
            id,
            agent_id,
            assigned_at,
            acknowledged_at,
            started_at,
            estimated_delivery_time,
            route_sequence,
            notes,
            assigned_by
          ),
          counter_payments ( id, kind, voided_at ),
          international_item:international_items ( * )
        `)
        .order('created_at', { ascending: false });
      
      if (officeKey) query = query.or(officeKey);

      if (statusFilter) {
        if (Array.isArray(statusFilter)) {
          query = query.in('status', statusFilter);
        } else {
          query = query.eq('status', statusFilter);
        }
      }
      
      const { data, error } = await query;
      if (request !== latestRequest.current) return;
      
      if (error) throw error;
      
      let filteredData = data || [];
      const geoFilter = getGeographicFilter();
      
      // Apply geographic filtering for dispatchers/supervisors
      if (geoFilter && (isPostalDispatcher || isPostalSupervisor)) {
        // Get UACs from orders
        const uacs = filteredData.map(o => o.recipient_address_uac).filter((uac): uac is string => !!uac);
        
        if (uacs.length > 0) {
          // Look up addresses by UAC to get their region/city
          const { data: addresses } = await supabase
            .from('addresses')
            .select('uac, city, region')
            .in('uac', uacs);
          if (request !== latestRequest.current) return;
          
          // Build a map of UAC to location
          const uacLocationMap = new Map<string, { city?: string; region?: string }>();
          addresses?.forEach(addr => {
            uacLocationMap.set(addr.uac, { city: addr.city, region: addr.region });
          });
          
          // Filter orders by geographic scope
          filteredData = filteredData.filter(order => {
            const location = order.recipient_address_uac ? uacLocationMap.get(order.recipient_address_uac) : undefined;
            if (!location) return true; // Include if no address data found
            
            if (geoFilter.scope_type === 'city') {
              return location.city?.toLowerCase() === geoFilter.scope_value.toLowerCase();
            } else if (geoFilter.scope_type === 'region' || geoFilter.scope_type === 'province') {
              return location.region?.toLowerCase() === geoFilter.scope_value.toLowerCase();
            }
            return true;
          });
        }
      }
      
      setOrders(filteredData as DeliveryOrder[]);
    } catch (error) {
      if (request !== latestRequest.current) return;
      console.error('Error fetching delivery orders:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.ordersLoadFailed'),
        variant: 'destructive',
      });
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [user, getGeographicFilter, isPostalDispatcher, isPostalSupervisor, officeKey]);

  const fetchStats = useCallback(async () => {
    if (!user) return;
    
    try {
      const today = new Date().toISOString().split('T')[0];
      
      let statsQuery = supabase
        .from('delivery_orders')
        .select('status, scheduled_date, completed_at, recipient_address_uac');
      if (officeKey) statsQuery = statsQuery.or(officeKey);
      const { data, error } = await statsQuery;
      
      if (error) throw error;
      
      let orders = data || [];
      
      // Apply geographic filtering for dispatchers/supervisors (same as fetchOrders)
      const geoFilter = getGeographicFilter();
      if (geoFilter && (isPostalDispatcher || isPostalSupervisor)) {
        const uacs = orders.map(o => o.recipient_address_uac).filter((uac): uac is string => !!uac);
        
        if (uacs.length > 0) {
          const { data: addresses } = await supabase
            .from('addresses')
            .select('uac, city, region')
            .in('uac', uacs);
          
          const uacLocationMap = new Map<string, { city?: string; region?: string }>();
          addresses?.forEach(addr => {
            uacLocationMap.set(addr.uac, { city: addr.city, region: addr.region });
          });
          
          orders = orders.filter(order => {
            const location = order.recipient_address_uac ? uacLocationMap.get(order.recipient_address_uac) : undefined;
            if (!location) return true;
            
            if (geoFilter.scope_type === 'city') {
              return location.city?.toLowerCase() === geoFilter.scope_value.toLowerCase();
            } else if (geoFilter.scope_type === 'region' || geoFilter.scope_type === 'province') {
              return location.region?.toLowerCase() === geoFilter.scope_value.toLowerCase();
            }
            return true;
          });
        }
      }
      
      const todayOrders = orders.filter(o => 
        o.scheduled_date === today || 
        (o.completed_at && o.completed_at.startsWith(today))
      );
      
      const stats: DeliveryStats = {
        total_orders: orders.length,
        pending_intake: orders.filter(o => o.status === 'pending_intake').length,
        ready_for_assignment: orders.filter(o => o.status === 'ready_for_assignment').length,
        assigned: orders.filter(o => o.status === 'assigned').length,
        out_for_delivery: orders.filter(o => o.status === 'out_for_delivery').length,
        delivered: orders.filter(o => o.status === 'delivered').length,
        failed: orders.filter(o => o.status === 'failed_delivery' || o.status === 'address_not_found').length,
        returned: orders.filter(o => o.status === 'returned_to_sender').length,
        in_po_box: orders.filter(o => o.status === 'in_po_box').length,
        awaiting_collection: orders.filter(o => o.status === 'awaiting_collection').length,
        held_at_customs: orders.filter(o => o.status === 'held_at_customs').length,
        today_deliveries: todayOrders.length,
        today_completed: todayOrders.filter(o => o.status === 'delivered').length,
      };
      
      setStats(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, [user, getGeographicFilter, isPostalDispatcher, isPostalSupervisor, officeKey]);

  const createOrder = async (input: CreateDeliveryOrderInput): Promise<DeliveryOrder | null> => {
    if (!user) return null;
    
    try {
      const { data, error } = await supabase
        .from('delivery_orders')
        .insert({
          ...input,
          created_by: user.id,
          order_number: '', // Will be auto-generated by trigger
        })
        .select()
        .single();
      
      if (error) throw error;
      
      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.orderCreated'),
      });
      
      await fetchOrders();
      await fetchStats();
      
      return data as DeliveryOrder;
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.orderCreateFailed'),
        variant: 'destructive',
      });
      return null;
    }
  };

  const updateOrderStatus = async (
    orderId: string,
    newStatus: DeliveryStatus,
    reason?: string,
    notes?: string
  ): Promise<boolean> => {
    if (!user) return false;
    
    try {
      const updateData: Record<string, unknown> = { status: newStatus };
      
      // Set completion info if delivered or final status
      if (['delivered', 'in_po_box', 'failed_delivery', 'address_not_found', 'returned_to_sender', 'cancelled'].includes(newStatus)) {
        updateData.completed_at = new Date().toISOString();
        updateData.completed_by = user.id;
      }
      
      const { error } = await supabase
        .from('delivery_orders')
        .update(updateData)
        .eq('id', orderId);
      
      if (error) throw error;
      
      // Log the status change with reason/notes
      if (reason || notes) {
        await supabase
          .from('delivery_status_logs')
          .insert({
            order_id: orderId,
            new_status: newStatus,
            changed_by: user.id,
            reason,
            notes,
          });
      }
      
      toast({
        title: i18n.t('common:notices.doneTitle'),
        description: i18n.t('common:notices.orderStatusSaved'),
      });
      
      await fetchOrders();
      await fetchStats();
      
      return true;
    } catch (error) {
      console.error('Error updating order status:', error);
      toast({
        title: i18n.t('common:notices.errorTitle'),
        description: i18n.t('common:notices.orderStatusFailed'),
        variant: 'destructive',
      });
      return false;
    }
  };

  const markAsReadyForAssignment = async (orderId: string): Promise<boolean> => {
    return updateOrderStatus(orderId, 'ready_for_assignment');
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
      fetchStats();
    }
  }, [user, fetchOrders, fetchStats]);

  return {
    orders,
    loading,
    stats,
    fetchOrders,
    fetchStats,
    createOrder,
    updateOrderStatus,
    markAsReadyForAssignment,
  };
};
