# Production Blank-Screen Playbook

## Scope
Use this playbook when `harcama-takip-lake.vercel.app` deploys successfully but users see a blank page or app shell never mounts.

## Incident Reference (February 7, 2026)
- PR [#127](https://github.com/ustunfatih/HarcamaTakip/pull/127): proxy timeout config guard.
- PR [#128](https://github.com/ustunfatih/HarcamaTakip/pull/128): service worker + manifest + stale chunk recovery.
- PR [#129](https://github.com/ustunfatih/HarcamaTakip/pull/129): React `Activity` crash fix from chunk cycle.

## Typical Symptoms
- Blank page, no app UI.
- Console error similar to:
  - `Uncaught TypeError: Cannot set properties of undefined (setting 'Activity')`
- App loads in one browser/session but not another.
- Vercel build logs look healthy, but runtime fails.

## Root Cause Patterns We Hit
1. Service worker install failure due to missing `/manifest.json`:
   - SW install used `cache.addAll`, which is all-or-nothing.
   - If any asset (like `/manifest.json`) returned `404`, install failed and new SW did not activate.
2. Stale chunk startup failure:
   - Client requested old hashed JS/CSS chunks after deploy.
   - Missing chunks during startup caused blank-screen behavior.
3. Build chunk-cycle crash:
   - Manual Vite chunk split created runtime cycle between `vendor-react` and `vendor`.
   - React exports were undefined during module initialization (`Activity` crash).
4. Proxy timeout misconfiguration risk:
   - Invalid/non-positive `YNAB_PROXY_TIMEOUT_MS` could force immediate aborts and misleading `504`.

## Fast Triage Checklist
Run these checks in order:

1. Confirm deployment contains expected fixes:
```bash
git fetch origin
git log --oneline -n 5 origin/main
```

2. Verify runtime endpoints:
```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://harcama-takip-lake.vercel.app/
curl -sS -o /dev/null -w "%{http_code}\n" https://harcama-takip-lake.vercel.app/manifest.json
curl -sS -o /dev/null -w "%{http_code}\n" https://harcama-takip-lake.vercel.app/sw.js
curl -sS -o /dev/null -w "%{http_code}\n" https://harcama-takip-lake.vercel.app/api/ynab/budgets
```
Expected: all `200`.

3. Confirm live SW version includes recovery logic:
```bash
curl -sS https://harcama-takip-lake.vercel.app/sw.js | rg -n "CACHE_VERSION|buildReloadResponseForMissingScript|Skipping uncached asset"
```

4. Confirm all currently referenced assets resolve:
```bash
curl -sS https://harcama-takip-lake.vercel.app/ -o /tmp/live_root.html
rg -o 'href="/assets/[^"]+"|src="/assets/[^"]+"' /tmp/live_root.html | sed -E 's/^(href|src)="(.*)"$/\2/' | sort -u | while read -r p; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" "https://harcama-takip-lake.vercel.app${p}")
  echo "$code $p"
done
```
Expected: each asset is `200`.

## Client Recovery Script (for already-stuck browsers)
Ask affected users to run this once in DevTools Console:
```js
(async () => {
  if ('serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
  }
  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('harcama-takip-')).map((k) => caches.delete(k)));
  }
  try {
    localStorage.removeItem('app:startup-fatal-diagnostic');
    sessionStorage.removeItem('app:chunk-reload-attempt-count');
  } catch {}
  location.href = 'https://harcama-takip-lake.vercel.app/?recovered=' + Date.now();
})();
```

## Permanent Guardrails
1. Keep `manifest.json` in `public/` so `/manifest.json` is stable.
2. Keep SW install resilient:
   - Avoid all-or-nothing cache preloads for critical install paths.
3. Keep stale-asset recovery in SW for `404` script/style startup failures.
4. Avoid manual chunk strategies that split React runtime into cycle-prone chunks.
5. After every deploy, run smoke checks for:
   - `/`, `/manifest.json`, `/sw.js`, `/api/ynab/budgets`
   - all asset URLs referenced by live `index.html`

## Code Pointers
- Service worker: `public/sw.js`
- Manifest source: `public/manifest.json`
- Build chunk strategy: `vite.config.ts`
- Proxy timeout handling: `server/ynabProxy.js`
- Vercel rewrites/headers: `vercel.json`

## Postmortem Template (Quick Fill)
- Date/time:
- User-visible impact:
- First detected by:
- Primary root cause:
- Contributing causes:
- Fix PR(s):
- Verification evidence:
- Follow-up actions:
