import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { BuildingLine } from '@/components/BuildingFinder';
import type { MapBuilding } from '@/hooks/useBuildingsOnMap';
import { formatPlace } from '@/lib/addressPlace';
import { OSM_CONFIG, createMarkerIcon } from '@/lib/osmConfig';

export const BUILDING_ICON = createMarkerIcon(OSM_CONFIG.markerColors.business, 28);
export const CHOSEN_BUILDING_ICON = createMarkerIcon(OSM_CONFIG.markerColors.verified, 38);
/** The marker's name, for a mouse or a screen reader */
export const buildingName = (b: MapBuilding) => [b.building, formatPlace(b)].filter(Boolean).join(', ') || b.uac;

interface BuildingOnMapProps {
  building: MapBuilding | null;
  status: 'ready' | 'zoomIn' | 'failed';
  onChoose: (building: MapBuilding) => void;
}

/** Under the map: what the markers are, or the building that was tapped and a button to choose it */
export const BuildingOnMap = ({ building, status, onChoose }: BuildingOnMapProps) => {
  const { t } = useTranslation('address');
  return (
    <div aria-live="polite" className="text-sm">
      {building ? (
        <div className="flex flex-col gap-3 rounded-md border border-border p-3 sm:flex-row sm:items-center" data-testid="map-building">
          <BuildingLine building={building} />
          <Button type="button" onClick={() => onChoose(building)}>{t('address:mapBuildings.choose')}</Button>
        </div>
      ) : (
        <p className="flex items-start gap-2 text-muted-foreground">
          <img src={BUILDING_ICON} alt="" className="mt-0.5 h-4 w-4 shrink-0" />
          {t(`address:mapBuildings.${status}`)}
        </p>
      )}
    </div>
  );
};
