# HarcamaTakip iOS (SwiftUI) — Web Parity Tracker

Tracks feature parity between the SwiftUI app (`apps/ios-native`) and the PWA's
mobile ledger layout (`components/report/mobile/`). Update statuses as slices
ship. The execution plan is `apps/ios-native/ROADMAP.md`; the gap analysis
behind the current statuses is `apps/ios-native/REDESIGN-PLAN.md`.

**Last audited: 2026-07-28 against `origin/main` @ `e235873`.** Statuses below
are measured against the *current* "Ledger" web design, not the design that
Phases 0–11 targeted — so several rows that read `Done` in July moved back to
`Partial` when the web was rewritten. That is the web moving, not iOS
regressing.

## Status legend

- `Done` — at web parity in iOS.
- `Partial` — present but below web parity.
- `Planned` — required, not implemented.
- `Deferred` — intentionally postponed.
- `Native+` — iOS exceeds the web here; no parity work needed.

## Naming caution

The PWA and iOS tab labels do not line up one-to-one, **and the web renamed
three of them on 2026-07-26.** The internal ids are unchanged on both sides —
only the labels moved. Map carefully:

| iOS tab (`AppTab`) | iOS label (current) | Web label (current) | Web tab id | PWA component |
| --- | --- | --- | --- | --- |
| `.summary` | Özet | Özet · "Durumumuz nasıl?" | `ana` | `MobileSummaryInsightsTab.tsx` (editorial narrative) |
| `.report` | Rapor | Rapor · "Para nereye gitti?" | `rapor` | `MobileOzetTab.tsx` (dense report: search, donut, categories) |
| `.analysis` | Nabız | **Nabız** · "Ne değişti?" | `analiz` | `MobileAnalizTab.tsx` + `MobilePulseCards` + `MonthlyIntelligencePanel` |
| `.future` | Gelecek | **Gelecek** · "Sırada ne var?" | `plan` | `MobileGelecekTab.tsx` (future payments) |
| `.intelligence` | Asistan | **Asistan** · "Bana açıkla" | `zeka` | `MobileZekaTab.tsx` (insights + AI Q&A) |

All labels match the web as of Phase 14.1; the ids are pinned by a test.

## Tab parity

| iOS tab | iOS file | Status | Gap vs. current web |
| --- | --- | --- | --- |
| Özet | `SummaryView.swift` | Partial | Has narrative, editorial rows, movers, upcoming chip, YTD, budget risk. Missing: `display-xl` month glyph, tone-segmented narrative, icon chips, **budget-pace card**, comparison area chart, **12-month year-over-year bars**, two-up tiles, movers→Nabız CTA. |
| Rapor | `ReportView.swift` | Partial | Has search, missing-payee flow, cumulative card, donut, expandable categories + payees + budget bars, weekly recap, PDF share. Missing: category icons + muted palette, `B` / `AŞTI` badges, trend %, **top-payees card**, **full-screen category detail**, report brief entry card, top-3 prose line. |
| Nabız | `AnalysisView.swift` | Partial | Has comparison hero, change drivers, weekday rhythm, person split. Missing: **4 pulse cards** and **monthly intelligence panel** (both blocked on payload — see below), pulse lead sentence, weekend-accented bars + average, stacked bar + initial avatars. |
| Gelecek | `PlanView.swift` | Partial | Has months chart, month detail, next-30 list, empty state. Missing: 14-day hero, Sabit/Değişken/Tahmin tiles, narrative lead, grouped calendar w/ day badges + status text, bar value labels. |
| Asistan | `IntelligenceView.swift` | Partial | Closest of the five. Has hero, 4 insight cards, Q&A history, copy/share, deterministic fallback. Missing: chat-bubble presentation, sticky composer, suggestion chips. |

## Design system parity

