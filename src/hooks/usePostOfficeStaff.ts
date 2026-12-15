// Which post office each postal staff member works at (postal_staff_offices).
// Supervisors place staff; everyone with a postal role can see who works where.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { PostOffice } from '@/types/postal';

export const POSTAL_STAFF_ROLES = ['postal_clerk', 'postal_agent', 'postal_dispatcher', 'postal_supervisor'] as const;
export type PostalStaffRole = typeof POSTAL_STAFF_ROLES[number];

export interface PostalStaffMember {
  user_id: string;
  full_name: string | null;
  roles: PostalStaffRole[];
  post_office_id: string | null;
}

/** The office the signed-in person works at, or null */
export const useMyPostOffice = () => {
  const { user } = useAuth();
  const [officeId, setOfficeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!user) { setOfficeId(null); setLoading(false); return; }
    setLoading(true);
    supabase.from('postal_staff_offices').select('post_office_id').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        setOfficeId(data?.post_office_id ?? null);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  return { officeId, loading };
};

/** Everyone with a postal role, with the office they work at */
export const usePostalStaff = () => {
  const [staff, setStaff] = useState<PostalStaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [{ data: roles }, { data: places }] = await Promise.all([
      supabase.from('user_roles').select('user_id, role').in('role', [...POSTAL_STAFF_ROLES]),
      supabase.from('postal_staff_offices').select('user_id, post_office_id'),
    ]);
    const byUser = new Map<string, PostalStaffRole[]>();
    for (const r of roles ?? []) {
      byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.role as PostalStaffRole]);
    }
    const ids = [...byUser.keys()];
    const { data: profiles } = ids.length
      ? await supabase.from('profiles').select('user_id, full_name').in('user_id', ids)
      : { data: [] as { user_id: string; full_name: string | null }[] };
    const names = new Map((profiles ?? []).map((p) => [p.user_id, p.full_name]));
    const officeOf = new Map((places ?? []).map((p) => [p.user_id, p.post_office_id]));
    setStaff(ids
      .map((id) => ({ user_id: id, full_name: names.get(id) ?? null, roles: byUser.get(id)!, post_office_id: officeOf.get(id) ?? null }))
      .sort((a, b) => (a.full_name ?? '').localeCompare(b.full_name ?? '')));
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  /** Place someone at an office, or at none */
  const placeAt = async (userId: string, officeId: string | null) => {
    const { error } = officeId
      ? await supabase.from('postal_staff_offices').upsert({ user_id: userId, post_office_id: officeId }, { onConflict: 'user_id' })
      : await supabase.from('postal_staff_offices').delete().eq('user_id', userId);
    if (error) throw error;
    await refresh();
  };

  return { staff, loading, refresh, placeAt };
};

const officeCache = new Map<string, Promise<Pick<PostOffice, 'id' | 'code' | 'name'> | null>>();

/** One office's code and name (cached), for labels */
export const fetchPostOfficeCode = (officeId: string) => {
  let pending = officeCache.get(officeId);
  if (!pending) {
    pending = Promise.resolve(supabase.from('post_offices').select('id, code, name').eq('id', officeId).maybeSingle())
      .then(({ data }) => data ?? null)
      .catch(() => null);
    officeCache.set(officeId, pending);
  }
  return pending;
};

/** The office a delivery to this address would go to, as the database works it out */
export const officeForAddress = async (uac: string): Promise<string | null> => {
  const { data, error } = await supabase.rpc('post_office_for_address', { p_uac: uac });
  return error ? null : (data as string | null) ?? null;
};

/** The office where someone at the order's address asked to collect their mail */
export const orderHoldOffice = async (orderId: string): Promise<string | null> => {
  const { data, error } = await supabase.rpc('order_hold_office', { p_order_id: orderId });
  return error ? null : (data as string | null) ?? null;
};
