import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { getSavedTile } from '@/lib/offlineMap';

// Leaflet's own handlers for a tile that loaded or failed (not in its types)
type TileHandlers = {
  _tileOnLoad: (done: L.DoneCallback, tile: HTMLImageElement) => void;
  _tileOnError: (done: L.DoneCallback, tile: HTMLImageElement, e: Event) => void;
};

/**
 * A tile layer that shows a saved tile when there is one (src/lib/offlineMap.ts)
 * and otherwise loads it from the network. The website's service worker does the
 * same, but the phone apps have none on iOS, so the maps used in the field read
 * the saved tiles themselves.
 */
const SavedFirstTileLayer = L.TileLayer.extend({
  createTile(this: L.TileLayer & TileHandlers, coords: L.Coords, done: L.DoneCallback) {
    const tile = document.createElement('img');
    L.DomEvent.on(tile, 'load', L.Util.bind(this._tileOnLoad, this, done, tile));
    L.DomEvent.on(tile, 'error', L.Util.bind(this._tileOnError, this, done, tile));
    if (this.options.crossOrigin || this.options.crossOrigin === '') {
      tile.crossOrigin = this.options.crossOrigin === true ? '' : this.options.crossOrigin;
    }
    tile.alt = '';
    tile.setAttribute('role', 'presentation');
    const url = this.getTileUrl(coords);
    getSavedTile(url).then((saved) => {
      if (!saved) {
        tile.src = url;
        return;
      }
      const local = URL.createObjectURL(saved);
      const release = () => URL.revokeObjectURL(local);
      tile.addEventListener('load', release, { once: true });
      tile.addEventListener('error', release, { once: true });
      tile.src = local;
    });
    return tile;
  },
});

interface Props {
  url: string;
  attribution?: string;
}

export const OfflineTileLayer = ({ url, attribution }: Props) => {
  const map = useMap();
  useEffect(() => {
    const layer = new (SavedFirstTileLayer as unknown as typeof L.TileLayer)(url, { attribution, crossOrigin: 'anonymous' });
    layer.addTo(map);
    return () => { layer.remove(); };
  }, [map, url, attribution]);
  return null;
};
