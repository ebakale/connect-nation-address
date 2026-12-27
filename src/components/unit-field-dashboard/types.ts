// Types and constants.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import type { Json } from '@/integrations/supabase/types';

export interface IncidentAssignment {
  id: string;
  incident_number: string;
  emergency_type: string;
  priority_level: number;
  status: string;
  reported_at: string;
  location_address?: string | null;
  location_latitude?: number | null;
  location_longitude?: number | null;
  incident_message?: string | null;
  dispatched_at?: string | null;
  responded_at?: string | null;
  resolved_at?: string | null;
  assigned_operator_id?: string | null;
  assigned_units?: string[] | null;
  unit_progress?: Json | null;
  dispatcher_notes?: string | null;
  language_code?: string | null;
  street?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  incident_uac?: string | null;
  incident_unit?: string | null;
}

export interface UnitInfo {
  id: string;
  unit_code: string;
  unit_name: string;
  unit_type: string;
  status: string;
  current_location?: string;
  location_latitude?: number;
  location_longitude?: number;
  radio_frequency?: string;
  vehicle_id?: string;
}

export interface UnitFieldDashboardProps {
  unitIncidents: any[];
  isFieldOperatorMode?: boolean;
}
