// Whether a position is in Equatorial Guinea: the mainland, Bioko, Annobón and
// the smaller islands, with a margin of about 50 km for the coast and borders.
const AREAS = [
  { south: 0.8, north: 4.3, west: 5.2, east: 11.9 }, // mainland, Bioko, Corisco and Elobey
  { south: -1.9, north: -0.9, west: 5.2, east: 6.1 }, // Annobón
];

export const isInEquatorialGuinea = ({ lat, lng }: { lat: number; lng: number }) =>
  AREAS.some((a) => lat >= a.south && lat <= a.north && lng >= a.west && lng <= a.east);
