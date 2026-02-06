/**
 * Service Worker for Harcama Takip PWA
 * Provides offline support with cache-first strategy for static assets
 * and network-first with cache fallback for API requests
 */

const CACHE_NAME = 'harcama-takip-v2';
const API_CACHE_NAME = 'harcama-takip-api-v2';

// Static assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
];

// API endpoints to cache
const API_PATTERNS = [
  '/api/ynab',
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME && name !== API_CACHE_NAME)
            .map((name) => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Helper: Check if request is for API
const isApiRequest = (url) => {
  return API_PATTERNS.some((pattern) => url.includes(pattern));
};

// Helper: Check if request is for static asset
const isStaticAsset = (url) => {
  return url.endsWith('.js') ||
         url.endsWith('.css') ||
         url.endsWith('.html') ||
         url.endsWith('.json') ||
         url.endsWith('.png') ||
         url.endsWith('.svg') ||
         url.endsWith('.ico') ||
         url.endsWith('.woff') ||
         url.endsWith('.woff2');
};

const isNavigationRequest = (request) => {
  if (request.mode === 'navigate') return true;
  const accept = request.headers.get('accept') || '';
  return accept.includes('text/html');
};

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = request.url;

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // API requests: Network first, cache fallback
  if (isApiRequest(url)) {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          // Clone response before caching
          const responseClone = response.clone();

          // Only cache successful responses
          if (response.ok) {
            const headers = new Headers(responseClone.headers);
            headers.set('sw-cached-at', new Date().toISOString());
            const body = await responseClone.blob();
            const cachedResponse = new Response(body, {
              status: responseClone.status,
              statusText: responseClone.statusText,
              headers,
            });

            caches.open(API_CACHE_NAME)
              .then((cache) => cache.put(request, cachedResponse));
          }

          return response;
        })
        .catch(async () => {
          // Network failed, try cache
          const cachedResponse = await caches.match(request);

          if (cachedResponse) {
            console.log('[SW] Serving API from cache:', url);
            return cachedResponse;
          }

          // Return offline error response
          return new Response(
            JSON.stringify({
              error: {
                name: 'OfflineError',
                detail: 'Çevrimdışı moddasınız. Önbelleğe alınmış veri bulunamadı.'
              }
            }),
            {
              status: 503,
              headers: { 'Content-Type': 'application/json' }
            }
          );
        })
    );
    return;
  }

  // Navigations: network first to avoid stale app shell after deploys.
  if (isNavigationRequest(request)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) return cachedResponse;
          return caches.match('/index.html');
        })
    );
    return;
  }

  // Static assets: Cache first, network fallback
  if (isStaticAsset(url) || url.endsWith('/')) {
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          if (cachedResponse) {
            // Return cached version, but update cache in background
            fetch(request)
              .then((response) => {
                if (response.ok) {
                  caches.open(CACHE_NAME)
                    .then((cache) => cache.put(request, response));
                }
              })
              .catch(() => {});

            return cachedResponse;
          }

          // Not in cache, fetch from network
          return fetch(request)
            .then((response) => {
              if (response.ok) {
                const responseClone = response.clone();
                caches.open(CACHE_NAME)
                  .then((cache) => cache.put(request, responseClone));
              }
              return response;
            });
        })
    );
    return;
  }

  // Default: Network only
  event.respondWith(fetch(request));
});

// Listen for messages from the app
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }

  if (event.data === 'clearApiCache') {
    caches.delete(API_CACHE_NAME)
      .then(() => {
        console.log('[SW] API cache cleared');
        event.ports[0].postMessage({ success: true });
      });
  }
});
