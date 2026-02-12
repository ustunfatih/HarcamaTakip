# React Native Rewrite Plan

Last updated: 2026-02-12

## Goal
Rewrite the existing Vite + React web app (HarcamaTakip) as a cross-platform Expo React Native app, while keeping the Vercel-deployed web version intact.

## Architecture

- **Web app**: stays in the root (`src/`, `index.html`, `vite.config.ts`) — deployed to Vercel
- **Mobile app**: lives in `mobile/` — Expo managed workflow with expo-router
- **Shared code**: business logic (types, services, utils, hooks) will be ported into `mobile/` with the same patterns

## Phases

### Phase 0: Branch setup and remove access code auth (DONE)
- Created branch `claude/react-native-rewrite-dtrhI`
- Removed the access code authentication gate from the web app
- Fixed Vercel build by excluding `mobile/` from root `tsconfig.json`

### Phase 1: Initialize Expo project (DONE)
- Initialized Expo project in `mobile/` with expo-router, TypeScript
- Installed dependencies: expo-router, react-native, etc.

### Phase 2: Port business logic
- Port TypeScript types from `src/types/` → `mobile/types/`
- Port Supabase client and services from `src/services/` → `mobile/services/`
- Port utility functions from `src/utils/` → `mobile/utils/`
- Port React hooks from `src/hooks/` → `mobile/hooks/`
- Ensure all imports use React Native compatible packages

### Phase 3: Build Config screen and Ana (Summary) tab
- Config screen: Supabase URL/key input, currency selection, language toggle
- Ana tab: Monthly summary with income/expense totals, category breakdown chart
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

| Web path | Purpose |
|---|---|
| `src/types/expense.ts` | Core data types |
| `src/services/supabase.ts` | Supabase client setup |
| `src/services/expenseService.ts` | CRUD operations |
| `src/hooks/useExpenses.ts` | Data fetching hooks |
| `src/hooks/useLanguage.ts` | i18n hook |
| `src/utils/calculations.ts` | Financial calculations |
| `src/utils/currency.ts` | Currency formatting |
| `src/components/Summary/` | Summary tab components |
| `src/components/Future/` | Future tab components |
| `src/components/Analysis/` | Analysis tab components |
| `src/components/Config/` | Config screen components |

## Notes
- The root `tsconfig.json` excludes `mobile/` so the Vite/Vercel build is not affected
- The mobile app has its own `package.json` and `node_modules` in `mobile/`
- Supabase connection details will be configured at runtime in the mobile app (no hardcoded env vars)
