import { Capacitor } from '@capacitor/core';

export interface NavigationOptions {
  latitude: number;
  longitude: number;
  /** Where to start; without it, the navigation app uses the phone's position */
  origin?: { lat: number; lng: number } | null;
}

/**
 * Hands the way over to the phone's navigation app, for spoken guidance. Maps and
 * routes open inside ConEG (useMapWindow): only the route screen offers this.
 */
export const openNavigationApp = ({ latitude, longitude, origin }: NavigationOptions) => {
  const to = `${latitude},${longitude}`;
  const from = origin ? `${origin.lat},${origin.lng}` : null;
  const platform = Capacitor.getPlatform();

  if (platform === 'android') {
    window.open(`google.navigation:q=${to}&mode=d`, '_system');
  } else if (platform === 'ios' || /iPad|iPhone|iPod/.test(navigator.userAgent)) {
    window.open(`https://maps.apple.com/?daddr=${to}${from ? `&saddr=${from}` : ''}&dirflg=d`, '_blank');
  } else {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${to}${from ? `&origin=${from}` : ''}&travelmode=driving`, '_blank');
  }
};

/**
 * Calculate approximate distance between two points using Haversine formula
 * Returns distance in kilometers
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const toRad = (deg: number): number => deg * (Math.PI / 180);

/**
 * Estimate travel time based on distance
 * Assumes average urban speed of 30 km/h
 */
export const estimateTravelTime = (distanceKm: number): string => {
  const avgSpeedKmh = 30;
  const timeHours = distanceKm / avgSpeedKmh;
  const timeMinutes = Math.round(timeHours * 60);
  
  if (timeMinutes < 1) return '< 1 min';
  if (timeMinutes < 60) return `${timeMinutes} min`;
  
  const hours = Math.floor(timeMinutes / 60);
  const mins = timeMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

/**
 * Format distance for display
 */
export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};
