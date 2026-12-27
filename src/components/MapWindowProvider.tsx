import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { MapErrorBoundary } from '@/components/ErrorBoundary';
import { MapWindowContext, type MapPlace, type MapPoint, type MapWindow as Controls } from '@/hooks/useMapWindow';
import { lazyWithRetry } from '@/lib/lazyWithRetry';

const loadMapWindow = () => import('@/components/MapWindow');
const MapWindow = lazyWithRetry(loadMapWindow);

export interface ShownMap { place: MapPlace; route: boolean; origin?: MapPoint }

/** Holds the one map window of the app, which any button can open (useMapWindow) */
export const MapWindowProvider = ({ children }: { children: ReactNode }) => {
  const [shown, setShown] = useState<ShownMap | null>(null);
  const { pathname } = useLocation();

  // Going to another page, also with the phone's back button, closes the map
  useEffect(() => setShown(null), [pathname]);

  const controls = useMemo<Controls>(() => ({
    showPlace: (place) => setShown({ place, route: false }),
    showRoute: (place, origin) => setShown({ place, route: true, origin }),
  }), []);

  return (
    <MapWindowContext.Provider value={controls}>
      {children}
      {shown && (
        <MapErrorBoundary>
          <Suspense fallback={null}><MapWindow shown={shown} onShow={setShown} /></Suspense>
        </MapErrorBoundary>
      )}
    </MapWindowContext.Provider>
  );
};
