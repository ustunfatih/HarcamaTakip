/**
 * Service Worker for Harcama Takip PWA
 * Strategy:
 * - API: network-first with cache fallback (existing behavior)
 * - Navigation + JS/CSS/HTML: network-first to avoid stale deploy lock-in
 * - Other static assets: cache-first with background refresh
 */

// Bump this when cache behavior/format changes.
const CACHE_VERSION = 'v5';
const STATIC_CACHE_NAME = `harcama-takip-static-${CACHE_VERSION}`;
const API_CACHE_NAME = `harcama-takip-api-${CACHE_VERSION}`;
const CACHE_PREFIXES = ['harcama-takip-static-', 'harcama-takip-api-'];
const ACTIVE_CACHES = new Set([STATIC_CACHE_NAME, API_CACHE_NAME]);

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
    caches.open(STATIC_CACHE_NAME)
      .then(async (cache) => {
        console.log('[SW] Caching static assets');
        await Promise.all(
          STATIC_ASSETS.map(async (assetPath) => {
            try {
              const response = await fetch(assetPath, { cache: 'no-store' });
              if (!response.ok) {
                console.warn('[SW] Skipping uncached asset during install:', assetPath, response.status);
                return;
              }
              await cache.put(assetPath, response.clone());
            } catch (error) {
              console.warn('[SW] Failed to cache asset during install:', assetPath, error);
            }
          })
        );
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
            // Delete only our old cache versions. Leave unrelated caches untouched.
            .filter((name) => CACHE_PREFIXES.some((prefix) => name.startsWith(prefix)))
            .filter((name) => !ACTIVE_CACHES.has(name))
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
  return API_PATTERNS.some((pattern) => url.pathname.includes(pattern));
};

// Helper: Check if request is for static asset
const isStaticAsset = (url) => {
  return url.pathname.endsWith('.js') ||
         url.pathname.endsWith('.css') ||
         url.pathname.endsWith('.html') ||
         url.pathname.endsWith('.json') ||
         url.pathname.endsWith('.png') ||
         url.pathname.endsWith('.svg') ||
         url.pathname.endsWith('.ico') ||
         url.pathname.endsWith('.woff') ||
         url.pathname.endsWith('.woff2');
};

const isNavigationRequest = (request) => {
  if (request.mode === 'navigate') return true;
  const accept = request.headers.get('accept') || '';
  return accept.includes('text/html');
};

const isNetworkFirstStaticAsset = (request, url) => {
  return request.destination === 'script' ||
         request.destination === 'style' ||
         url.pathname.endsWith('.js') ||
         url.pathname.endsWith('.css') ||
         url.pathname.endsWith('.html');
};

const buildReloadResponseForMissingScript = () => {
  const script = `
try {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('sw-recover')) {
    url.searchParams.set('sw-recover', Date.now().toString());
    window.location.replace(url.toString());
  } else {
    window.location.reload();
  }
} catch (error) {
  window.location.reload();
}
`;

  return new Response(script, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
};

const buildEmptyStyleResponse = () => (
  new Response('/* missing style asset */', {
    status: 200,
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
);

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Only cache same-origin requests.
  if (url.origin !== self.location.origin) {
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
          const cache = await caches.open(API_CACHE_NAME);
          const cachedResponse = await cache.match(request);

          if (cachedResponse) {
            console.log('[SW] Serving API from cache:', url.pathname);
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
            caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(STATIC_CACHE_NAME);
          const cachedResponse = await cache.match(request);
          if (cachedResponse) return cachedResponse;
          return (await cache.match('/index.html')) || Response.error();
        })
    );
    return;
  }

  // JS/CSS/HTML: network first to avoid stale startup bundles after deploys.
  if (isStaticAsset(url) && isNetworkFirstStaticAsset(request, url)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 404 && request.destination === 'script') {
            console.warn('[SW] Missing script asset, forcing full reload:', url.pathname);
            return buildReloadResponseForMissingScript();
          }
          if (response.status === 404 && request.destination === 'style') {
            console.warn('[SW] Missing style asset, returning empty stylesheet:', url.pathname);
            return buildEmptyStyleResponse();
          }

          if (response.ok) {
            const responseClone = response.clone();
            caches.open(STATIC_CACHE_NAME)
              .then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(STATIC_CACHE_NAME);
          const cachedResponse = await cache.match(request);
          if (cachedResponse) return cachedResponse;
          if (request.destination === 'script') {
            return buildReloadResponseForMissingScript();
          }
          if (request.destination === 'style') {
            return buildEmptyStyleResponse();
          }
          return Response.error();
        })
    );
    return;
  }

  // Other static assets: cache first + background refresh.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE_NAME)
        .then(async (cache) => {
          const cachedResponse = await cache.match(request);

          if (cachedResponse) {
            fetch(request)
              .then((response) => {
                if (response.ok) {
                  cache.put(request, response);
                }
              })
              .catch(() => {});

            return cachedResponse;
          }

          return fetch(request)
            .then((response) => {
              if (response.ok) {
                cache.put(request, response.clone());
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
