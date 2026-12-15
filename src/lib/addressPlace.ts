// Where an address is within its town. Most streets outside central Malabo and
// Bata have no name, so an address gives a street or, when it has none, a
// landmark ("Behind the Ela Nguema market, blue gate"); a neighbourhood
// (barrio) is optional. The database requires a street or a landmark.

export interface AddressPlace {
  street?: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
}

const clean = (value: string | null | undefined) => {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
};

/** The three fields as they are saved: trimmed, and null when empty */
export const placeForSaving = (place: AddressPlace) => ({
  street: clean(place.street),
  neighbourhood: clean(place.neighbourhood),
  landmark: clean(place.landmark),
});

/** Whether the address says where it is: a street or a landmark */
export const hasStreetOrLandmark = (place: AddressPlace) => !!(clean(place.street) || clean(place.landmark));

/**
 * The address's place on one line: "Calle de Argelia, Ela Nguema", or the
 * landmark when the street has no name: "Behind the market (Ela Nguema)".
 */
export const formatPlace = (place: AddressPlace | null | undefined): string => {
  if (!place) return '';
  const street = clean(place.street);
  const neighbourhood = clean(place.neighbourhood);
  const landmark = clean(place.landmark);
  if (street) return [street, neighbourhood].filter(Boolean).join(', ');
  if (landmark) return neighbourhood ? `${landmark} (${neighbourhood})` : landmark;
  return neighbourhood ?? '';
};

/** A full one-line address: place, building, town and region, skipping what is missing */
export const formatAddressLine = (address: AddressPlace & { building?: string | null; city?: string | null; region?: string | null }): string =>
  [clean(address.building), formatPlace(address), clean(address.city), clean(address.region)].filter(Boolean).join(', ');

/**
 * An address's parts, carried alongside its one-line text so that screens
 * never have to take the text apart again (it can contain commas of its own).
 */
export interface AddressParts {
  /** The place line, as formatPlace gives it */
  place: string;
  building?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
}
