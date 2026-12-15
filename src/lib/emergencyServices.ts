// The services that answer emergencies: police, fire brigade and ambulances.
// All three are dispatched from the same dispatch centre; each unit belongs to
// one service (emergency_units.service).

export const EMERGENCY_SERVICES = ['police', 'fire', 'ambulance'] as const;
export type EmergencyService = (typeof EMERGENCY_SERVICES)[number];

/** The kinds of unit each service has (emergency_units.unit_type) */
export const UNIT_TYPES: Record<EmergencyService, readonly string[]> = {
  police: ['patrol', 'rapid_response', 'traffic', 'investigation', 'k9', 'swat', 'emergency', 'special', 'dispatch'],
  fire: ['fire_engine', 'fire_rescue', 'water_tanker', 'fire_command'],
  ambulance: ['ambulance', 'advanced_ambulance', 'rapid_medical'],
};

/** A unit's service; units from before services existed are police units */
export const serviceOf = (unit: { service?: string | null }): EmergencyService =>
  (EMERGENCY_SERVICES as readonly string[]).includes(unit.service ?? '') ? (unit.service as EmergencyService) : 'police';

/** Translation key for a unit type: rapid_response → rapidResponse */
export const unitTypeKey = (unitType: string) => unitType.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

// Which services an emergency calls for, most needed first
const SERVICES_FOR: Record<string, EmergencyService[]> = {
  fire: ['fire', 'ambulance'],
  medical: ['ambulance'],
  accident: ['ambulance', 'police'],
  rescue: ['fire', 'ambulance'],
  natural_disaster: ['fire', 'ambulance', 'police'],
};

export const servicesFor = (emergencyType: string | null | undefined): EmergencyService[] =>
  SERVICES_FOR[emergencyType ?? ''] ?? ['police'];

/**
 * Units in the order a dispatcher wants them for an emergency: the services
 * it calls for first (in that order), then the others; available units first
 * within each service.
 */
export const sortUnitsFor = <T extends { service?: string | null; status?: string | null }>(
  units: readonly T[],
  emergencyType: string | null | undefined,
): T[] => {
  const wanted = servicesFor(emergencyType);
  const rank = (u: T) => {
    const i = wanted.indexOf(serviceOf(u));
    return (i === -1 ? wanted.length : i) * 2 + (u.status === 'available' ? 0 : 1);
  };
  return units.map((u, i) => ({ u, i })).sort((a, b) => rank(a.u) - rank(b.u) || a.i - b.i).map(({ u }) => u);
};
