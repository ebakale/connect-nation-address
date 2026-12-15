// Reports that may be the same emergency: same type, still open, within
// 500 m and 30 minutes of each other. The database applies the same rule in
// possible_duplicate_incidents(); this one flags them in a loaded list.

export const DUPLICATE_DISTANCE_M = 500;
export const DUPLICATE_WINDOW_MIN = 30;

export interface DuplicateCandidate {
  id: string;
  emergency_type: string;
  status: string;
  reported_at: string;
  location_latitude?: number | null;
  location_longitude?: number | null;
  merged_into_id?: string | null;
}

const OPEN = (s: string) => s !== 'resolved' && s !== 'closed';

/** Distance in metres between two points (haversine) */
export const distanceM = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
};

export const mayBeSameIncident = (a: DuplicateCandidate, b: DuplicateCandidate) => {
  if (a.id === b.id || a.merged_into_id || b.merged_into_id) return false;
  if (!OPEN(a.status) || !OPEN(b.status) || a.emergency_type !== b.emergency_type) return false;
  if (a.location_latitude == null || a.location_longitude == null || b.location_latitude == null || b.location_longitude == null) return false;
  const minutes = Math.abs(new Date(a.reported_at).getTime() - new Date(b.reported_at).getTime()) / 60000;
  if (minutes > DUPLICATE_WINDOW_MIN) return false;
  return distanceM(a.location_latitude, a.location_longitude, b.location_latitude, b.location_longitude) <= DUPLICATE_DISTANCE_M;
};

/** The ids of incidents in the list that may be the same as another one in it */
export const possibleDuplicateIds = (incidents: readonly DuplicateCandidate[]): Set<string> => {
  const ids = new Set<string>();
  for (let i = 0; i < incidents.length; i++) {
    for (let j = i + 1; j < incidents.length; j++) {
      if (mayBeSameIncident(incidents[i], incidents[j])) {
        ids.add(incidents[i].id);
        ids.add(incidents[j].id);
      }
    }
  }
  return ids;
};
