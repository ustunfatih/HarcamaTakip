# HarcamaTakip iOS Roadmap

## Decisions

- Platform: Native Expo, not a WebView wrapper.
- Location: `apps/ios`, isolated from the existing web app.
- Users: small multi-user setup, expected around 3 users.
- First parity target: core report flow before AI/PDF/share/offline polish.
- Design: native iOS-feeling React Native screens that preserve HarcamaTakip hierarchy and behavior.

## Phase 1: Expo Foundation

- Keep the generated Expo app under `apps/ios`.
- Configure identity, scheme, bundle identifier, and EAS profiles.
- Replace starter tabs with HarcamaTakip report and plan surfaces.
- Keep sample data local until mobile auth is available.
- Use `src/hooks/use-report-bootstrap.ts` as the first swap point from mock data to authenticated backend data.
- Store the mobile bearer token in SecureStore; do not hardcode it into committed Expo config.

## Phase 2: Shared Core

Extract or copy only platform-neutral code:

- `types.ts` data contracts.
- `utils/reportBrief.ts` report brief construction.
- forecasting, anomaly, recommendation, subscription detection calculators.
- pure merchant rule matching.
- small stateless money/date formatting helpers.

Avoid direct imports from browser-heavy modules:

- `App.tsx`
- `components/*`
- `hooks/useServiceWorker.ts`
- browser storage wrappers
- `services/reportBriefPdf.ts`
- `utils.ts` DOM download helpers
- `utils/themes.ts` DOM meta/theme mutation

## Phase 3: Backend And Auth

The native app must not receive `YNAB_ACCESS_TOKEN`, `GEMINI_API_KEY`, or `GROQ_API_KEY`.

Minimum backend contract:

- `GET /api/me`: added as a mobile-only authenticated route.
- `GET /api/mobile/report/bootstrap`: added as a mobile-only authenticated bootstrap route.
- authenticated `/api/ynab/*` proxy calls
- per-user default budget/account/role metadata
- invite-only user provisioning for the initial 3-user group

Important migration guardrail:

- Add mobile-specific routes beside the current web flow first.
- Do not require auth on the existing `/api/ynab` route until the web app is intentionally migrated.
- Keep cron/report delivery auth separate from mobile user sessions.

Recommended session shape:

```ts
type MobileSession = {
  userId: string;
  displayName: string;
  tenantKey: string;
  defaultBudgetId?: string;
  roles: Array<'owner' | 'viewer'>;
};
```

## Phase 4: Native Report Flow

Rebuild, do not WebView, these surfaces:

- budget/account/person filter
- report loading and retry states
- report overview
- category breakdown
- future payments
- experimental insights
- AI summary sheet
- settings/profile

Use Expo Router screens and local state first. Introduce server state only after the auth contract is real.

## Phase 5: Native Platform Adapters

- Storage: AsyncStorage or SQLite for report snapshots.
- Auth token storage: SecureStore is in place for the temporary mobile bearer-token flow.
- Haptics: `expo-haptics`.
- Sharing: native share sheet.
- PDF: native file generation and preview/share flow.
- Offline: local snapshot and explicit stale-data labels.
- Updates: Expo/EAS update flow, not service workers.

## Phase 6: iOS System Surfaces

App Intents should wait until the native report flow is stable. First useful intents:

- open latest report
- open report for selected budget
- refresh report

Keep the entity surface small: user, budget, report destination.

## Verification Checklist

- Expo TypeScript check passes.
- Expo lint passes.
- iOS simulator launches.
- Report shell renders on small and large iPhones.
- Authenticated API calls never expose backend secrets.
- Offline snapshot opens without network.
- PDF preview/share works through native files.
- AI summary always shows either provider output or deterministic fallback.
