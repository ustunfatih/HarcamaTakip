/**
 * Release channel, fixed at build time by vite.config.ts. Only the `beta`
 * branch deployment (or a local build with APP_CHANNEL=beta) is `beta`; there
 * the app shows the Lab tab and refuses to change real data.
 */
export const APP_CHANNEL: 'beta' | 'stable' = import.meta.env.VITE_APP_CHANNEL === 'beta' ? 'beta' : 'stable';
export const IS_BETA = APP_CHANNEL === 'beta';

/** Requests that only read or sign in; everything else that writes is blocked in beta. */
const BETA_ALLOWED_WRITES = ['/api/auth', '/api/ai', '/api/reports/ai-summary', '/api/reports/preview'];

export const isBlockedInBeta = (method: string, pathname: string): boolean => {
  const verb = method.toUpperCase();
  if (verb === 'GET' || verb === 'HEAD' || verb === 'OPTIONS') return false;
  if (!pathname.startsWith('/api/')) return false;
  return !BETA_ALLOWED_WRITES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname.startsWith(`${prefix}?`));
};

/**
 * In beta, make every write to the API fail before it leaves the browser, so
 * trying a new design can never change YNAB transactions, budgets or family
 * settings. middleware.js enforces the same rule on the server.
 */
export const installBetaWriteGuard = (): void => {
  if (!IS_BETA || typeof window === 'undefined') return;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const request = input instanceof Request ? input : null;
    const method = init?.method || request?.method || 'GET';
    const url = new URL(request ? request.url : String(input), window.location.href);
    if (url.origin === window.location.origin && isBlockedInBeta(method, url.pathname)) {
      return Promise.resolve(new Response(
        JSON.stringify({ error: 'Beta sürümünde değişiklik kaydedilmez.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ));
    }
    return originalFetch(input, init);
  };
};
