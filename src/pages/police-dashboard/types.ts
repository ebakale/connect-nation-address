// Types and constants.
// Part of PoliceDashboard (../PoliceDashboard.tsx).


export interface EmergencyIncident {
  id: string;
  incident_number: string;
  emergency_type: string;
  priority_level: number;
  status: string;
  reported_at: string;
  dispatched_at?: string | null;
  responded_at?: string | null;
  resolved_at?: string | null;
  assigned_operator_id?: string | null;
  assigned_units?: string[] | null;
  dispatcher_notes?: string | null;
  language_code?: string | null;
  reporter_id?: string | null;
  reporter_name?: string;
  reporter_email?: string;
  city?: string | null;
  region?: string | null;
  country?: string | null;
}

export interface DashboardStats {
  activeIncidents: number;
  /** null: not counted yet */
  availableUnits: number | null;
  /** Average minutes from report to response; null when no incident has both times */
  avgResponseTime: number | null;
  /** null: not counted yet */
  operatorsOnline: number | null;
  totalIncidents: number;
  resolvedIncidents: number;
}
