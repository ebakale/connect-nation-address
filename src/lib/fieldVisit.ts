// Field visits (see src/components/FieldVisits.tsx and migration 20261228130000).

/** Metres between two points on the Earth (haversine), enough for a field visit */
export const distanceMetres = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/** What a request carries about its field visit */
export interface FieldVisitFields {
  field_visit_status?: 'requested' | 'done' | string | null;
  field_visit_requested_at?: string | null;
  field_visit_question?: string | null;
  field_visit_at?: string | null;
  field_visit_result?: 'matches' | 'differs' | 'not_found' | string | null;
  field_visit_report?: string | null;
  field_visit_latitude?: number | null;
  field_visit_longitude?: number | null;
  field_visit_photo_url?: string | null;
}
