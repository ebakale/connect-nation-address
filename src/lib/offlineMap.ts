// Saving the map of an area on the phone, so the field map works without a
// connection. The tiles go into the cache the service worker reads them from
// (public/sw.js, MAP_TILE_CACHE).
//
// OpenStreetMap's tile servers ask apps not to download large areas, and none
// at zoom 17 or closer, for later use (operations.osmfoundation.org/policies/tiles).
// So an area is saved down to zoom 16 (streets readable), at most a town's
// size, two tiles at a time. Closer zooms are kept only where the agent has
// already looked with a connection. A national roll-out needs a tile server of
// its own or a provider that allows offline use.

export const MAP_TILE_CACHE = 'map-tiles-v1';
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const SAVE_MIN_ZOOM = 12;
export const SAVE_MAX_ZOOM = 16;
export const MAX_TILES_PER_AREA = 800;

export interface Bounds { south: number; west: number; north: number; east: number }

const lonToX = (lon: number, z: number) => Math.floor(((lon + 180) / 360) * 2 ** z);
const latToY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

/** The tile URLs that cover an area from SAVE_MIN_ZOOM to SAVE_MAX_ZOOM. */
export const tilesForArea = (b: Bounds): string[] => {
  const urls: string[] = [];
  for (let z = SAVE_MIN_ZOOM; z <= SAVE_MAX_ZOOM; z++) {
    const max = 2 ** z - 1;
    const x0 = Math.max(0, lonToX(b.west, z)), x1 = Math.min(max, lonToX(b.east, z));
    const y0 = Math.max(0, latToY(b.north, z)), y1 = Math.min(max, latToY(b.south, z));
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        urls.push(TILE_URL.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)));
      }
    }
  }
  return urls;
};

export const canSaveMaps = () => typeof caches !== 'undefined';

/**
 * The area to save: the one on screen, or, when that needs too many tiles,
 * the largest square around its centre that does not.
 */
export const areaToSave = (b: Bounds): { bounds: Bounds; shrunk: boolean } => {
  if (tilesForArea(b).length <= MAX_TILES_PER_AREA) return { bounds: b, shrunk: false };
  const lat = (b.north + b.south) / 2, lon = (b.east + b.west) / 2;
  let half = Math.min(b.north - b.south, b.east - b.west) / 2;
  let box: Bounds;
  do {
    half *= 0.85;
    box = { south: lat - half, north: lat + half, west: lon - half, east: lon + half };
  } while (tilesForArea(box).length > MAX_TILES_PER_AREA);
  return { bounds: box, shrunk: true };
};

/** The side of an area, in kilometres. */
export const areaSideKm = (b: Bounds) => Math.round((b.north - b.south) * 111);

export interface SaveResult { failed: number; shrunk: boolean; sideKm: number }

/**
 * Save an area's map on the phone (see areaToSave). Tiles already saved are
 * skipped. Calls onProgress(done, total) as it goes; says how many tiles could
 * not be saved and whether only the centre of the area was.
 */
export const saveAreaMap = async (
  bounds: Bounds,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<SaveResult> => {
  const area = areaToSave(bounds);
  const urls = tilesForArea(area.bounds);
  const cache = await caches.open(MAP_TILE_CACHE);
  let done = 0;
  let failed = 0;
  onProgress(0, urls.length);
  const queue = [...urls];
  const worker = async () => {
    for (let url = queue.shift(); url && !signal?.aborted; url = queue.shift()) {
      try {
        if (!(await cache.match(url))) {
          const response = await fetch(url, { mode: 'cors', signal });
          if (response.ok) await cache.put(url, response);
          else failed++;
        }
      } catch {
        if (signal?.aborted) return;
        failed++;
      }
      onProgress(++done, urls.length);
    }
  };
  // Two at a time, as the tile servers ask
  await Promise.all([worker(), worker()]);
  return { failed: failed + queue.length, shrunk: area.shrunk, sideKm: areaSideKm(area.bounds) };
};

/** How many map tiles are saved on the phone. */
export const savedTileCount = async (): Promise<number> => {
  if (!canSaveMaps()) return 0;
  try {
    return (await (await caches.open(MAP_TILE_CACHE)).keys()).length;
  } catch {
    return 0;
  }
};
