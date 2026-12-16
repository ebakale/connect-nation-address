// Mail from abroad: receiving items, customs decisions, duty and returns.
// Every change goes through a database function that checks who is asking.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { CounterPayment, DeliveryOrder, InternationalItem, PackageType } from '@/types/postal';
import { normalizeS10 } from '@/lib/international';
import type { PaymentInput } from './useCounterPayments';

export interface ReceiveInput {
  trackingNumber: string;
  originCountry: string;
  senderName: string;
  recipientName: string;
  recipientPhone: string;
  /** Exactly one of the two */
  recipientAddressUac: string | null;
  recipientPoBoxId: string | null;
  packageType: PackageType;
  weightGrams: number | null;
  contents: string;
  declaredValue: number | null;
  declaredCurrency: string;
  holdForCustoms: boolean;
}

export const receiveFromAbroad = async (input: ReceiveInput): Promise<DeliveryOrder> => {
  // The generated types mark every argument as required; the function takes null
  // for the optional ones (phone, address, box, weight, value)
  const { data, error } = await supabase.rpc('receive_international_item', {
    p_tracking_number: normalizeS10(input.trackingNumber),
    p_origin_country: input.originCountry,
    p_sender_name: input.senderName.trim(),
    p_recipient_name: input.recipientName.trim(),
    p_recipient_phone: (input.recipientPhone.trim() || null) as string,
    p_recipient_address_uac: input.recipientAddressUac as string,
    p_recipient_po_box_id: input.recipientPoBoxId as string,
    p_package_type: input.packageType,
    p_weight_grams: input.weightGrams as number,
    p_contents: input.contents.trim(),
    p_declared_value: input.declaredValue as number,
    p_declared_currency: input.declaredCurrency,
    p_hold_for_customs: input.holdForCustoms,
  });
  if (error) throw error;
  return data as unknown as DeliveryOrder;
};

export type CustomsDecision = 'released' | 'duty_due' | 'seized';

export const recordCustomsDecision = async (
  orderId: string, decision: CustomsDecision, details: { duty?: number; reference?: string; note?: string },
) => {
  const { error } = await supabase.rpc('record_customs_decision', {
    p_order_id: orderId,
    p_decision: decision,
    p_duty_amount: decision === 'duty_due' ? details.duty : undefined,
    p_reference: details.reference?.trim() || undefined,
    p_note: details.note?.trim() || undefined,
  });
  if (error) throw error;
};

export const takeCustomsDuty = async (orderId: string, input: PaymentInput): Promise<CounterPayment> => {
  const { data, error } = await supabase.rpc('take_customs_duty', {
    p_order_id: orderId,
    p_method: input.method,
    p_payer_name: input.payerName?.trim() || undefined,
    p_reference: input.method === 'mobile_money' ? input.reference?.trim() || undefined : undefined,
  });
  if (error) throw error;
  return data as unknown as CounterPayment;
};

export const returnToSender = async (orderId: string, reason: string) => {
  const { error } = await supabase.rpc('return_international_item', { p_order_id: orderId, p_reason: reason.trim() });
  if (error) throw error;
};

/** An item from abroad with the order it became */
export interface InternationalEntry extends InternationalItem {
  order: Pick<DeliveryOrder, 'id' | 'order_number' | 'status' | 'recipient_name' | 'recipient_phone'
    | 'recipient_address_uac' | 'recipient_po_box_id' | 'sender_name' | 'package_type' | 'weight_grams'>;
}

const ENTRY = `*, order:delivery_orders!inner(id, order_number, status, recipient_name, recipient_phone,
  recipient_address_uac, recipient_po_box_id, sender_name, package_type, weight_grams)`;

const asEntries = (rows: unknown[] | null) => ((rows ?? []) as InternationalEntry[]).map((r) => ({
  ...r,
  declared_value: r.declared_value == null ? null : Number(r.declared_value),
  duty_amount: r.duty_amount == null ? null : Number(r.duty_amount),
}));

/**
 * Items at customs (held or waiting for duty), at one office or all,
 * or, while searching, any item whose tracking number contains the text.
 */
export const useInternationalItems = (officeId: string | null, search: string) => {
  const [items, setItems] = useState<InternationalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const term = normalizeS10(search).replace(/[^A-Z0-9]/g, '');
    let query = supabase.from('international_items').select(ENTRY).order('received_at', { ascending: true });
    if (term) {
      query = query.ilike('tracking_number', `%${term}%`).limit(50);
    } else {
      query = query.in('customs_status', ['held', 'duty_due']);
      if (officeId) query = query.eq('received_office_id', officeId);
    }
    const { data } = await query;
    setItems(asEntries(data));
    setLoading(false);
  }, [officeId, search]);

  useEffect(() => { refresh(); }, [refresh]);
  return { items, loading, refresh };
};
