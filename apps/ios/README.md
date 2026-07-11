# HarcamaTakip iOS

Native Expo sidecar for HarcamaTakip. This app lives under `apps/ios` so the existing Vite/PWA web app can keep shipping independently.

## Current Scope

- Native Expo app shell with Expo Router.
- First report and migration-plan tabs.
- Mock-backed report bootstrap hook shaped like the future authenticated mobile API.
- iOS app identity and URL scheme: `harcamatakip://`.
- Multi-user direction locked for a small invite-only group.
- The first mobile backend bootstrap can read live YNAB spending metrics when the server has `YNAB_ACCESS_TOKEN`.

## Run Locally

```bash
cd apps/ios
npm install
npm run ios
```

Use `npm start` if you want the Expo dev server without immediately opening a simulator.

## Migration Rule

Do not import browser-only web components into this app. Shared code should come from pure TypeScript modules only, with platform adapters for API, storage, haptics, PDF, sharing, analytics, and offline cache.

See [docs/IOS_ROADMAP.md](./docs/IOS_ROADMAP.md) for the phased plan.

## Current Data Seam

- `src/types/mobile.ts`: mobile session/report bootstrap contracts.
- `src/data/mock-report.ts`: local demo data for simulator work.
- `src/hooks/use-report-bootstrap.ts`: loading, refresh, and error state for the report tab.
- `src/api/mobile-api.ts`: future HTTP client for `/api/me` and `/api/mobile/report/bootstrap`.
- `src/auth/mobile-session-token.ts`: SecureStore-backed mobile bearer token storage.

The report tab uses the backend only when both conditions are true:

- `extra.apiBaseUrl` is configured in Expo config.
- A mobile bearer token exists in SecureStore.

Otherwise it falls back to local demo data so simulator design work remains available.

## Connect To The Local Backend

1. Start the web/backend server with a mobile user configured:

```bash
MOBILE_DEV_TOKEN=dev-token npm run start
```

For Vercel, add `MOBILE_DEV_TOKEN` under the **Production** environment and
redeploy afterward. Vercel environment variable changes only apply to new
deployments. The native app expects this exact token as a bearer token; it is
not the YNAB API key, `ACCESS_CODE`, or `SESSION_SECRET`.

2. For iOS Simulator, development builds default to `http://localhost:4173` when `extra.apiBaseUrl` is empty.
   Set `extra.apiBaseUrl` in `app.json` only when testing a device or remote backend.

3. Open the iOS app, go to `Ayarlar`, save `dev-token`, then return to `Rapor` and refresh.

Do not commit real mobile tokens. This temporary token entry flow is for simulator/device development until the proper invite/login flow exists.
