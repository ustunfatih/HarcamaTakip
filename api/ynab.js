const YNAB_BASE_URL = 'https://api.ynab.com/v1';
const CACHE_TTL_MS = 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 60;

const cacheStore = new Map();
const rateLimitStore = new Map();

const buildCacheKey = (path, search) => `${path}${search}`;

const getClientId = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
};

const checkRateLimit = (clientId) => {
  const now = Date.now();
  const entry = rateLimitStore.get(clientId);
  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(clientId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  rateLimitStore.set(clientId, entry);
  return { allowed: true, retryAfter: 0 };
};

const sendJson = (res, status, payload, headers = {}) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  Object.entries(headers).forEach(([key, value]) => res.setHeader(key, value));
  res.end(JSON.stringify(payload));
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: { name: 'MethodNotAllowed', detail: 'Only GET is supported.' } }, { Allow: 'GET' });
  }

  const accessToken = process.env.YNAB_ACCESS_TOKEN;
  if (!accessToken) {
    return sendJson(res, 500, {
      error: {
        name: 'ConfigurationError',
        detail: 'Server token is missing. Please configure YNAB_ACCESS_TOKEN.',
      },
    });
  }

  const clientId = getClientId(req);
  const rate = checkRateLimit(clientId);
  if (!rate.allowed) {
    res.setHeader('Retry-After', rate.retryAfter.toString());
    return sendJson(res, 429, {
      error: {
        name: 'RateLimitError',
        detail: `Too many requests. Retry after ${rate.retryAfter} seconds.`,
      },
    });
  }

  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const path = requestUrl.pathname.replace(/^\/api\/ynab/, '') || '/';
  const targetUrl = `${YNAB_BASE_URL}${path}${requestUrl.search}`;

  const cacheKey = buildCacheKey(path, requestUrl.search);
  const cached = cacheStore.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return sendJson(res, 200, cached.payload, {
      'X-Cache': 'HIT',
      'Cache-Control': `public, max-age=${Math.floor(CACHE_TTL_MS / 1000)}`,
    });
  }

  try {
    const response = await fetch(targetUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    const payload = await response.json();

    if (response.ok) {
      cacheStore.set(cacheKey, { timestamp: now, payload });
    }

    res.statusCode = response.status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', `public, max-age=${Math.floor(CACHE_TTL_MS / 1000)}`);
    res.setHeader('X-Cache', response.ok ? 'MISS' : 'BYPASS');
    res.end(JSON.stringify(payload));
  } catch (error) {
    console.error('[api/ynab] Failed to fetch', error);
    sendJson(res, 502, {
      error: {
        name: 'UpstreamError',
        detail: 'YNAB API is unreachable right now. Please try again later.',
      },
    });
  }
}
