// An order's post offices: where it was accepted and which office delivers it,
// and the office where the recipient asked to collect their mail, if they did.
// Dispatchers and supervisors can move an order that has not gone out yet.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Landmark } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { usePostOffices } from '@/hooks/usePoBoxes';
import { usePostalRole } from '@/hooks/usePostalRole';
import { orderHoldOffice } from '@/hooks/usePostOfficeStaff';
import type { DeliveryStatus } from '@/types/postal';

interface OrderOfficesProps {
  order: {
    id: string;
    status: DeliveryStatus;
    origin_office_id?: string | null;
    delivery_office_id?: string | null;
    recipient_po_box_id?: string | null;
  };
  onChanged?: () => void;
}

// Before an agent has the order
const MOVABLE: DeliveryStatus[] = ['pending_intake', 'ready_for_assignment'];

export const OrderOffices = ({ order, onChanged }: OrderOfficesProps) => {
  const { t } = useTranslation('postal');
  const { offices } = usePostOffices(true);
  const { isPostalDispatcher, isPostalSupervisor, isAdmin } = usePostalRole();
  const [holdOfficeId, setHoldOfficeId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setHoldOfficeId(null);
    if (order.recipient_po_box_id) return;
    // Only an office id counts; anything else means no office was asked for
    orderHoldOffice(order.id).then((id) => { if (!cancelled) setHoldOfficeId(typeof id === 'string' && id ? id : null); });
    return () => { cancelled = true; };
  }, [order.id, order.recipient_po_box_id]);

  if (offices.length === 0) return null;
  const name = (id: string | null | undefined) => offices.find((o) => o.id === id)?.name;
  // Box mail always stays with the box's office
  const canMove = (isPostalDispatcher || isPostalSupervisor || isAdmin)
    && !order.recipient_po_box_id && MOVABLE.includes(order.status);

  const move = async (officeId: string) => {
    setSaving(true);
    const { error } = await supabase.from('delivery_orders').update({ delivery_office_id: officeId }).eq('id', order.id);
    setSaving(false);
    if (error) {
      toast.error(t('offices.moveFailed'), { description: error.message });
      return;
    }
    toast.success(t('offices.moved', { name: name(officeId) ?? '' }));
    onChanged?.();
  };

  return (
    <div className="bg-muted/50 rounded-lg p-3 space-y-2 text-sm">
      <div className="flex items-center gap-2">
        <Landmark className="h-4 w-4 text-muted-foreground shrink-0" />
        <span className="text-muted-foreground">{t('offices.acceptedAt')}:</span>
        <span>{name(order.origin_office_id) ?? t('offices.unknown')}</span>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <Landmark className="h-4 w-4 text-muted-foreground shrink-0" />
        <span className="text-muted-foreground">{t('offices.deliveredByLabel')}:</span>
        {canMove ? (
          <Select value={order.delivery_office_id ?? ''} onValueChange={move} disabled={saving}>
            <SelectTrigger className="h-8 w-56" aria-label={t('offices.deliveredByLabel')}>
              <SelectValue placeholder={t('offices.unknown')} />
            </SelectTrigger>
            <SelectContent>
              {offices.filter((o) => o.active || o.id === order.delivery_office_id).map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span>{name(order.delivery_office_id) ?? t('offices.unknown')}</span>
        )}
      </div>
      {holdOfficeId && (
        <p className="text-warning">{t('offices.holdRequested', { name: name(holdOfficeId) ?? t('offices.unknown') })}</p>
      )}
    </div>
  );
};
