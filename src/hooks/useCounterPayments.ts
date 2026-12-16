// Postage rates, the yearly box rent, and payments taken at the counter.
// Prices are worked out by the database; the app never sends an amount.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { CounterPayment, PackageType, PaymentMethod, PostageRate } from '@/types/postal';

export interface PaymentInput {
  method: PaymentMethod;
  payerName?: string;
  reference?: string;
  waiverReason?: string;
}

const paymentArgs = (input: PaymentInput) => ({
  p_method: input.method,
  p_payer_name: input.payerName?.trim() || undefined,
  p_reference: input.method === 'mobile_money' ? input.reference?.trim() || undefined : undefined,
  p_waiver_reason: input.method === 'waived' ? input.waiverReason?.trim() : undefined,
});

export const takePostage = async (orderId: string, input: PaymentInput): Promise<CounterPayment> => {
  const { data, error } = await supabase.rpc('take_postage', { p_order_id: orderId, ...paymentArgs(input) });
  if (error) throw error;
  return data as unknown as CounterPayment;
};

export const takeBoxRent = async (boxId: string, input: PaymentInput): Promise<CounterPayment> => {
  const { data, error } = await supabase.rpc('take_po_box_rent', { p_box_id: boxId, ...paymentArgs(input) });
  if (error) throw error;
  return data as unknown as CounterPayment;
};

export const voidPayment = async (paymentId: string, reason: string) => {
  const { error } = await supabase.rpc('void_counter_payment', { p_payment_id: paymentId, p_reason: reason });
  if (error) throw error;
};

/** The postage for a package, from the rates table; null when no rate fits */
export const postagePrice = async (packageType: PackageType, weightGrams: number | null | undefined): Promise<number | null> => {
  const { data, error } = await supabase.rpc('postage_price', { p_package_type: packageType, p_weight_grams: (weightGrams ?? null) as number }); // the generated types mark it required; null means no weight
  // A number, or null when no rate fits (numeric may come back as a string)
  if (error) return null;
  const price = typeof data === 'number' ? data : typeof data === 'string' ? Number(data) : NaN;
  return Number.isFinite(price) ? price : null;
};

/** The postage rates and the yearly box rent, with the supervisor's changes */
export const useCounterTariff = () => {
  const [rates, setRates] = useState<PostageRate[]>([]);
  const [boxRent, setBoxRentState] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [{ data: r }, { data: f }] = await Promise.all([
      supabase.from('postage_rates').select('id, package_type, max_weight_grams, price').order('package_type').order('max_weight_grams', { nullsFirst: false }),
      supabase.from('postal_fees').select('code, price').eq('code', 'po_box_rent_year').maybeSingle(),
    ]);
    setRates(((r ?? []) as PostageRate[]).map((x) => ({ ...x, price: Number(x.price) })));
    setBoxRentState(f ? Number(f.price) : null);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const saveRate = async (rate: Omit<PostageRate, 'id'> & { id?: string }) => {
    const row = { package_type: rate.package_type, max_weight_grams: rate.max_weight_grams, price: rate.price };
    const { error } = rate.id
      ? await supabase.from('postage_rates').update(row).eq('id', rate.id)
      : await supabase.from('postage_rates').insert(row);
    if (error) throw error;
    await refresh();
  };

  const deleteRate = async (id: string) => {
    const { error } = await supabase.from('postage_rates').delete().eq('id', id);
    if (error) throw error;
    await refresh();
  };

  const setBoxRent = async (price: number) => {
    const { error } = await supabase.from('postal_fees').upsert({ code: 'po_box_rent_year', price }, { onConflict: 'code' });
    if (error) throw error;
    await refresh();
  };

  return { rates, boxRent, loading, refresh, saveRate, deleteRate, setBoxRent };
};

/** A payment with what it was for, as the takings list shows it */
export interface TakingsPayment extends CounterPayment {
  order: { order_number: string } | null;
  po_box: { box_number: string } | null;
}

/** The payments taken at one office on one day (local time) */
export const useTakings = (officeId: string | null, day: string) => {
  const [payments, setPayments] = useState<TakingsPayment[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!officeId) { setPayments([]); return; }
    setLoading(true);
    const start = new Date(`${day}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const { data } = await supabase.from('counter_payments')
      .select('*, order:delivery_orders(order_number), po_box:po_boxes(box_number)')
      .eq('post_office_id', officeId)
      .gte('received_at', start.toISOString())
      .lt('received_at', end.toISOString())
      .order('received_at', { ascending: false });
    setPayments(((data ?? []) as unknown as TakingsPayment[]).map((p) => ({ ...p, price: Number(p.price), amount: Number(p.amount) })));
    setLoading(false);
  }, [officeId, day]);

  useEffect(() => { refresh(); }, [refresh]);
  return { payments, loading, refresh };
};

/** An order's postage payment that still counts, if any */
export const useOrderPostage = (orderId: string | null) => {
  const [payment, setPayment] = useState<CounterPayment | null>(null);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!orderId) { setPayment(null); setLoaded(true); return; }
    const { data } = await supabase.from('counter_payments').select('*')
      .eq('order_id', orderId).eq('kind', 'postage').is('voided_at', null).maybeSingle();
    setPayment(data ? ({ ...data, price: Number(data.price), amount: Number(data.amount) } as CounterPayment) : null);
    setLoaded(true);
  }, [orderId]);

  useEffect(() => { refresh(); }, [refresh]);
  return { payment, loaded, refresh };
};
