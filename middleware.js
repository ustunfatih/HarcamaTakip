/**
 * Vercel Routing Middleware. On the `beta` branch deployment it rejects every
 * API write except sign-in and AI summaries, because preview deployments share
 * the production YNAB and Blob tokens. On every other deployment it does nothing.
 * Keep the allow-list in sync with config/channel.ts.
 */
const BETA_ALLOWED_WRITES = ['/api/auth', '/api/ai', '/api/reports/ai-summary', '/api/reports/preview'];

export const config = { matcher: '/api/:path*' };

/** True when this deployment is the beta channel and the request would write data. */
export const isBlockedBetaWrite = (method, pathname, env = process.env) => {
  const isBeta = env.APP_CHANNEL === 'beta' || env.VERCEL_GIT_COMMIT_REF === 'beta';
  if (!isBeta) return false;
  const verb = method.toUpperCase();
  if (verb === 'GET' || verb === 'HEAD' || verb === 'OPTIONS') return false;
  if (!pathname.startsWith('/api/')) return false;
  return !BETA_ALLOWED_WRITES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
};

export default function middleware(request) {
  if (!isBlockedBetaWrite(request.method, new URL(request.url).pathname)) return undefined;
  return new Response(JSON.stringify({ error: 'Beta sürümünde değişiklik kaydedilmez.' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json', 'X-HarcamaTakip-Channel': 'beta' },
  });
}