| Capability | Status | Notes |
| --- | --- | --- |
| Theme families | Done | 8 families × light/dark, ported verbatim from `utils/themes.ts`. The face is chosen by the system trait, not an in-app toggle. |
| Semantic color tokens | Done | All 12 tokens on `ThemePalette`; no hardcoded colors remain outside `Theme.swift`. |
| `sheetBackground` workaround | Done | Deleted along with its two companion text colors; call sites use `surface` / `ink1` / `ink3`. |
| Per-theme fonts | Done | 20 families / 57 static TTFs bundled (3.36 MB), built by `Tools/build-fonts.py`. Turkish coverage is asserted per face in the test suite. |
| Type scale | Partial | `display-xl` / `display-l` / `label-caps` defined in `Typography.swift` and live in `SummaryView` + `ReportSectionHeader`; remaining views adopt it as they are rebuilt in Phases 15–16. |
| Motion vocabulary | Partial | Defined in `Motion.swift` with Reduce Motion gating; wired into views in Phases 15–16. |
| Shared header + filter row | Done | `LedgerScreen` owns title/subtitle/actions and pins the filter bar; the five duplicated per-tab headers are gone. Inline title rather than large-title collapse — see the ROADMAP note. |
| Theme picker on main surface | Done | Sheet with 8 cards, each in its own palette and title face. No light/dark toggle by design — the face follows the system. |
| Tab bar | Native+ | The web has a custom bar with a sliding accent pill; iOS uses the native Liquid Glass bar, which **minimises to a floating pill on scroll** (`.tabBarMinimizeBehavior`). Deliberate divergence — decision 1. |
| Date presets | Done | All six web presets. Only `thisMonth`/`prevMonth` are server-resolved; the rest are computed on-device and sent as an explicit range. |
| Swipe between tabs | Done | Fixed 2026-07-28 — system edge gutters are now excluded rather than required; acceptance matches the web (>450pt/s or >80pt). |
| Search case folding | Native+ | Fixed 2026-07-28 — locale-independent case *and* diacritic folding, so "ulasim" finds "Ulaşım". The web still folds with invariant `.toLowerCase()` and misses Turkish uppercase; port back. |

## Backend payload parity

| Field / capability | Backend source | Status | Notes |
| --- | --- | --- | --- |
Schema is at **v3**.

| Field / capability | Backend source | Status | Notes |
| --- | --- | --- | --- |
| Metrics (3) | `server/mobileReportBootstrap.js` | Done | Monthly spend, daily avg, txn count. |
| Cumulative comparison | same | Done | Daily current vs fixed previous month. |
| Weekday rhythm | same | Done | 7-day totals/counts. |
| Full category list | same | Done | Share %, previous amount, prorated budget target, top-8 payees. Phase 1.3. |
| Focus areas (3) | same | Done | |
| Flat transaction list | same | Done | Powers search + payee drill-down. Phase 1.4. |
| YTD (totals) | same | Done | `buildYtd`. Phase 1.4. |
| YTD monthly series | `server/mobileReportBootstrap.js` | Done | Phase 13.2. Buckets the two-year fetch `buildYtd` already performs. |
| Movers (top 3 change) | same | Done | Phase 1.4. |
| Upcoming / scheduled payments | same | Done | 12-month projection + next-30-days. Phase 1.4. |
| Budget risk | same | Done | Phase 1.4. |
| Budget pace | same | Done | Phase 13.3a. Computed server-side; the web derives it client-side from `useEffectiveBudget`. |
| Weekly recap | client-side | Done | Computed on-device from `transactions`. |
| Monthly intelligence | `utils/monthlyIntelligence.ts` via server import | Done | Phase 13.1. Server imports the web's TS module directly, so there is one implementation. Degrades to `null` if a bundler misses it, rather than failing the endpoint. |
| Report brief | `utils/reportBrief.ts` via server import | Done | Phase 13.3c. Note `server/reports/reportBrief.js` is a different, older shape for the weekly email — not interchangeable. |
| Historical monthly average | `server/mobileReportBootstrap.js` | Done | Phase 13.3b. Excludes the running month. |
| Family flags list | `server/familyFlags.js` | Done | Phase 1.1. |
| Accounts list | same | Done | Phase 1.2. |
| Person split | same | Done | Server-side flag matching. Phase 5. |
| Category `trendPct` | — | Planned | Derivable on-device from `previousAmountValue`; no backend change needed. |
| Category color | — | Planned | Assign from a bundled Swift muted palette by index (web uses index-based `MUTED_PALETTE`) — fewer bytes than shipping it in the payload. |

