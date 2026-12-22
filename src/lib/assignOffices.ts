// Give a delivering post office to orders that have none, many at a time.
// An order that got an office in the meantime keeps it.
import { supabase } from '@/integrations/supabase/client';

/** Let the database pick each order's office from the recipient's address */
export const AUTOMATIC_OFFICE = 'automatic';

export interface OfficelessOrder {
  id: string;
  recipient_address_uac?: string | null;
}

// Ids travel in the page address of the request, so not too many at once
const IDS_PER_REQUEST = 100;
const LOOKUPS_AT_ONCE = 10;

const chunk = <T,>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/**
 * Returns how many orders got an office and how many no office serves.
 * Throws when the database refuses; orders already done by then stay done.
 */
export const assignOffices = async (orders: OfficelessOrder[], office: string) => {
  const idsByOffice = new Map<string, string[]>();
  let unmatched = 0;

  if (office === AUTOMATIC_OFFICE) {
    const officeOf = new Map<string, string | null>();
    const uacs = [...new Set(orders.map((o) => o.recipient_address_uac).filter((uac): uac is string => !!uac))];
    for (const group of chunk(uacs, LOOKUPS_AT_ONCE)) {
      await Promise.all(group.map(async (uac) => {
        const { data, error } = await supabase.rpc('post_office_for_address', { p_uac: uac });
        if (error) throw error;
        officeOf.set(uac, (data as string | null) || null);
      }));
    }
    for (const o of orders) {
      const found = o.recipient_address_uac ? officeOf.get(o.recipient_address_uac) : null;
      if (found) idsByOffice.set(found, [...(idsByOffice.get(found) ?? []), o.id]);
      else unmatched += 1;
    }
  } else {
    idsByOffice.set(office, orders.map((o) => o.id));
  }

  let assigned = 0;
  for (const [officeId, ids] of idsByOffice) {
    for (const group of chunk(ids, IDS_PER_REQUEST)) {
      const { data, error } = await supabase
        .from('delivery_orders')
        .update({ delivery_office_id: officeId })
        .in('id', group)
        .is('delivery_office_id', null)
        .select('id');
      if (error) throw error;
      assigned += data?.length ?? 0;
    }
  }
  return { assigned, unmatched };
};
