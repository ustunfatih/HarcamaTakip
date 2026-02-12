# React Native Rewrite Plan

Last updated: 2026-02-12

## Goal
Rewrite the existing Vite + React web app (HarcamaTakip) as a cross-platform Expo React Native app, while keeping the Vercel-deployed web version intact.

## Architecture

- **Web app**: stays in the root (`components/`, `hooks/`, `services/`, `types.ts`, `utils.ts`, `index.html`, `vite.config.ts`) — deployed to Vercel
- **Mobile app**: lives in `mobile/` — Expo managed workflow with expo-router
- **Shared code**: business logic (types, services, utils, hooks) will be ported from root directories into `mobile/` with the same patterns

## Phases

### Phase 0: Branch setup and remove access code auth (DONE)
- Created branch `claude/react-native-rewrite-dtrhI`
- Removed the access code authentication gate from the web app
- Fixed Vercel build by excluding `mobile/` from root `tsconfig.json`

### Phase 1: Initialize Expo project (DONE)
- Initialized Expo project in `mobile/` with expo-router, TypeScript
- Installed dependencies: expo-router, react-native, etc.

### Phase 2: Port business logic (IN PROGRESS)
- Port TypeScript types from `/types.ts` → `mobile/types/ynab.ts`
- Port YNAB service from `/services/ynabService.ts` → `mobile/services/ynabService.ts`
- Port utility functions from `/utils.ts` and `/utils/**/*` → `mobile/utils/`
- Port React hooks from `/hooks/` → `mobile/hooks/`
- Create mobile storage abstraction layer (AsyncStorage/SecureStore wrapper)
- Ensure all imports use React Native compatible packages
- Remove web-specific dependencies (localStorage, PWA features, HTML generation)

### Phase 3: Build Config screen and Report tab
- Config screen: YNAB API token input, budget selection, flag filter, date range
- Report tab: Monthly summary with category spending breakdown, pie chart visualization
- Use `expo-router` tabs layout

### Phase 4: Build Gelecek (Future) tab
- Future expenses list with recurring/upcoming items
- Add/edit future expense form
- Category and date filtering

### Phase 5: Build Deneysel (Analysis) tab
- Advanced analytics: spending trends, category comparisons
- Charts using a React Native charting library (e.g., react-native-chart-kit or victory-native)
- Time period selection

### Phase 6: Polish
- Theme support (light/dark) using `useColorScheme`
- Haptic feedback on actions
- Share/export functionality
- Platform-specific adjustments (iOS safe areas, Android status bar, etc.)

## Key Files in Web App (source for porting)

| Web path | Purpose | Mobile target |
|---|---|---|
| `/types.ts` | YNAB API type definitions | `mobile/types/ynab.ts` |
| `/services/ynabService.ts` | YNAB API integration | `mobile/services/ynabService.ts` |
| `/services/htmlGenerator.ts` | HTML report generation | ❌ Skip (web-only) |
| `/hooks/useReportData.ts` | Main data fetching hook | `mobile/hooks/useReportData.ts` |
| `/hooks/useTransactionSearch.ts` | Transaction search logic | `mobile/hooks/useTransactionSearch.ts` |
| `/hooks/useServiceWorker.ts` | PWA service worker | ❌ Skip (PWA-only) |
| `/hooks/useIOSInstallPrompt.ts` | PWA install prompt | ❌ Skip (PWA-only) |
| `/utils.ts` | Core utilities (compression, diagnostics) | `mobile/utils/index.ts` (adapt localStorage) |
| `/utils/merchantRules.ts` | Merchant categorization | `mobile/utils/merchantRules.ts` |
| `/utils/anomalies/` | Spending anomaly detection | `mobile/utils/anomalies/` |
| `/utils/forecasting/` | Future spending predictions | `mobile/utils/forecasting/` |
| `/components/ReportView.tsx` | Main report display | 🔄 Rebuild with React Native components |
| `/components/ReportConfig.tsx` | Configuration UI | 🔄 Rebuild with React Native components |
| `/components/GelecekTab.tsx` | Future expenses tab | 🔄 Rebuild with React Native components |
| `/components/DeneyselTab.tsx` | Analysis tab | 🔄 Rebuild with React Native components |

## Notes
- The root `tsconfig.json` excludes `mobile/` so the Vite/Vercel build is not affected
- The mobile app has its own `package.json` and `node_modules` in `mobile/`
- YNAB API token will be stored securely using `expo-secure-store` (not AsyncStorage)
- The web app uses server-side proxy (`/api/ynab`) but mobile will call YNAB API directly
- Chart library will change from `recharts` (web) to `react-native-chart-kit` or `victory-native` (mobile)
- localStorage calls must be replaced with AsyncStorage/SecureStore wrappers
