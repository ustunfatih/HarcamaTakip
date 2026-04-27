/**
 * Service Worker for Harcama Takip PWA
 * Strategy:
 * - API: network-first with cache fallback (existing behavior)
 * - Navigation + JS/CSS/HTML: network-first to avoid stale deploy lock-in
 * - Other static assets: cache-first with background refresh
 */

// Bump this when cache behavior/format changes.
const CACHE_VERSION = 'v8';
const STATIC_CACHE_NAME = `harcama-takip-static-${CACHE_VERSION}`;
const API_CACHE_NAME = `harcama-takip-api-${CACHE_VERSION}`;
const CACHE_PREFIXES = ['harcama-takip-static-', 'harcama-takip-api-'];
const ACTIVE_CACHES = new Set([STATIC_CACHE_NAME, API_CACHE_NAME]);
const API_CACHE_SOFT_TTL_MS = 10 * 60 * 1000;
const API_CACHE_HARD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const API_CACHE_MAX_ENTRIES = 100;
const API_CACHE_CLEANUP_INTERVAL_MS = 60 * 1000;
let apiCleanupPromise = null;
let lastApiCleanupAt = 0;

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

const STALE_IF_ERROR_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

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
      .then(() => {
        scheduleApiCacheCleanup();
        return self.clients.claim();
      })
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

// Detect Vite-generated immutable hashed assets (e.g. framework.abc12345.js)
// These can be cached indefinitely since the hash changes when content changes.
const HASHED_ASSET_PATTERN = /\.[a-f0-9]{8,}\.(js|css)$/i;
const isImmutableHashedAsset = (url) => HASHED_ASSET_PATTERN.test(url.pathname);

const isNetworkFirstStaticAsset = (request, url) => {
  // Immutable hashed assets use cache-first strategy instead
  if (isImmutableHashedAsset(url)) return false;
  return request.destination === 'script' ||
         request.destination === 'style' ||
         url.pathname.endsWith('.js') ||
         url.pathname.endsWith('.css') ||
         url.pathname.endsWith('.html');
};

