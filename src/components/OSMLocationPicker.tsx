import React, { useState, useCallback, useEffect } from 'react';
import { MapContainer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { OfflineTileLayer } from '@/components/map/OfflineTileLayer';
import { OSM_CONFIG, createMarkerIcon } from '@/lib/osmConfig';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';
import { BUILDING_ICON, BuildingOnMap, CHOSEN_BUILDING_ICON, buildingName } from '@/components/BuildingOnMap';
import { useBuildingsOnMap, type MapArea, type MapBuilding } from '@/hooks/useBuildingsOnMap';

interface OSMLocationPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (lat: number, lng: number) => void;
  initialCenter?: [number, number];
  /** Shows registered buildings, and is called when the person chooses one instead of a point */
  onBuilding?: (building: MapBuilding) => void;
}

// Create draggable marker icon
const createDraggableIcon = () => {
  return L.icon({
    iconUrl: createMarkerIcon(OSM_CONFIG.markerColors.selected, 40),
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20]
  });
};

// Component to handle map clicks and marker placement
const LocationSelector: React.FC<{
  position: [number, number] | null;
  onPositionChange: (pos: [number, number]) => void;
}> = ({ position, onPositionChange }) => {
  useMapEvents({
    click: (e) => {
      onPositionChange([e.latlng.lat, e.latlng.lng]);
    }
  });

  if (!position) return null;

  return (
    <Marker
      position={position}
      icon={createDraggableIcon()}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const pos = marker.getLatLng();
          onPositionChange([pos.lat, pos.lng]);
        }
      }}
    />
  );
};

const buildingIcon = L.icon({ iconUrl: BUILDING_ICON, iconSize: [28, 28], iconAnchor: [14, 14] });
const chosenBuildingIcon = L.icon({ iconUrl: CHOSEN_BUILDING_ICON, iconSize: [38, 38], iconAnchor: [19, 19] });

/** Registered buildings, loaded again each time the map stops moving */
const Buildings = ({ buildings, chosen, onTap, load }: {
  buildings: MapBuilding[]; chosen?: string; onTap: (building: MapBuilding) => void; load: (area: MapArea) => void;
}) => {
  const map = useMapEvents({ moveend: () => loadShown() });
  const loadShown = useCallback(() => {
    const area = map.getBounds();
    load({ south: area.getSouth(), west: area.getWest(), north: area.getNorth(), east: area.getEast() });
  }, [map, load]);
  useEffect(loadShown, [loadShown]);

  return buildings.map((b) => (
    <Marker key={b.uac} position={[b.latitude, b.longitude]} title={buildingName(b)} alt={buildingName(b)}
      icon={b.uac === chosen ? chosenBuildingIcon : buildingIcon} eventHandlers={{ click: () => onTap(b) }} />
  ));
};

export const OSMLocationPicker: React.FC<OSMLocationPickerProps> = ({
  open,
  onOpenChange,
  onConfirm,
  initialCenter,
  onBuilding
}) => {
  const { t } = useTranslation('dashboard');
  const [selectedPosition, setSelectedPosition] = useState<[number, number] | null>(null);

  const [building, setBuilding] = useState<MapBuilding | null>(null);
  const { buildings, status, load } = useBuildingsOnMap();
  useEffect(() => { if (open) setBuilding(null); }, [open]);

  const handleConfirm = useCallback(() => {
    if (selectedPosition) {
      onConfirm(selectedPosition[0], selectedPosition[1]);
      setSelectedPosition(null);
      onOpenChange(false);
    }
  }, [selectedPosition, onConfirm, onOpenChange]);

  const handleClose = useCallback(() => {
    setSelectedPosition(null);
    onOpenChange(false);
  }, [onOpenChange]);

  const center = initialCenter || OSM_CONFIG.defaultCenter;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{t('map.selectLocation', 'Select Location')}</DialogTitle>
        </DialogHeader>

        <div className="h-[400px] rounded-lg overflow-hidden border">
          <MapContainer
            center={center}
            // Near a known place, close enough to point at one entrance
            zoom={initialCenter ? 18 : 14}
            style={{ height: '100%', width: '100%' }}
            className="z-0"
          >
            <OfflineTileLayer attribution={OSM_CONFIG.attribution} url={OSM_CONFIG.tileLayer} />
            <LocationSelector
              position={selectedPosition}
              onPositionChange={(position) => { setBuilding(null); setSelectedPosition(position); }}
            />
            {onBuilding && (
              <Buildings buildings={buildings} chosen={building?.uac} load={load}
                onTap={(b) => { setSelectedPosition(null); setBuilding(b); }} />
            )}
          </MapContainer>
        </div>

        <div className="text-sm text-muted-foreground">
          {selectedPosition ? (
            <p>
              {t('map.selectedCoordinates', 'Selected')}: {selectedPosition[0].toFixed(6)}, {selectedPosition[1].toFixed(6)}
            </p>
          ) : (
            <p>{t('map.clickToSelect', 'Click on the map to select a location')}</p>
          )}
        </div>

        {onBuilding && <BuildingOnMap building={building} status={status} onChoose={onBuilding} />}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            {t('common:cancel', 'Cancel')}
          </Button>
          <Button onClick={handleConfirm} disabled={!selectedPosition}>
            {t('map.confirmLocation', 'Confirm Location')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
