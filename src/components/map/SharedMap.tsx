// One map for every area: incidents, units, deliveries and addresses are layers
// switched on and off on the same map (layers: src/lib/mapLayers.ts). Points
// open their record, which shows in its side panel. OpenStreetMap tiles: no key
// needed.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueries } from '@tanstack/react-query';
import { CircleMarker, MapContainer, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import type { LatLngBounds } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, Loader2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { OSM_CONFIG } from '@/lib/osmConfig';
import type { MapBounds, MapLayer, MapLayerKey, MapPoint } from '@/lib/mapLayers';
import { cn } from '@/lib/utils';

import { placeCenter } from '@/lib/places';
/** Moving layers (incidents, units, deliveries) reload this often */
const LIVE_REFRESH_MS = 30_000;
const START_ZOOM = 13;

interface SharedMapProps {
  /** The layers this person may switch on (buildMapLayers) */
  layers: MapLayer[];
  enabled: MapLayerKey[];
  onEnabledChange: (keys: MapLayerKey[]) => void;
  /** The towns the person's emergency role covers; null for no limit */
  cities: string[] | null;
  /** Where the map opens: the person's town or region; else the default */
  focus?: string | null;
  className?: string;
}

interface View {
  bounds: MapBounds;
  zoom: number;
}

const toBounds = (b: LatLngBounds): MapBounds => ({
  south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast(),
});

/** Rounded, so small pans do not reload addresses */
const viewKey = (view: View | null) =>
  view ? [view.zoom, ...Object.values(view.bounds).map((n) => n.toFixed(2))].join(',') : 'none';

/** Tells the map component where the map is looking, a moment after it stops moving */
const ViewWatcher = ({ onView }: { onView: (view: View) => void }) => {
  const timer = useRef<number>();
  const map = useMapEvents({
    moveend: () => report(),
    zoomend: () => report(),
  });
  const report = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onView({ bounds: toBounds(map.getBounds()), zoom: map.getZoom() }), 300);
  };
  useEffect(() => {
    onView({ bounds: toBounds(map.getBounds()), zoom: map.getZoom() });
    return () => window.clearTimeout(timer.current);
    // Once, for the starting view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};

export const SharedMap = ({ layers, enabled, onEnabledChange, cities, focus, className }: SharedMapProps) => {
  const { t } = useTranslation();
  const [view, setView] = useState<View | null>(null);
  const shown = useMemo(() => layers.filter((l) => enabled.includes(l.key)), [layers, enabled]);

  const results = useQueries({
    queries: shown.map((layer) => ({
      // Addresses depend on where the map looks; the moving layers do not
      queryKey: ['shared-map', layer.key, cities?.join() ?? null, layer.minZoom ? viewKey(view) : null],
      queryFn: () => layer.load({ cities, bounds: view?.bounds ?? null, zoom: view?.zoom ?? START_ZOOM }),
      enabled: !layer.minZoom || !!view,
      refetchInterval: layer.live ? LIVE_REFRESH_MS : (false as const),
      // Keep the old points on screen while the new ones load
      placeholderData: (previous: MapPoint[] | undefined) => previous,
    })),
  });

  const toggle = (key: MapLayerKey, on: boolean) =>
    onEnabledChange(on ? [...enabled, key] : enabled.filter((k) => k !== key));

  const zoom = view?.zoom ?? START_ZOOM;
  const area = placeCenter(focus);
  const start: [number, number] = area ? [area.lat, area.lng] : OSM_CONFIG.defaultCenter;

  return (
    <div className={cn('relative isolate overflow-hidden rounded-lg border border-border', className)}>
      <MapContainer
        // Opens on the dispatcher's town or region (src/lib/places.ts), else the default
        center={start}
        zoom={START_ZOOM}
        minZoom={7}
        maxZoom={19}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer url={OSM_CONFIG.tileLayers.standard.url} crossOrigin="anonymous" attribution={OSM_CONFIG.tileLayers.standard.attribution} />
        <ViewWatcher onView={setView} />
        {shown.map((layer, index) =>
          (results[index]?.data ?? []).map((point) => (
            <CircleMarker
              key={`${layer.key}:${point.id}`}
              center={[point.lat, point.lng]}
              radius={layer.key === 'addresses' ? 5 : 8}
              pathOptions={{ color: '#ffffff', weight: 2, fillColor: point.color ?? layer.color, fillOpacity: 0.95 }}
            >
              <Popup>
                <div className="space-y-1" data-testid={`map-point-${layer.key}`}>
                  <p className="!m-0 font-mono text-sm font-semibold">{point.title}</p>
                  {point.detail && <p className="!m-0 text-xs text-muted-foreground">{point.detail}</p>}
                  {point.to && (
                    <Link to={point.to} className="inline-block pt-1 text-sm font-medium text-primary">
                      {t('sharedMap.open')}
                    </Link>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          )),
        )}
      </MapContainer>

      {/* Layer switches, over the map */}
      <fieldset className="absolute right-3 top-3 z-[1000] w-56 rounded-lg border border-border bg-background/95 p-3 shadow-md backdrop-blur">
        <legend className="sr-only">{t('sharedMap.layersTitle')}</legend>
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground" aria-hidden="true">
          <Layers className="h-3.5 w-3.5" />
          {t('sharedMap.layersTitle')}
        </p>
        <ul className="space-y-1.5">
          {[...layers].reverse().map((layer) => {
            const on = enabled.includes(layer.key);
            const result = results[shown.indexOf(layer)];
            const tooFar = !!layer.minZoom && zoom < layer.minZoom;
            const id = `map-layer-${layer.key}`;
            return (
              <li key={layer.key}>
                <label htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox id={id} checked={on} onCheckedChange={(value) => toggle(layer.key, value === true)} />
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} aria-hidden="true" />
                  <span className="flex-1">{t(layer.label)}</span>
                  {on && result?.isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" aria-hidden="true" />}
                  {on && !tooFar && result?.data && (
                    <span className="text-xs tabular-nums text-muted-foreground">{result.data.length}</span>
                  )}
                </label>
                {on && tooFar && (
                  <p className="ml-6 text-xs text-muted-foreground">{t('sharedMap.zoomInForAddresses')}</p>
                )}
                {on && result?.isError && (
                  <p className="ml-6 text-xs text-destructive">{t('sharedMap.couldNotLoad')}</p>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>
    </div>
  );
};

