// Post offices, PO boxes and their authorised collectors.
// Row rules decide who sees what: postal counter staff see every box, a holder
// or collector only their own box (see the PO box migration).
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { PoBox, PoBoxCollector, PoBoxStatus, PostOffice } from '@/types/postal';

const BOX_SELECT = '*, post_office:post_offices(id, code, name, city)';

/** Post offices, active ones first */
export const usePostOffices = (includeInactive = false) => {
  const [offices, setOffices] = useState<PostOffice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('post_offices').select('*').order('active', { ascending: false }).order('name');
    if (!includeInactive) query = query.eq('active', true);
    const { data, error: err } = await query;
    setOffices((data ?? []) as PostOffice[]);
    setError(err ? err.message : null);
    setLoading(false);
  }, [includeInactive]);

  useEffect(() => { refresh(); }, [refresh]);

  const saveOffice = async (office: Partial<PostOffice> & Pick<PostOffice, 'code' | 'name' | 'city' | 'region'>) => {
    const row = {
      code: office.code.trim().toUpperCase(),
      name: office.name.trim(),
      city: office.city.trim(),
      region: office.region.trim(),
      phone: office.phone?.trim() || null,
      address_uac: office.address_uac?.trim() || null,
      street_address: office.street_address?.trim() || null,
      opening_hours: office.opening_hours?.trim() || null,
      active: office.active ?? true,
    };
    const { error: err } = office.id
      ? await supabase.from('post_offices').update(row).eq('id', office.id)
      : await supabase.from('post_offices').insert(row);
    if (err) throw err;
    await refresh();
  };

  return { offices, loading, error, refresh, saveOffice };
};

export interface BoxHolderInput {
  holder_name: string;
  holder_organization?: string;
  holder_phone?: string;
  holder_email?: string;
  paid_until?: string;
  notes?: string;
}

/** The boxes at one post office, with the actions counter staff take on them */
export const usePoBoxes = (postOfficeId: string | null) => {
  const [boxes, setBoxes] = useState<PoBox[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!postOfficeId) { setBoxes([]); return; }
    setLoading(true);
    const { data } = await supabase.from('po_boxes').select(BOX_SELECT).eq('post_office_id', postOfficeId);
    // Numbers sort as numbers: 9 before 10
    const sorted = ((data ?? []) as PoBox[]).sort((a, b) =>
      a.box_number.localeCompare(b.box_number, undefined, { numeric: true }));
    setBoxes(sorted);
    setLoading(false);
  }, [postOfficeId]);

  useEffect(() => { refresh(); }, [refresh]);

  /** Adds free boxes numbered from..to; numbers that already exist are skipped */
  const addBoxes = async (from: number, to: number) => {
    if (!postOfficeId) return 0;
    const existing = new Set(boxes.map((b) => b.box_number));
    const rows: { post_office_id: string; box_number: string }[] = [];
    for (let n = from; n <= to; n++) {
      if (!existing.has(String(n))) rows.push({ post_office_id: postOfficeId, box_number: String(n) });
    }
    if (rows.length > 0) {
      const { error } = await supabase.from('po_boxes').insert(rows);
      if (error) throw error;
    }
    await refresh();
    return rows.length;
  };

  /** Gives a box to a holder, or changes the holder's details; a suspended box stays suspended */
  const assignHolder = async (boxId: string, input: BoxHolderInput) => {
    const current = boxes.find((b) => b.id === boxId);
    const { error } = await supabase.from('po_boxes').update({
      status: current?.status === 'suspended' ? 'suspended' : 'active',
      holder_name: input.holder_name,
      holder_organization: input.holder_organization || null,
      holder_phone: input.holder_phone || null,
      holder_email: input.holder_email || null,
      paid_until: input.paid_until || null,
      notes: input.notes || null,
    }).eq('id', boxId);
    if (error) throw error;
    await refresh();
  };

  const setStatus = async (boxId: string, status: Exclude<PoBoxStatus, 'available'>) => {
    const { error } = await supabase.from('po_boxes').update({ status }).eq('id', boxId);
    if (error) throw error;
    await refresh();
  };

  const renew = async (boxId: string, paidUntil: string) => {
    const { error } = await supabase.from('po_boxes').update({ paid_until: paidUntil }).eq('id', boxId);
    if (error) throw error;
    await refresh();
  };

  /** Frees a box for a new holder; the holder's details and collectors go */
  const release = async (boxId: string) => {
    const { error } = await supabase.from('po_boxes').update({
      status: 'available', holder_name: null, holder_organization: null, holder_phone: null,
      holder_email: null, paid_until: null, notes: null,
    }).eq('id', boxId);
    if (error) throw error;
    await refresh();
  };

  return { boxes, loading, refresh, addBoxes, assignHolder, setStatus, renew, release };
};

