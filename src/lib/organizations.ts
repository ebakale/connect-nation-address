// Businesses and institutions that register an address
export const BUSINESS_CATEGORIES = [
  'RETAIL', 'OFFICE', 'RESTAURANT', 'HOTEL', 'HOSPITAL', 'SCHOOL', 'UNIVERSITY', 'GOVERNMENT_OFFICE', 'POLICE_STATION',
  'FIRE_STATION', 'EMBASSY', 'BANK', 'FACTORY', 'WAREHOUSE', 'FARM', 'CHURCH', 'MOSQUE', 'MARKET', 'SHOPPING_CENTER',
  'GAS_STATION', 'AIRPORT', 'PORT', 'OTHER',
] as const;

export const ORGANIZATION_PLACES = [
  'COMMERCIAL', 'GOVERNMENT', 'INDUSTRIAL', 'INSTITUTIONAL', 'PUBLIC_FACILITY', 'AGRICULTURAL', 'MIXED_USE',
] as const;

// People trust these by name, so whoever registers one must show that they may
// act for it. The same list is in the register-business-address function.
const INSTITUTIONS = ['HOSPITAL', 'SCHOOL', 'UNIVERSITY', 'GOVERNMENT_OFFICE', 'POLICE_STATION', 'FIRE_STATION', 'EMBASSY', 'AIRPORT', 'PORT'];
export const isInstitution = (category: string | null | undefined) => INSTITUTIONS.includes((category ?? '').toUpperCase());