## Platform / infra parity

| Capability | Status | Notes |
| --- | --- | --- |
| Mobile session token (Keychain) | Done | `KeychainStore.swift`, `server/mobileAuth.js`. |
| Offline snapshot | Done | SwiftData `CachedReportRecord` + offline pill. |
| Themes | Partial | 6 iOS themes vs. 8 web families, single face each. See "Design system parity" above. Phase 12. |
| Person / date / account filters | Done | All payload flags, account menu, preset list, custom range. Phase 8.1–8.2. |
| Pull-to-refresh | Done | `.refreshable` on Özet/Rapor/Nabız/Gelecek. Phase 8.4. |
| AI endpoint auth | Done | `/api/ai/generate` accepts web cookie or mobile bearer; 401 otherwise. Phase 0.3. |
| Missing-payee write | Done | `PUT /api/transactions/payee`, endpoint secured. Phase 3.7. |

## Native-only (beyond the PWA)

Shipped in Phase 9:

| Feature | Status | Notes |
| --- | --- | --- |
| Face ID / Touch ID app lock | Native+ | Settings toggle; blur+biometric overlay; 1-min background grace. |
| Haptics | Native+ | Tab switch, refresh success. |
| Home Screen widget | Native+ | Small + medium; App Group snapshot written each sync. Device-verify placement. |
| Lock Screen widget | Native+ | Accessory rectangular + circular. Device-verify placement. |
| Background refresh + local notifications | Native+ | `BGAppRefreshTask` + local notifications (budget overrun / imminent payment). No APNs. Device-verify firing. |
| Native PDF share | Native+ | `ImageRenderer` → PDF → share sheet on Rapor. Unit-tested. |
| Siri App Shortcuts | Deferred | User opted out (2026-07-11). |

Proposed for Phase 17 — full rationale in `REDESIGN-PLAN.md` §7:

| Feature | Status | Notes |
| --- | --- | --- |
| Liquid Glass: container morph | Planned | `GlassEffectContainer` + `glassEffectID` — category row morphs into its detail screen. Today `.glassEffect` is used only as a card background. Strongest "not a website" signal available. |
| Liquid Glass: minimizing tab bar | Planned | `.tabBarMinimizeBehavior(.onScrollDown)`. One modifier; the web fakes the inverse with its compacting header. |
| Liquid Glass: search tab role, scroll-edge effect, interactive chips | Planned | |
| On-device AI (Foundation Models) | Planned — **decision needed** | Offline, free, private Q&A for Asistan. For a family finance app this is a category difference, not a nice-to-have. |
| Numeric text transitions | Planned | `.contentTransition(.numericText())` — true per-digit odometer. Strictly better than the web's `useCountUp`, and less code. |
| Live Activity / Dynamic Island | Planned | Countdown to a large upcoming payment. `upcoming` payload already has the data. Impossible on web. |
| Control Center control, interactive widgets, StandBy, Watch app | Planned | |
| VoiceOver Audio Graphs | Planned | `.accessibilityChartDescriptor` — charts become audible. No web equivalent exists. |
| `.privacySensitive()` redaction | Planned | Amounts blur in the app switcher; complements the Face ID lock. |
| iPad `NavigationSplitView` | Planned | Same codebase, real tablet layout. |
| Receipt scanning (VisionKit) | Planned | |
| FinanceKit | Not applicable | Apple Card/Cash only, needs a special entitlement, data comes from YNAB. |
