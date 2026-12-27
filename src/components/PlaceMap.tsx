/// <reference types="google.maps" />
import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { MapContainer, Marker } from 'react-leaflet';
import { OfflineTileLayer } from '@/components/map/OfflineTileLayer';
import { useMapProvider } from '@/hooks/useMapProvider';
import type { MapPlace } from '@/hooks/useMapWindow';
import { OSM_CONFIG, createMarkerIcon } from '@/lib/osmConfig';
import { cn } from '@/lib/utils';

const pin = L.icon({ iconUrl: createMarkerIcon(OSM_CONFIG.markerColors.selected, 36), iconSize: [36, 36], iconAnchor: [18, 18] });

interface PlaceMapProps {
  place: MapPlace;
  className?: string;
  /** OpenStreetMap at once: Google Maps is known not to work, or there is no connection */
  plain?: boolean;
}

/** One place on Google Maps, or on OpenStreetMap when Google Maps cannot be used */
export const PlaceMap = ({ place, className, plain }: PlaceMapProps) => {
  const { provider } = useMapProvider();
  const box = cn('overflow-hidden', className);

  if (plain || provider === 'osm') {
    return (
      <div className={box} data-testid="place-map-osm">
        <MapContainer key={`${place.lat},${place.lng}`} center={[place.lat, place.lng]} zoom={16} className="z-0" style={{ height: '100%', width: '100%' }}>
          <OfflineTileLayer attribution={OSM_CONFIG.attribution} url={OSM_CONFIG.tileLayer} />
          <Marker position={[place.lat, place.lng]} icon={pin} title={place.title} alt={place.title} />
        </MapContainer>
      </div>
    );
  }
  if (provider === 'google') return <GooglePlaceMap place={place} className={box} />;
  return <div className={cn(box, 'flex items-center justify-center')}><MapPin className="h-8 w-8 animate-pulse text-muted-foreground" /></div>;
};

const GooglePlaceMap = ({ place: { lat, lng, title }, className }: { place: MapPlace; className: string }) => {
  // State, not a ref: a window's contents can appear after this component does
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!container) return;
    const map = new google.maps.Map(container, { center: { lat, lng }, zoom: 16, streetViewControl: false, fullscreenControl: false });
    const marker = new google.maps.Marker({ position: { lat, lng }, map, title });
    return () => marker.setMap(null);
  }, [container, lat, lng, title]);

  return <div ref={setContainer} className={className} data-testid="place-map-google" />;
};
