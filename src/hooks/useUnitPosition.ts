// Shares the unit's position with the dispatch centre once a minute, while the
// page is open and the unit is working. Without permission or signal it simply
// does not send one: the crew is not interrupted.
import { useEffect } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { updateUnit } from '@/lib/unitStatus';

const EVERY_MS = 60_000;

export const useUnitPosition = (unitId: string | null | undefined, working: boolean) => {
  useEffect(() => {
    if (!unitId || !working) return;
    let stopped = false;
    const share = async () => {
      if (!navigator.onLine) return;
      try {
        const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20_000, maximumAge: 30_000 });
        if (stopped) return;
        await updateUnit(unitId, {
          location_latitude: coords.latitude,
          location_longitude: coords.longitude,
          location_updated_at: new Date().toISOString(),
        });
      } catch (error) {
        console.warn('Unit position not shared:', error);
      }
    };
    void share();
    const timer = window.setInterval(() => void share(), EVERY_MS);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [unitId, working]);
};
