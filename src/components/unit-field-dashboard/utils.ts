// Helpers that do not depend on component state.
// Part of UnitFieldDashboard (../UnitFieldDashboard.tsx).
import { supabase } from '@/integrations/supabase/client';
import { IncidentAssignment } from './types';
import { formatUnit } from '@/lib/units';
import i18n from '@/i18n/config';

// Helper function to calculate distance between two coordinates
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
};

export const getPriorityColor = (priority: number) => {
  switch (priority) {
    case 1: return 'bg-red-500';
    case 2: return 'bg-orange-500';
    case 3: return 'bg-yellow-500';
    case 4: return 'bg-green-500';
    case 5: return 'bg-blue-500';
    default: return 'bg-gray-500';
  }
};

export const getIncidentStatusColor = (status: string) => {
  switch (status) {
    case 'dispatched': return 'bg-blue-500';
    case 'en_route': return 'bg-orange-500';
    case 'on_scene': return 'bg-red-500';
    case 'resolved': return 'bg-green-500';
    default: return 'bg-gray-500';
  }
};

export const formatLocation = (incident: IncidentAssignment) => {
  if (incident.incident_uac) {
    return [incident.incident_uac, formatUnit(incident.incident_unit, i18n.t)].filter(Boolean).join(' · ');
  }

  const addressParts = [
    incident.street,
    incident.city,
    incident.region,
    incident.country
  ].filter(Boolean);

  if (addressParts.length > 0) {
    return addressParts.join(', ');
  }

  if (incident.location_address) {
    return incident.location_address;
  }

  if (incident.location_latitude && incident.location_longitude) {
    return `${incident.location_latitude.toFixed(4)}, ${incident.location_longitude.toFixed(4)}`;
  }

  return 'Location unavailable';
};

export async function findNearestUAC(latitude: number, longitude: number): Promise<string | null> {
  try {
    const deltaLat = 20 / 111320; // ~degrees for 20m latitude
    const deltaLon = 20 / (111320 * Math.cos(latitude * Math.PI / 180) || 1);

    const { data: nearbyAddresses } = await supabase
      .from('addresses')
      .select('uac, latitude, longitude')
      .gte('latitude', latitude - deltaLat)
      .lte('latitude', latitude + deltaLat)
      .gte('longitude', longitude - deltaLon)
      .lte('longitude', longitude + deltaLon);

    let nearest: string | null = null;
    let minDistance = Infinity;
    if (nearbyAddresses && Array.isArray(nearbyAddresses)) {
      for (const addr of nearbyAddresses) {
        const aLat = Number(addr.latitude);
        const aLon = Number(addr.longitude);
        if (!isNaN(aLat) && !isNaN(aLon)) {
          const d = calculateDistance(latitude, longitude, aLat, aLon);
          if (d <= 20 && d < minDistance) {
            minDistance = d;
            nearest = addr.uac as string;
          }
        }
      }
    }
    return nearest;
  } catch (e) {
    console.error('Error finding nearest UAC:', e);
    return null;
  }
}
