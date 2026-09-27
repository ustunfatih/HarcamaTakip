import { logAPIRequest, logAPIResponse, logError } from './logger.js';

const YNAB_BASE_URL = process.env.YNAB_BASE_URL || 'https://api.ynab.com/v1';
const CACHE_TTL_MS = 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 60;
const ENABLE_LOCAL_RATE_LIMIT = process.env.YNAB_PROXY_RATE_LIMIT === 'true';
const DEFAULT_UPSTREAM_TIMEOUT_MS = 30_000;

const resolveUpstreamTimeoutMs = (value = process.env.YNAB_PROXY_TIMEOUT_MS, fallback = DEFAULT_UPSTREAM_TIMEOUT_MS) => {
  const parsedTimeoutMs = Number.parseInt(value ?? `${fallback}`, 10);
  return Number.isFinite(parsedTimeoutMs) && parsedTimeoutMs > 0
    ? parsedTimeoutMs
    : fallback;
};

const UPSTREAM_TIMEOUT_MS = resolveUpstreamTimeoutMs();

const cacheStore = new Map();
const inflightStore = new Map();
const rateLimitStore = new Map();

const MAX_CACHE_SIZE = 500;
const evictOldest = (map) => {
  if (map.size > MAX_CACHE_SIZE) {
    map.delete(map.keys().next().value);
  }
};

const buildCacheKey = (path, search) => `${path}${search}`;

const getClientId = (headers, fallback) => {
  const forwarded = headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return fallback || 'unknown';
};

const checkRateLimit = (clientId) => {
  const now = Date.now();
  const entry = rateLimitStore.get(clientId);
  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(clientId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    evictOldest(rateLimitStore);
    return { allowed: true, retryAfter: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  rateLimitStore.set(clientId, entry);
  return { allowed: true, retryAfter: 0 };
};

const buildError = (status, name, detail, extraHeaders = {}) => ({
  status,
  headers: { 'Content-Type': 'application/json', ...extraHeaders },
  body: JSON.stringify({ error: { name, detail } }),
});

const resolveTargetUrl = (requestUrl, host) => {
  const url = new URL(requestUrl, `http://${host || 'localhost'}`);
  const path = url.pathname.replace(/^\/api\/ynab/, '') || '/';
  return { targetUrl: `${YNAB_BASE_URL}${path}${url.search}`, path, search: url.search };
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = UPSTREAM_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};

async function proxyRequest({ method, url, headers, clientId }) {
  if (method !== 'GET') {
    return buildError(405, 'MethodNotAllowed', 'Only GET is supported.', { Allow: 'GET' });
  }

  const accessToken = process.env.YNAB_ACCESS_TOKEN;
  if (!accessToken) {
    return buildError(500, 'ConfigurationError', 'Server token is missing. Please configure YNAB_ACCESS_TOKEN.');
  }

  const { targetUrl, path, search } = resolveTargetUrl(url, headers?.host);
  const cacheKey = buildCacheKey(path, search);
  const cached = cacheStore.get(cacheKey);
  const now = Date.now();
  const requestCacheControl = (headers?.['cache-control'] || '').toLowerCase();
  const bypassCache = requestCacheControl.includes('no-cache');
  if (!bypassCache && cached && now - cached.timestamp < CACHE_TTL_MS) {
    logAPIResponse({
      path,
      status: 200,
      duration: 0,
      cached: true,
    });
    return {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Cache': 'HIT',
        'X-YNAB-Source-Fetched-At': new Date(cached.timestamp).toISOString(),
        'Cache-Control': `public, max-age=${Math.floor(CACHE_TTL_MS / 1000)}`,
      },
      body: JSON.stringify(cached.payload),
    };
  }

  // Optional local guardrail; disabled by default to avoid false positives on shared/serverless IP paths.
  if (ENABLE_LOCAL_RATE_LIMIT) {
    const rate = checkRateLimit(clientId || 'unknown');
    if (!rate.allowed) {
      return buildError(429, 'RateLimitError', `Too many requests. Retry after ${rate.retryAfter} seconds.`, {
        'Retry-After': rate.retryAfter.toString(),
      });
    }
  }

  // Log the API request
  logAPIRequest({
    method,
    path,
    clientId: clientId || 'unknown',
    cached: false,
  });

  const existingInflight = inflightStore.get(cacheKey);
  if (existingInflight) {
    return existingInflight;
  }

  const requestPromise = (async () => {
    const startTime = Date.now();
    try {
      const response = await fetchWithTimeout(targetUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      const payload = await response.json();

      if (response.ok) {
        cacheStore.set(cacheKey, { timestamp: Date.now(), payload });
        evictOldest(cacheStore);
      }

      const responseHeaders = {
        'Content-Type': 'application/json',
        'Cache-Control': response.ok
          // ponytail: edge cache is shared across all clients by design (single-token, single
          // household); the long SWR window lets Vercel's edge mask cold starts after idle
          ? `public, max-age=0, s-maxage=${Math.floor(CACHE_TTL_MS / 1000)}, stale-while-revalidate=3600`
          : 'no-store',
        'X-Cache': response.ok ? 'MISS' : 'BYPASS',
      };
      if (response.ok) {
        const sourceFetchedAt = cacheStore.get(cacheKey)?.timestamp ?? Date.now();
        responseHeaders['X-YNAB-Source-Fetched-At'] = new Date(sourceFetchedAt).toISOString();
      }
      const retryAfter = response.headers.get('Retry-After');
      if (retryAfter) {
        responseHeaders['Retry-After'] = retryAfter;
      }

      // Log successful response
      logAPIResponse({
        path,
        status: response.status,
        duration: Date.now() - startTime,
        cached: false,
      });

      return {
        status: response.status,
        headers: responseHeaders,
        body: JSON.stringify(payload),
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      if (error?.name === 'AbortError') {
        logError({
          path,
          error: 'UpstreamTimeout',
          duration,
        });
        return buildError(504, 'UpstreamTimeout', 'YNAB API timed out. Please try again.');
      }
      logError({
        path,
        error: error?.message || 'Unknown error',
        duration,
      });
      return buildError(502, 'UpstreamError', 'YNAB API is unreachable right now. Please try again later.');
    } finally {
      inflightStore.delete(cacheKey);
    }
  })();

  inflightStore.set(cacheKey, requestPromise);
  return requestPromise;
}

function writeNodeResponse(res, response) {
  res.statusCode = response.status;
  Object.entries(response.headers || {}).forEach(([key, value]) => res.setHeader(key, value));
  res.end(response.body);
}

export { proxyRequest, writeNodeResponse, getClientId, resolveUpstreamTimeoutMs, resolveTargetUrl };
