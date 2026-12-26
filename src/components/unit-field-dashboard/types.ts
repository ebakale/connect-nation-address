// Types and constants.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import React from 'react';
import { MapPin, Navigation, CheckCircle, Users, Flag } from 'lucide-react';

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

export interface FieldAction {
  action: string;
  label: string;
  icon: React.ComponentType<any>;
  color: string;
  newStatus?: string;
  requiresNotes?: boolean;
}

export const fieldActions: FieldAction[] = [
  {
    action: 'accept_assignment',
    label: 'Accept Assignment',
    icon: CheckCircle,
    color: 'bg-green-500',
    newStatus: 'dispatched'
  },
  {
    action: 'en_route',
    label: 'En Route',
    icon: Navigation,
    color: 'bg-blue-500',
    newStatus: 'responding'
  },
  {
    action: 'on_scene',
    label: 'On Scene',
    icon: MapPin,
    color: 'bg-orange-500',
    newStatus: 'on_scene'
  },
  {
    action: 'request_backup',
    label: 'Request Backup',
    icon: Users,
    color: 'bg-red-500',
    requiresNotes: true
  },
  {
    action: 'complete_incident',
    label: 'Complete Incident',
    icon: Flag,
    color: 'bg-gray-500',
    newStatus: 'resolved',
    requiresNotes: true
  }
];

export interface UnitFieldDashboardProps {
  unitIncidents: any[];
  isFieldOperatorMode?: boolean;
}
