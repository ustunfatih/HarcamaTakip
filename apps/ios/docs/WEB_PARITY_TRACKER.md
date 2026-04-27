# HarcamaTakip iOS Web Parity Tracker

This tracker lists the web app functionality that should eventually be replicated in the native Expo iOS app. Keep it updated as each iOS slice ships.

## Status Legend

- `Done`: implemented in the iOS app.
- `Partial`: visible or partly functional in iOS, but not at web parity.
- `Planned`: known requirement, not implemented yet.
- `Deferred`: intentionally postponed beyond the first native version.

## Tab Parity

| Web tab | iOS route | Status | Notes |
| --- | --- | --- | --- |
| Özet | `app/(tabs)/index.tsx` | Partial | Live metrics, cumulative comparison chart, weekly rhythm chart, and expandable category rows exist. Search, group toggle, health cards, and recap are still missing. |
| Gelecek | `app/(tabs)/gelecek.tsx` | Planned | Placeholder tab exists. Needs scheduled transactions, monthly projection chart, next-30-days list, recurring/one-time split. |
| Analiz | `app/(tabs)/analiz.tsx` | Planned | Placeholder tab exists. Needs forecasting, anomalies, subscriptions, merchant intelligence, recommendations, goals, and velocity. |
| Zeka | `app/(tabs)/zeka.tsx` | Planned | Placeholder tab exists. Needs AI summary, Q&A, category deep dive, anomaly commentary, and fallback summary. |
| Ayarlar | `app/(tabs)/settings.tsx` | Partial | Developer auth/config utility exists. Not part of the web report tabs, but kept visible during native development. |

## Özet Tab

| Feature | Web reference | iOS status | iOS notes / data needed |
| --- | --- | --- | --- |
| Report shell, live refresh, loading/error states | `components/ReportView.tsx` | Partial | Native refresh and error states exist through `useReportBootstrap`. |
| Main KPI cards | `components/QuickStatsCards.tsx`, `components/FinancialHealthCard.tsx` | Partial | Basic mobile metrics exist. Need full quick stats and health score parity. |
| Cumulative comparison chart | `components/MonthComparisonChart.tsx` | Partial | Mobile API exposes `comparison` and iOS renders a compact native cumulative comparison card. Still needs full web tooltip/area-chart parity. |
| Category/group distribution chart | `components/PieChartSection.tsx` | Planned | Needs category totals plus group totals. Native donut/bar visualization needed. |
| Category vs group toggle | `components/ReportView.tsx`, `components/GroupBreakdownCard.tsx` | Planned | Needs budget category group aggregation in mobile API. |
| Expandable category rows | `components/CategoryCard.tsx` | Partial | Category rows expand to payee totals in iOS. Still missing budget usage, trend badges, spend-share bars, and icons. |
| Payee totals inside category | `components/CategoryCard.tsx` | Partial | Top payees are exposed in `MobileReportBootstrap.categories[].payees`. |
| Load more categories | `components/ReportView.tsx` | Planned | Needed once the mobile payload exposes the full category list. |
| Day-of-week spending chart | `components/DayOfWeekChart.tsx` | Partial | Mobile API exposes `weekdayRhythm` and iOS renders tappable day bars with totals/counts. Still needs richer web hover/selection polish. |
| Search transactions/payees/categories | `components/TransactionSearch.tsx` | Planned | Needs searchable transaction index and category deep-link behavior. |
| Weekly recap | `components/WeeklyRecapCard.tsx` | Planned | Needs recap data from shared report logic or backend. |
| Report brief entry card | `components/ReportBriefSheet.tsx` | Planned | Depends on report brief payload and AI/PDF/share decisions. |

## Gelecek Tab

| Feature | Web reference | iOS status | iOS notes / data needed |
| --- | --- | --- | --- |
| Months-ahead selector | `components/GelecekTab.tsx` | Planned | 3/6/12 month segmented control. |
| Future payments total | `components/GelecekTab.tsx` | Planned | Needs expanded scheduled transactions. |
| Monthly future payments chart | `components/FuturePaymentsChart.tsx` | Planned | Needs monthly scheduled totals and category split. |
| Selected month detail | `components/FuturePaymentsChart.tsx` | Planned | Native sheet/detail view. |
| Next 30 days transaction list | `components/GelecekTab.tsx` | Planned | Needs upcoming scheduled transactions. |
| Recurring vs one-time split | `components/GelecekTab.tsx` | Planned | Needs `isRecurring` or equivalent classification. |

## Analiz Tab