const buildReloadResponseForMissingScript = () => {
  // Uses sessionStorage to cap reload attempts at MAX_SW_RECOVERY_ATTEMPTS.
  // The old binary "has param / no param" approach looped infinitely when the
  // missing chunk was still unavailable after the clean reload, because the
  // param was gone and the cycle started over. The counter breaks that loop:
  // after exhausting retries, we update the URL silently and throw so that
  // React's LazyImportErrorBoundary surfaces a user-visible recovery card.
  const script = `
try {
  var SW_RECOVER_KEY = 'sw-chunk-recovery-attempts';
  var MAX_SW_RECOVERY_ATTEMPTS = 2;
  var attempts = parseInt(sessionStorage.getItem(SW_RECOVER_KEY) || '0', 10);
  var url = new URL(window.location.href);
  url.searchParams.delete('sw-recover');

  if (attempts < MAX_SW_RECOVERY_ATTEMPTS) {
    sessionStorage.setItem(SW_RECOVER_KEY, String(attempts + 1));
    window.location.replace(url.toString());
  } else {
    // Retries exhausted — clean the URL without reloading and throw so the
    // module import rejects and React's error boundary shows the recovery UI.
    sessionStorage.removeItem(SW_RECOVER_KEY);
    window.history.replaceState(null, '', url.toString());
    throw new Error('[SW] Chunk recovery exhausted after ' + MAX_SW_RECOVERY_ATTEMPTS + ' attempts.');
  }
} catch (err) {
  // Re-throw the exhaustion error; swallow unexpected errors with a plain reload.
  if (err && typeof err.message === 'string' && err.message.indexOf('Chunk recovery exhausted') !== -1) {
    throw err;
  }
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

const parseCachedAtMs = (response) => {
  const cachedAt = response.headers.get('sw-cached-at');
  if (!cachedAt) return null;
  const parsed = Date.parse(cachedAt);
  if (Number.isNaN(parsed)) return null;
  return parsed;
};

const createCachedApiResponse = async (response, extraHeaders = {}) => {
  const headers = new Headers(response.headers);
  headers.set('sw-cached-at', new Date().toISOString());
  Object.entries(extraHeaders).forEach(([name, value]) => {
    headers.set(name, value);
  });
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const runApiCacheCleanup = async () => {
  const cache = await caches.open(API_CACHE_NAME);
  const requests = await cache.keys();
  if (requests.length === 0) return;

  const now = Date.now();
  const survivors = [];

  for (const request of requests) {
    const response = await cache.match(request);
    if (!response) continue;

    const cachedAtMs = parseCachedAtMs(response);
    if (cachedAtMs && now - cachedAtMs > API_CACHE_HARD_TTL_MS) {
      await cache.delete(request);
      continue;
    }

    survivors.push({ request, cachedAtMs: cachedAtMs || 0 });
  }

  if (survivors.length <= API_CACHE_MAX_ENTRIES) return;

  survivors.sort((a, b) => b.cachedAtMs - a.cachedAtMs);
  const overflowEntries = survivors.slice(API_CACHE_MAX_ENTRIES);
  await Promise.all(overflowEntries.map(({ request }) => cache.delete(request)));
};

const scheduleApiCacheCleanup = () => {
  const now = Date.now();
  if (apiCleanupPromise) return;
  if (now - lastApiCleanupAt < API_CACHE_CLEANUP_INTERVAL_MS) return;

  apiCleanupPromise = runApiCacheCleanup()
    .catch((error) => {
      console.warn('[SW] API cache cleanup failed:', error);
    })
    .finally(() => {
      lastApiCleanupAt = Date.now();
      apiCleanupPromise = null;
    });
};

const cacheApiResponse = async (request, response) => {
  if (!response.ok) return;
  const cache = await caches.open(API_CACHE_NAME);
  const cachedResponse = await createCachedApiResponse(response.clone());
  await cache.put(request, cachedResponse);
  scheduleApiCacheCleanup();
};

const cloneCachedResponseWithMeta = async (response, statusLabel) => {
  const cachedAtMs = parseCachedAtMs(response);
  const ageMs = cachedAtMs ? Math.max(0, Date.now() - cachedAtMs) : null;
  const headers = new Headers(response.headers);
  headers.set('sw-cache-status', statusLabel);
  if (ageMs !== null) {
    headers.set('sw-cache-age-ms', String(ageMs));
  }
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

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

  // API requests: Stale-while-revalidate
  // Serve cached response immediately if available; always revalidate in background.
  if (isApiRequest(url)) {
    event.respondWith(
      (async () => {
        const now = Date.now();
        const cache = await caches.open(API_CACHE_NAME);
        const cachedResponse = await cache.match(request);
        const cachedAtMs = cachedResponse ? parseCachedAtMs(cachedResponse) : null;
        const isWithinHardTTL = Boolean(cachedResponse && cachedAtMs && now - cachedAtMs <= API_CACHE_HARD_TTL_MS);
        const isWithinSoftTTL = Boolean(cachedResponse && cachedAtMs && now - cachedAtMs <= API_CACHE_SOFT_TTL_MS);

        // Evict entries older than hard TTL
        if (cachedResponse && cachedAtMs && now - cachedAtMs > API_CACHE_HARD_TTL_MS) {
          await cache.delete(request);
        }

        // Background revalidation helper
        const revalidateInBackground = () => {
          fetch(request.clone()).then(async (networkResponse) => {
            if (networkResponse.ok) {
              await cacheApiResponse(request, networkResponse);
              // Notify all clients that fresh API data is available
              const clients = await self.clients.matchAll({ type: 'window' });
              clients.forEach((client) =>
                client.postMessage({ type: 'SW_API_UPDATED', url: url.pathname })
              );
            }
          }).catch(() => { /* background revalidation best-effort */ });
        };

        // Serve stale immediately if we have a cached response within hard TTL
        if (isWithinHardTTL) {
          const label = isWithinSoftTTL ? 'fresh-hit' : 'stale-while-revalidate';
          // Revalidate in background if stale
          if (!isWithinSoftTTL) {
            revalidateInBackground();
          }
          return cloneCachedResponseWithMeta(cachedResponse, label);
        }

        // No usable cache — fetch from network
        try {
          const networkResponse = await fetch(request);
          if (!networkResponse.ok && isWithinHardTTL && STALE_IF_ERROR_STATUS_CODES.has(networkResponse.status)) {
            return cloneCachedResponseWithMeta(cachedResponse, 'stale-error-hit');
          }
          cacheApiResponse(request, networkResponse.clone()).catch((error) => {
            console.warn('[SW] Failed to cache API response:', error);
          });
          return networkResponse;
        } catch {
          // Network failed, return offline error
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
        }
      })()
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
