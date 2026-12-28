// Types and constants.
// Part of IncidentDetailDialog (../IncidentDetailDialog.tsx).
import type { Json } from '@/integrations/supabase/types';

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
  /** When each unit took each step (src/lib/unitStatus.ts) */
  unit_progress?: Json | null;
  dispatcher_notes?: string | null;
  /** Services that see and attend it, dangers to the crews (src/lib/emergencyServices.ts) */
  services?: string[] | null;
  hazards?: string[] | null;
  language_code?: string | null;
  reporter_id?: string | null;
  /** Set when this report was merged into another incident */
  merged_into_id?: string | null;
  merged_at?: string | null;
  // Unencrypted fields for immediate police access
  location_latitude?: number | null;
  location_longitude?: number | null;
  location_address?: string | null;
  incident_uac?: string | null;
  /** Floor and door inside the building, e.g. "3-B" */
  incident_unit?: string | null;
  incident_message?: string | null;
  reporter_contact_info?: string;
  // Reporter profile information
  reporter_name?: string;
  reporter_email?: string;
  // Address fields from emergency_incidents table
  street?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  building?: string;
  // Backup asked for at this incident
  backup_requested?: boolean | null;
  backup_request_status?: string | null;
  backup_service?: string | null;
  backup_requested_at?: string | null;
  backup_requesting_unit?: string | null;
  backup_denied_reason?: string | null;
}

export interface DecryptedIncident {
  id: string;
  incident_number: string;
  emergency_type: string;
  priority_level: number;
  status: string;
  reported_at: string;
  dispatched_at?: string;
  responded_at?: string;
  resolved_at?: string;
  assigned_operator_id?: string;
  assigned_units?: string[];
  dispatcher_notes?: string;
  language_code?: string;
  latitude?: number;
  longitude?: number;
  message?: string;
  contact_info?: string;
  address?: string;
  location_accuracy?: number;
}

export interface IncidentDetailDialogProps {
  incident: EmergencyIncident;
  onUpdate?: () => void;
  isResolvedView?: boolean;
  hideResolvedOption?: boolean;
  /** One column, for narrow places such as the detail panel */
  stacked?: boolean;
  /** Opened to do something (?do=dispatch from My work): that action comes first */
  focusAction?: 'dispatch';
}
