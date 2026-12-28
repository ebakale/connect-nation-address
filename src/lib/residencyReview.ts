// Residency and ownership requests: which are still open, and what a reviewer
// needs to decide one.
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { openPrivateFile } from '@/lib/homeFiles';

type Row = Database['public']['Tables']['residency_ownership_verifications']['Row'];
type Visit = Database['public']['Tables']['home_visits']['Row'];

/** Not decided, and not waiting for the person to send another document */
export const OPEN_RESIDENCY = ['pending', 'document_review', 'field_verification', 'legal_review', 'under_investigation'] as const satisfies readonly Row['status'][];

export interface ResidencyPlace {
  uac: string | null; unit: string | null; building: string | null; street: string | null; neighbourhood: string | null; landmark: string | null;
  city: string; region: string; latitude: number | null; longitude: number | null;
}
export interface ResidencyRequest extends Row {
  name: string | null;
  email: string | null;
  place: ResidencyPlace | null;
  visit: Visit | null;
}

const unique = (list: (string | null)[]) => [...new Set(list.filter((x): x is string => !!x))];

/** The open requests the database shows this reviewer (those of their area), the oldest first */
export const loadResidencyRequests = async (): Promise<ResidencyRequest[]> => {
  const { data, error } = await supabase.from('residency_ownership_verifications').select('*')
    .in('status', [...OPEN_RESIDENCY]).order('created_at', { ascending: true }).limit(500);
  if (error) throw error;
  const rows = data ?? [];
  if (!rows.length) return [];

  const [requests, homes, people, visits] = await Promise.all([
    supabase.from('address_requests').select('id, requested_building_uac, requested_unit, building, street, neighbourhood, landmark, city, region, latitude, longitude').in('id', unique(rows.map((r) => r.address_request_id))),
    supabase.from('citizen_address').select('id, uac, unit_uac').in('id', unique(rows.map((r) => r.citizen_address_id))),
    supabase.from('profiles').select('user_id, full_name, email').in('user_id', unique(rows.map((r) => r.user_id))),
    supabase.from('home_visits').select('*').in('verification_id', rows.map((r) => r.id)),
  ]);
  const uacs = unique((homes.data ?? []).map((h) => h.uac));
  const addresses = uacs.length
    ? await supabase.from('addresses').select('uac, building, street, neighbourhood, landmark, city, region, latitude, longitude').in('uac', uacs)
    : { data: [], error: null };
  for (const part of [requests, homes, people, visits, addresses]) if (part.error) console.error('Part of a residency request not read:', part.error);

  const placeOf = (r: Row): ResidencyPlace | null => {
    const home = homes.data?.find((h) => h.id === r.citizen_address_id);
    const address = home && addresses.data?.find((a) => a.uac === home.uac);
    if (home && address) return { ...address, unit: home.unit_uac };
    const request = requests.data?.find((q) => q.id === r.address_request_id);
    return request ? { ...request, uac: request.requested_building_uac, unit: request.requested_unit } : null;
  };
  return rows.map((r) => {
    const person = people.data?.find((p) => p.user_id === r.user_id);
    return { ...r, name: person?.full_name || null, email: person?.email || null, place: placeOf(r), visit: visits.data?.find((v) => v.verification_id === r.id) ?? null };
  });
};

const BUCKET = 'residency-documents';

/** Opens the document sent with a request. It is stored as a path, or in older requests as a full address */
export const openResidencyDocument = (stored: string) => {
  const path = decodeURIComponent(stored.split(`${BUCKET}/`).pop()!.split('?')[0]).replace(/^\/+/, '');
  return openPrivateFile(BUCKET, path);
};