| Feature | Web reference | iOS status | iOS notes / data needed |
| --- | --- | --- | --- |
| AI insight hero | `components/DeneyselTab.tsx` | Planned | Could be derived from existing category/report metrics. |
| Behavioral badges | `components/DeneyselTab.tsx` | Planned | Needs transaction-level analysis. |
| Spending forecast | `components/forecasting/ForecastChart.tsx`, `utils/forecasting/spendingForecast.ts` | Planned | Prefer shared pure logic or backend-produced payload. |
| Budget projection | `components/forecasting/BudgetProjection.tsx` | Planned | Needs budget and trend data. |
| Cash flow timeline | `components/cashflow/CashFlowTimeline.tsx` | Planned | Needs `cashFlowForecast`. |
| Net worth panel | `components/networth/NetWorthPanel.tsx` | Planned | Needs account/net worth data. |
| Budget vs actual | `components/budgets/BudgetVsActual.tsx` | Planned | Needs `budgetOverview`. |
| Subscriptions and bills | `components/subscriptions/BillsAndSubscriptionsCenter.tsx`, `utils/subscriptions/detectSubscriptions.ts` | Planned | Needs recurring item detection and scheduled payments. |
| Alerts and anomalies | `components/alerts/AlertsCenter.tsx`, `utils/anomalies/detectAnomalies.ts` | Planned | Needs anomaly detection output. |
| Merchant intelligence and rules | `components/merchant/MerchantIntelligence.tsx`, `utils/merchantRules.ts` | Planned | Needs native-safe storage adapter for merchant rules. |
| Recommendations | `components/recommendations/RecommendationsDashboard.tsx`, `utils/recommendations/generateRecommendations.ts` | Planned | Needs generated recommendation payload. |
| Goals | `components/goals/GoalsTracker.tsx` | Deferred | Requires native storage and product decision on goal editing. |
| Spending velocity | `components/SpendingVelocityMeter.tsx` | Planned | Needs period progress and current burn rate. |

## Zeka Tab

| Feature | Web reference | iOS status | iOS notes / data needed |
| --- | --- | --- | --- |
| Generated spending summary | `components/YapayZekaTab.tsx` | Planned | Should use server-backed AI rather than device API keys. |
| Recommendations | `components/YapayZekaTab.tsx` | Planned | Can share server or deterministic recommendation logic. |
| Anomaly commentary | `components/YapayZekaTab.tsx` | Planned | Needs trend/anomaly payload. |
| Category deep dive | `components/YapayZekaTab.tsx` | Planned | Needs full category transactions and payee totals. |
| Ask a question / Q&A | `components/YapayZekaTab.tsx` | Planned | Needs server endpoint with auth and rate limiting. |
| Copy/share AI text | `components/YapayZekaTab.tsx` | Planned | Native clipboard/share adapters. |
| Deterministic fallback | `components/ReportBriefSheet.tsx`, `utils/reportBrief.ts` | Planned | Required so AI surfaces never render empty. |

## Report Brief, PDF, And Sharing

| Feature | Web reference | iOS status | iOS notes / data needed |
| --- | --- | --- | --- |
| Report brief sheet | `components/ReportBriefSheet.tsx` | Planned | Native bottom sheet or full-screen modal. |
| Server AI summary | `api/reports/ai-summary.js` | Planned | Must stay server-side; no Gemini/Groq secrets in app. |
| PDF preview | `services/reportBriefPdf.ts` | Planned | Rebuild with native file/preview/share APIs. |
| PDF share | `services/reportBriefPdf.ts` | Planned | Use iOS share sheet. |

## Platform/Infrastructure Parity

| Feature | Web reference | iOS status | Notes |
| --- | --- | --- | --- |
| Mobile session token | `server/mobileAuth.js`, `apps/ios/src/auth/mobile-session-token.ts` | Partial | Temporary bearer-token flow exists. Needs production auth/invite model. |
| Backend bootstrap | `api/mobile/report/bootstrap.js` | Partial | Current payload is intentionally narrow. Expand per tracker. |
| Offline snapshot | `hooks/useReportData.ts`, `public/sw.js` | Planned | Native storage adapter needed; do not port service worker logic. |
| Haptics | `components/HapticButton.tsx` | Planned | Use `expo-haptics`. |
| Native charts | `recharts` web components | Planned | Need `react-native-svg` or another native chart solution. |
| Date/person/account filters | `components/LedgerFilterBar.tsx`, `components/FilterBottomSheet.tsx` | Planned | Needed before report parity is useful for multiple users/accounts. |
