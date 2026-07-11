# HarcamaTakip iOS (SwiftUI) — Web Parity Tracker

Tracks feature parity between the SwiftUI app (`apps/ios-native`) and the PWA's
mobile ledger layout (`components/report/mobile/`). Update statuses as slices
ship. The execution plan is `apps/ios-native/ROADMAP.md`.

## Status legend

- `Done` — at web parity in iOS.
- `Partial` — present but below web parity.
- `Planned` — required, not implemented.
- `Deferred` — intentionally postponed.

## Naming caution

The PWA and iOS tab labels do not line up one-to-one. Map carefully:

| iOS tab (RootView `AppTab`) | PWA tab id | PWA component |
| --- | --- | --- |
| Özet | `ana` | `MobileSummaryInsightsTab.tsx` (editorial narrative) |
| Rapor | `rapor` | `MobileOzetTab.tsx` (dense report: search, donut, categories) |
| Analiz | `analiz` | `MobileAnalizTab.tsx` + `MonthlyIntelligencePanel` |
| Plan | `plan` | `MobileGelecekTab.tsx` (future payments) |
| Zeka | `zeka` | `MobileZekaTab.tsx` (insights + AI Q&A) |

## Tab parity

| iOS tab | iOS file | Status | Notes |
| --- | --- | --- | --- |
| Özet | `SummaryView.swift` | Partial | Editorial header, metric chips, comparison chart, category rows, focus areas. Missing: YTD block, same-day movers, upcoming chip, budget-risk chip driven by real data. |
| Rapor | `SecondaryViews.swift` `ReportView` | Partial | Filter bar, comparison chart, flat category list. Missing: full expandable categories w/ payees + budget bars, donut chart, search, weekly recap, missing-payee flow, report brief card. |
| Analiz | `SecondaryViews.swift` `AnalysisView` | Planned | Weekday bars + placeholder cards only. Needs comparison hero, change drivers, per-person split, monthly intelligence. |
| Plan | `SecondaryViews.swift` `FutureView` | Planned | Placeholder. Needs future-months chart, month detail, next-30-days list, recurring split. |
| Zeka | `SecondaryViews.swift` `IntelligenceView` | Partial | Single-question AI box. Needs "how's it going" hero, 4 insight cards, Q&A history, copy/share, deterministic fallback. |

## Backend payload parity

| Field / capability | Backend source | Status | Notes |
| --- | --- | --- | --- |
| Metrics (3) | `server/mobileReportBootstrap.js` | Done | Monthly spend, daily avg, txn count. |
| Cumulative comparison | same | Done | Daily current vs fixed previous month. |
| Weekday rhythm | same | Done | 7-day totals/counts. |
| Categories (top 6, top-8 payees) | same | Partial | Capped at 6; no full list, no per-category budget target/previous. |
| Focus areas (3) | same | Done | |
| Full category list | — | Planned | Phase 1: remove `.slice(0,6)`, add share/previous/budget target. |
| Flat transaction list | — | Planned | Phase 1: powers search + payee drill-down. |
| YTD | — | Planned | Phase 1. |
| Movers (top 3 change) | — | Planned | Phase 1. |
| Upcoming / scheduled payments | — | Planned | Phase 1: 12-month projection + next-30-days. |
| Budget risk | — | Planned | Phase 1. |
| Weekly recap | — | Planned | Phase 1 (or client-side from transactions). |
| Monthly intelligence | — | Planned | Phase 1 (or client-side). |
| Family flags list | hardcoded in web `App.tsx` | Planned | Phase 1: move to `server/familyFlags.js`, return in payload. |
| Accounts list | — | Planned | Phase 1. |

## Platform / infra parity

| Capability | Status | Notes |
| --- | --- | --- |
| Mobile session token (Keychain) | Done | `KeychainStore.swift`, `server/mobileAuth.js`. |
| Offline snapshot | Done | SwiftData `CachedReportRecord` + offline pill. |
| Themes (6) | Done | `Theme.swift` mirrors PWA. |
| Person / date / account filters | Partial | Only "Tümü" + session user + this/prev month. Needs all 3 flags, preset list, custom range, account filter. |
| Pull-to-refresh | Planned | Add `.refreshable` per tab. |
| AI endpoint auth | Planned | Phase 0: `/api/ai/generate` currently unauthenticated. |
| Missing-payee write | Planned | Phase 3: `PUT /api/transactions/payee`. |

## Native-only (beyond the PWA) — Phase 9

| Feature | Status | Notes |
| --- | --- | --- |
| Face ID / Touch ID app lock | Done | Settings toggle; blur+biometric overlay; 1-min background grace. |
| Haptics | Done | Tab switch, refresh success. |
| Home Screen widget | Done | Small + medium; App Group snapshot written each sync. Device-verify placement. |
| Lock Screen widget | Done | Accessory rectangular + circular. Device-verify placement. |
| Background refresh + local notifications | Done | `BGAppRefreshTask` + local notifications (budget overrun / imminent payment). No APNs. Device-verify firing. |
| Native PDF share | Done | `ImageRenderer` → PDF → share sheet on Rapor. Unit-tested. |
| Siri App Shortcuts | Deferred | User opted out (2026-07-11). |
