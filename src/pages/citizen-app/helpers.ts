// Plain helpers shared by the citizen app's tabs.
import i18n from '@/i18n/config';
import type { CitizenAddress } from '@/types/car';
import { formatPlace, type AddressParts } from '@/lib/addressPlace';

/** The shape AddressMapViewer and AddressSearch use for one place. */
export interface MapAddress {
  uac: string;
  readable: string;
  coordinates: { lat: number; lng: number };
  type: string;
  verified: boolean;
  /** The address's parts, so the map viewer need not guess them from the text */
  parts?: AddressParts;
}

export const toMapAddress = (a: CitizenAddress): MapAddress | null =>
  a.latitude != null && a.longitude != null
    ? {
        uac: a.uac,
        readable: [a.building, formatPlace(a), a.city].filter(Boolean).join(', ') || a.uac,
        coordinates: { lat: a.latitude, lng: a.longitude },
        type: a.address_type ?? 'residential',
        verified: a.status === 'CONFIRMED',
        parts: { place: formatPlace(a), building: a.building, city: a.city, region: a.region, country: a.country },
      }
    : null;

/** "SELF_DECLARED" → "Self declared" */
const plain = (value: string) => value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');

/** A citizen address's status (CONFIRMED, SELF_DECLARED…) in the reader's language. */
export const statusLabel = (status: string | null | undefined) =>
  status ? i18n.t(`address:citizenStatus.${status.toLowerCase()}`, { defaultValue: plain(status) }) : '';

/** A citizen address's kind (PRIMARY, SECONDARY) in the reader's language. */
export const kindLabel = (kind: string | null | undefined) =>
  kind ? i18n.t(`address:kind.${kind.toLowerCase()}`, { defaultValue: plain(kind) }) : '';