/** The collectors a box's holder has authorised */
export const usePoBoxCollectors = (boxId: string | null) => {
  const [collectors, setCollectors] = useState<PoBoxCollector[]>([]);

  const refresh = useCallback(async () => {
    if (!boxId) { setCollectors([]); return; }
    const { data } = await supabase.from('po_box_collectors').select('*').eq('po_box_id', boxId).order('created_at');
    setCollectors((data ?? []) as PoBoxCollector[]);
  }, [boxId]);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async (input: { full_name: string; phone?: string; email?: string }) => {
    if (!boxId) return;
    const { error } = await supabase.from('po_box_collectors').insert({
      po_box_id: boxId, full_name: input.full_name, phone: input.phone || null, email: input.email || null,
    });
    if (error) throw error;
    await refresh();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('po_box_collectors').delete().eq('id', id);
    if (error) throw error;
    await refresh();
  };

  return { collectors, refresh, add, remove };
};

/** The boxes the signed-in person holds or may collect from */
export const useMyPoBoxes = (userId: string | null | undefined) => {
  const [boxes, setBoxes] = useState<PoBox[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) { setBoxes([]); setLoading(false); return; }
    setLoading(true);
    // Row rules return only the caller's boxes; other postal staff would see all, so filter
    const { data: held } = await supabase.from('po_boxes').select(BOX_SELECT).eq('holder_user_id', userId);
    const { data: links } = await supabase.from('po_box_collectors').select('po_box_id').eq('user_id', userId);
    const linkedIds = (links ?? []).map((l) => l.po_box_id).filter((id) => !(held ?? []).some((b) => b.id === id));
    const { data: collecting } = linkedIds.length > 0
      ? await supabase.from('po_boxes').select(BOX_SELECT).in('id', linkedIds)
      : { data: [] };
    setBoxes([...(held ?? []), ...(collecting ?? [])].filter((b) => b.status === 'active' || b.status === 'suspended') as PoBox[]);
    setLoading(false);
  }, [userId]);

  useEffect(() => { refresh(); }, [refresh]);

  return { boxes, loading, refresh };
};

// One box with its office, looked up once per box and shared by every label
const boxCache = new Map<string, Promise<PoBox | null>>();

export const fetchPoBox = (boxId: string): Promise<PoBox | null> => {
  let pending = boxCache.get(boxId);
  if (!pending) {
    pending = Promise.resolve(supabase.from('po_boxes').select(BOX_SELECT).eq('id', boxId).maybeSingle())
      .then(({ data }) => (data as PoBox | null) ?? null)
      .catch(() => null);
    boxCache.set(boxId, pending);
  }
  return pending;
};

export const usePoBox = (boxId: string | null | undefined) => {
  const [box, setBox] = useState<PoBox | null>(null);
  useEffect(() => {
    let live = true;
    if (!boxId) { setBox(null); return; }
    fetchPoBox(boxId).then((b) => { if (live) setBox(b); });
    return () => { live = false; };
  }, [boxId]);
  return box;
};

export interface BoxMailOrder {
  id: string;
  order_number: string;
  status: string;
  recipient_name: string;
  package_type: string;
  sender_name: string;
  cod_required: boolean | null;
  cod_amount: number | null;
  created_at: string;
  recipient_po_box_id: string | null;
  po_box: Pick<PoBox, 'id' | 'box_number' | 'status' | 'paid_until' | 'holder_name' | 'post_office_id'> | null;
}

/** Puts a box order into its box, or keeps it at the counter; returns the status the server chose */
export const receiveBoxOrder = async (orderId: string, keepAtCounter: boolean) => {
  const { data, error } = await supabase.rpc('po_box_receive_order', { p_order_id: orderId, p_keep_at_counter: keepAtCounter });
  if (error) throw error;
  return data as string;
};

/** Hands box mail waiting at the counter to the person collecting it */
export const handOverBoxOrder = async (orderId: string, collectedBy: string, idLastDigits?: string) => {
  const { error } = await supabase.rpc('po_box_hand_over', {
    p_order_id: orderId, p_collected_by: collectedBy, p_id_last_digits: idLastDigits || undefined,
  });
  if (error) throw error;
};

/** Mail for the boxes at one office that the counter still has to deal with */
export const useBoxMail = (postOfficeId: string | null) => {
  const [orders, setOrders] = useState<BoxMailOrder[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!postOfficeId) { setOrders([]); return; }
    setLoading(true);
    const { data } = await supabase
      .from('delivery_orders')
      .select('id, order_number, status, recipient_name, package_type, sender_name, cod_required, cod_amount, created_at, recipient_po_box_id, po_box:po_boxes!inner(id, box_number, status, paid_until, holder_name, post_office_id)')
      .eq('po_box.post_office_id', postOfficeId)
      .in('status', ['pending_intake', 'ready_for_assignment', 'awaiting_collection'])
      .order('created_at');
    setOrders((data ?? []) as unknown as BoxMailOrder[]);
    setLoading(false);
  }, [postOfficeId]);

  useEffect(() => { refresh(); }, [refresh]);

  /** Into the box, or kept at the counter; returns the status the server chose */
  const receive = async (orderId: string, keepAtCounter: boolean) => {
    const status = await receiveBoxOrder(orderId, keepAtCounter);
    await refresh();
    return status;
  };

  const handOver = async (orderId: string, collectedBy: string, idLastDigits?: string) => {
    await handOverBoxOrder(orderId, collectedBy, idLastDigits);
    await refresh();
  };

  return { orders, loading, refresh, receive, handOver };
};
