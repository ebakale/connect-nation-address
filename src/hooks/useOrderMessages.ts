// Text messages (SMS) about orders: what was sent, and switching box messages on or off.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SmsMessage } from '@/types/postal';

/** The messages about one order, for postal staff */
export const useOrderMessages = (orderId: string | null) => {
  const [messages, setMessages] = useState<SmsMessage[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!orderId) { setMessages([]); setLoaded(true); return; }
    const { data } = await supabase.from('sms_outbox')
      .select('id, order_id, event, phone, language, body, status, attempts, last_error, created_at, sent_at')
      .eq('order_id', orderId)
      .order('created_at');
    setMessages((data ?? []) as SmsMessage[]);
    setLoaded(true);
  }, [orderId]);

  useEffect(() => { refresh(); }, [refresh]);
  return { messages, loaded, refresh };
};

/** The box holder, or counter staff, switch messages about box mail on or off */
export const setPoBoxSms = async (boxId: string, on: boolean) => {
  const { error } = await supabase.rpc('set_po_box_sms', { p_box_id: boxId, p_on: on });
  if (error) throw error;
};
