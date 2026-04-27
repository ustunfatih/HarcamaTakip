# Shared Core Notes

The web app currently mixes portable domain logic with browser runtime code. The iOS app should import or copy shared code only after each module has a clear platform boundary.

## First Candidates

- `types.ts`: shared YNAB/report contracts.
- `utils/reportBrief.ts`: report brief builder and comparison logic.
- `utils/forecasting/spendingForecast.ts`: forecasting logic.
- `utils/anomalies/detectAnomalies.ts`: anomaly detection.
- `utils/insights/generateInsights.ts`: insight generation.
- `utils/recommendations/generateRecommendations.ts`: recommendation generation.
- `utils/subscriptions/detectSubscriptions.ts`: subscription detection.

## Adapter Boundaries

Create interfaces before sharing code that needs platform behavior:

```ts
type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

type ApiClient = {
  get<T>(path: string, options?: { noCache?: boolean }): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
};

type ShareAdapter = {
  shareText(title: string, body: string): Promise<void>;
  shareFile(path: string): Promise<void>;
};
```

## Do Not Share Directly

- browser components using `div`, `className`, `document`, or `window`
- PWA install prompt and service worker code
- browser PDF blob/download code
- localStorage/sessionStorage wrappers without an adapter
- Recharts components
- Framer Motion components

## Near-Term Migration Shape

1. Add a pure `shared/report` folder at repo root or under `apps/ios/src/shared` for the first copied contracts.
2. Add tests around copied pure functions before using live API data.
3. Make the web app consume the shared modules only after parity tests exist.
4. Keep all native-specific adapters inside `apps/ios/src/platform`.
