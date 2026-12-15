// Plain helpers shared by the citizen app's tabs.
import type { CitizenAddress } from '@/types/car';
import { formatPlace } from '@/lib/addressPlace';

/** The shape AddressMapViewer and AddressSearch use for one place. */
export interface MapAddress {
  uac: string;
  readable: string;
  coordinates: { lat: number; lng: number };
  type: string;
  verified: boolean;
}

export const toMapAddress = (a: CitizenAddress): MapAddress | null =>
  a.latitude != null && a.longitude != null
    ? {
        uac: a.uac,
        readable: [a.building, formatPlace(a), a.city].filter(Boolean).join(', ') || a.uac,
        coordinates: { lat: a.latitude, lng: a.longitude },
        type: a.address_type ?? 'residential',
        verified: a.status === 'CONFIRMED',
      }
    : null;

/** "SELF_DECLARED" → "Self declared" */
export const statusLabel = (status: string | null | undefined) =>
  status ? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ') : '';
