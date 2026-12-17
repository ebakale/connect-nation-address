// Service Worker for Connect Nation Address System
// v2: the app opens offline (field mode), and writes are never answered from the cache
// v3: map tiles are kept for use without a connection; the broken background sync is gone
const CACHE_NAME = 'connect-nation-v2';
// The last page the server sent: every route of the app is this same page
const APP_SHELL = '/';
const OFFLINE_URL = '/offline.html';

// Core files to cache for offline functionality
// (The built scripts have hashed names; they are cached as they load.)
const CORE_CACHE_FILES = [
  APP_SHELL,
  '/offline.html',
];

// API responses cache
const API_CACHE_NAME = 'api-cache-v1';
const OFFLINE_DATA_CACHE = 'offline-data-v1';

self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching core files');
        return cache.addAll(CORE_CACHE_FILES);
      })
      .then(() => {
        console.log('Service Worker installed successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('Failed to cache core files:', error);
      })
  );
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== API_CACHE_NAME && cacheName !== OFFLINE_DATA_CACHE && cacheName !== MAP_TILE_CACHE) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker activated');
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Pages: from the network, keeping the latest copy; offline, the app opens
  // from that copy (with the data it saved on the device), else offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && (response.headers.get('content-type') || '').includes('text/html')) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(APP_SHELL, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(APP_SHELL)) || caches.match(OFFLINE_URL))
    );
    return;
  }

  // Writes always go to the network: answering them from here would tell the
  // app something was saved when it was not
  if (request.method !== 'GET') return;

  // Handle API requests with network-first strategy
  if (url.hostname === 'tile.openstreetmap.org') {
    event.respondWith(mapTileStrategy(request));
    return;
  }

  if (url.pathname.includes('/api/') || url.hostname.includes('supabase.co')) {
    event.respondWith(
      networkFirstStrategy(request)
    );
    return;
  }

  // Handle static assets with cache-first strategy
  event.respondWith(
    cacheFirstStrategy(request)
  );
});

// Network-first strategy for API calls
async function networkFirstStrategy(request) {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(API_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Network request failed, trying cache:', request.url);
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // A real failure, so the app knows it has no answer (not an empty success)
    return Response.error();
  }
}

// Cache-first strategy for static assets
async function cacheFirstStrategy(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Failed to fetch resource:', request.url);
    return new Response('Resource not available offline', { status: 404 });
  }
}

// Map tiles (OpenStreetMap): every tile shown is kept, and the field map can
// save a whole area beforehand (src/lib/offlineMap.ts), so the map works
// without a connection. The page and this file share the cache's name.
const MAP_TILE_CACHE = 'map-tiles-v1';
const MAX_MAP_TILES = 6000; // about 100 MB
let tilesAdded = 0;

async function mapTileStrategy(request) {
  const cache = await caches.open(MAP_TILE_CACHE);
  const key = request.url;
  const cached = await cache.match(key);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    // Only readable answers: an opaque one hides errors and fills the storage quota
    if (response.ok) {
      await cache.put(key, response.clone());
      if (++tilesAdded % 100 === 0) trimMapTiles(cache);
    }
    return response;
  } catch (error) {
    return Response.error();
  }
}

async function trimMapTiles(cache) {
  const keys = await cache.keys();
  // The oldest first: keys come in the order they were added
  for (const request of keys.slice(0, Math.max(0, keys.length - MAX_MAP_TILES))) {
    await cache.delete(request);
  }
}
