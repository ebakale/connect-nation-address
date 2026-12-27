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

/**
 * Emergency staff roles as people know them. The database keeps one role per
 * kind of work (police_operator, police_dispatcher, police_supervisor) plus the
 * person's service (user_roles.service; none means police). Dispatchers serve
 * the three services, and the centre manager runs the dispatch centre.
 */
export const EMERGENCY_STAFF_ROLES = {
  police_operator: { role: 'police_operator', service: 'police' },
  fire_operator: { role: 'police_operator', service: 'fire' },
  ambulance_operator: { role: 'police_operator', service: 'ambulance' },
  police_supervisor: { role: 'police_supervisor', service: 'police' },
  fire_supervisor: { role: 'police_supervisor', service: 'fire' },
  ambulance_supervisor: { role: 'police_supervisor', service: 'ambulance' },
  police_dispatcher: { role: 'police_dispatcher', service: null },
  centre_manager: { role: 'police_supervisor', service: 'centre' },
} as const;
export type EmergencyStaffRole = keyof typeof EMERGENCY_STAFF_ROLES;

export const EMERGENCY_STAFF_ROLE_KEYS = Object.keys(EMERGENCY_STAFF_ROLES) as EmergencyStaffRole[];

/** What the database stores for a role as shown on screen; other roles are stored as they are */
export const storedRole = (shown: string): { role: string; service: string | null } =>
  EMERGENCY_STAFF_ROLES[shown as EmergencyStaffRole] ?? { role: shown, service: null };

/** The role as shown on screen, from what the database stores */
export const shownRole = (role: string, service?: string | null): string =>
  EMERGENCY_STAFF_ROLE_KEYS.find((key) => {
    const r = EMERGENCY_STAFF_ROLES[key];
    return r.role === role && (r.service === null || r.service === (service ?? 'police'));
  }) ?? role;

/** Dangers to the crews, which everyone attending sees (emergency_incidents.hazards) */
export const HAZARDS = ['weapon', 'fire', 'gas', 'contagion', 'trapped'] as const;
export type Hazard = (typeof HAZARDS)[number];

const FIRE_LEADS = ['fire', 'rescue', 'natural_disaster'];
const FIRE_HAZARDS = ['fire', 'gas', 'trapped'];

/**
 * Which of the services attending has command at the scene: the fire brigade for
 * fires, rescues, or when something burns, leaks or people are trapped; the
 * police otherwise. Medical decisions are always the medical crew's.
 */
export const commandService = (
  emergencyType: string | null | undefined,
  hazards: readonly string[] | null | undefined,
  attending: readonly string[],
): EmergencyService | null => {
  const here = EMERGENCY_SERVICES.filter((s) => attending.includes(s));
  if (here.length === 0) return null;
  const lead = FIRE_LEADS.includes(emergencyType ?? '') || (hazards ?? []).some((h) => FIRE_HAZARDS.includes(h)) ? 'fire' : 'police';
  return here.includes(lead) ? lead : here.find((s) => s !== 'ambulance') ?? here[0];
};
