import { proxyRequest } from '../../server/ynabProxy.js';

const getAllowedOrigins = () =>
  (process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean);

const buildCorsHeaders = (origin) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Vary': 'Origin',
});

export const handler = async (event) => {
  const origin = event.headers.origin || event.headers.Origin || '';
  const allowedOrigins = getAllowedOrigins();

  // Reject requests from disallowed origins
  if (origin && !allowedOrigins.includes(origin)) {
    return {
      statusCode: 403,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Origin not allowed' }),
    };
  }

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: origin ? buildCorsHeaders(origin) : {}, body: '' };
  }

  const splat = event.path.replace('/.netlify/functions/ynab', '') || '/';
  const search = event.rawQuery ? `?${event.rawQuery}` : '';
  const url = `/api/ynab${splat}${search}`;

  // Use client-ip (Netlify-injected, not user-controllable) as the rate-limit key
  const clientId = event.headers['client-ip'] || 'unknown';

  const response = await proxyRequest({
    method: event.httpMethod,
    url,
    headers: event.headers,
    clientId,
  });

  return {
    statusCode: response.status,
    headers: { ...response.headers, ...(origin ? buildCorsHeaders(origin) : {}) },
    body: response.body,
  };
};
