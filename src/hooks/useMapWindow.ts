import { createContext, useContext } from 'react';

export interface MapPoint { lat: number; lng: number }

/** A place to show on the map, or to go to */
export interface MapPlace extends MapPoint {
  /** A name, an address code or an incident number */
  title: string;
  subtitle?: string;
}

export interface MapWindow {
  /** Shows a place on a map, over the page */
  showPlace: (place: MapPlace) => void;
  /** Shows the way to a place: from "origin", or from where the person is */
  showRoute: (place: MapPlace, origin?: MapPoint) => void;
}

export const MapWindowContext = createContext<MapWindow | null>(null);

/** Opens maps and directions inside ConEG. Every "view on map" and "get directions" button uses it */
export const useMapWindow = (): MapWindow => {
  const mapWindow = useContext(MapWindowContext);
  if (!mapWindow) throw new Error('useMapWindow needs MapWindowProvider around it');
  return mapWindow;
};
