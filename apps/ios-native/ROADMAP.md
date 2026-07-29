# HarcamaTakip iOS Native App — PWA Parity Roadmap

Last updated: 2026-07-28. This document is the single source of truth for iOS work.
It is written so that any agent (or human) can pick up any phase without prior
conversation context. Read the whole "Ground rules" and "Architecture reference"
sections before touching code.

> **Phases 0–11 brought the app to parity with the *previous* web design.**
> The PWA's mobile layer was then largely rewritten toward the "Ledger"
> prototype (8 themes, new type scale, renamed tabs, new cards). Phases 12–18
> close that second gap. The full audit, the per-tab element tables, the backend
> payload additions and the native-only opportunities live in
> **[`REDESIGN-PLAN.md`](./REDESIGN-PLAN.md)** — read it before starting any
> phase from 12 on.

---

## 0. LIVE PROGRESS TRACKER

Update this as you complete each step. `[x]` = done, `[~]` = in progress, `[ ]` = todo.
Keep the per-step detail inside each phase; this is the at-a-glance index.

- [x] **Phase 0** — Housekeeping & security (retire Expo, PARITY.md, secure AI endpoint)
  - [x] 0.1 Retire Expo app (`apps/ios`)
  - [x] 0.2 Create `apps/ios-native/PARITY.md`
  - [x] 0.3 Secure `/api/ai/generate` (accepts web cookie OR mobile bearer; 401 otherwise; smoke-tested)
  - [x] 0.4 Document Rapor/Özet naming in PARITY.md
- [x] **Phase 1** — Backend: bootstrap payload schema v2
  - [x] 1.1 `server/familyFlags.js`, `server/budgets/effectiveBudget.js`, `server/reports/scheduledPayments.js`
  - [x] 1.2 `fetchAccounts` + `fetchScheduledTransactions` in `reportData.js`
  - [x] 1.3 Full categories (share%, previous, prorated budget target, payee counts)
  - [x] 1.4 `transactions`, `ytd`, `movers`, `upcoming`, `budgetRisk`, `flags`, `accounts`
  - [x] 1.5 Schema version → 2; `bootstrap-v2.json` fixture; `npm run test:mobile` (10 checks pass)
  - Note: weeklyRecap + monthlyIntelligence computed client-side on iOS (transactions now in payload), not added as server fields.
- [x] **Phase 2** — iOS models + store for v2
  - [x] 2.1 v2 Codable structs in `Models.swift` (all optional; numeric fields now actually decode)
  - [x] 2.2 `DemoData` extended with all v2 fields
  - [x] 2.3 Derived helpers (search/filter) on `MobileReportBootstrap` + `AppStore` delegates
  - [x] 2.4 Swift tests: v2 fixture decode, v1 back-compat, search — 8/8 pass on iPhone 17 Pro sim
- [x] **Phase 3** — Rapor tab parity
  - [x] 3.1 Full expandable category list + "show all" toggle
  - [x] 3.2 Per-category budget usage bar (red when >100%)
  - [x] 3.3 Category donut (Swift Charts SectorMark + legend)
  - [x] 3.4 Cumulative comparison card (delta headline + totals)
  - [x] 3.5 Search (categories/transactions) with scroll-to-category
  - [x] 3.6 Weekly recap card (computed from transactions)
  - [x] 3.7 Missing-payee flow (nudge + sheet + `PUT /api/transactions/payee`, endpoint secured)
  - Verified: builds, 8/8 tests, rendered in iPhone 17 Pro sim via `-uiPreview -tab rapor`.
  - Dev affordance added: `AppStore` DEBUG `-uiPreview` seeds DemoData; `-tab <id>` picks initial tab (Release-excluded).
- [x] **Phase 4** — Özet (Ana) tab parity
  - [x] Hero narrative uses real period delta; YTD block (ytd); movers section; upcoming chip; budget-risk chip. Reuses CumulativeComparisonCard. Verified in sim.
- [x] **Phase 5** — Analiz tab parity
  - [x] Comparison hero, change drivers (movers), tappable weekday rhythm, cumulative card, per-person split.
  - [x] Backend: added `personSplit` (server-side flag matching via `matchesTransactionFlag`). Verified in sim.
  - Monthly intelligence panel: deferred (client-derived on web; revisit if wanted).
- [x] **Phase 6** — Plan tab parity
  - [x] Months bar chart (tap to select), header stats, next-30-days list w/ recurring badges, empty state. New `PlanView.swift`. Verified in sim.
- [x] **Phase 7** — Zeka tab parity
  - [x] "Bu ay nasıl gidiyor?" hero (KAZANÇ/AŞIM/TAHMİN), 4 insight cards, Q&A history + copy/share, deterministic fallback, in-flight lock, 20-cap. New `IntelligenceView.swift`. Verified in sim.
- [x] **Phase 8** — Shell: filters, settings, offline polish
  - [x] 8.1 Person filter shows all payload flags; account filter menu (`ReportFilterBar.swift`)
  - [x] 8.2 Custom date-range sheet (two DatePickers → start/end; store `applyCustomRange`)
  - [x] 8.4 Pull-to-refresh on Özet/Rapor/Analiz/Plan
  - [x] 8.5 Settings: schema version, last sync, "Bağlantıyı test et" row
  - [x] 8.6 Offline: tabs read `store.report` (cache-backed); offline pill unchanged — verified by construction. Verified in sim (Tümü/Barış/Şengül/Fatih + Bu ay + Tüm hesaplar chips).
- [x] **Phase 9** — Native extras (Face ID, haptics, widget, background refresh, PDF share, Lock Screen widget)
  - [x] Face ID/Touch ID app lock (Settings toggle, blur+biometric overlay, 1-min background grace) — `LockView`, `AppStore.unlock()`
  - [x] Haptics (`Haptics.swift`; tab switch, refresh success)
  - [x] Home Screen widget (small + medium) + Lock Screen widget (rectangular + circular) — new `HarcamaTakipWidget` extension, App Group `group.com.ustunfatih.harcamatakip`, `WidgetSnapshot` written after each sync
  - [x] Background refresh (`BGAppRefreshTask`) + LOCAL notifications for budget overrun / imminent payments (no APNs) — Settings toggle requests permission
  - [x] Native PDF share (ImageRenderer→PDF→share sheet) on Rapor toolbar
  - [x] project.yml: widget target, entitlements, App Group, NSFaceIDUsageDescription, UIBackgroundModes, BGTaskSchedulerPermittedIdentifiers, versioning
  - Verified: builds clean, 11/11 tests (incl. real PDF render + widget snapshot round-trip), app launches with custom Info.plist, `.appex` embedded.
  - Device-verification pending (can't automate in sim): biometric prompt, widget on Home/Lock Screen, BGTask firing, notification delivery. Test on your iPhone / TestFlight.
- [~] **Phase 10** — TestFlight for 3 users (code/config prepared; rest needs your Apple account)
  - [x] Versioning (`MARKETING_VERSION 1.0.0`, `CURRENT_PROJECT_VERSION 1`) in project.yml
  - [x] 1024 marketing icon alpha stripped (App Store Connect requirement)
  - [x] Bundle IDs set (app `com.ustunfatih.harcamatakip`, widget `.widget`)
  - [ ] YOU: Apple Developer membership + App Store Connect app record
  - [ ] YOU: set `MOBILE_USERS_JSON` on Vercel with 3 tokens (see Phase 10 step 5); remove `MOBILE_DEV_TOKEN`
  - [ ] YOU: Xcode → Archive → Distribute → TestFlight (internal testing, no review wait)
- [~] **Phase 11** — Final QA sweep (automatable parts done)
  - [x] Dark theme (ink) sweep — found & fixed a real contrast bug (content on white `sheetBackground` cards was using system-adaptive text → invisible in dark mode; now uses `sheetTextPrimary/Secondary`). Fixed across Zeka/Özet/Rapor/Plan/filter bar.
  - [x] Dynamic Type at accessibility-XL — no clipping/overlap (wraps + `minimumScaleFactor`).
  - [x] Build clean; backend 10 checks + iOS 11 tests green.
  - [ ] YOU (device): VoiceOver pass (labels added throughout), smallest/largest hardware, token-revocation recovery, biometric/widget/notification behaviors.

### Ledger-generation parity (audit 2026-07-28 — details in `REDESIGN-PLAN.md`)

- [x] **Phase 12** — Design system foundation (blocks 14/15/16) — *done 2026-07-28*
  - [x] 12.1 Rewrote `Theme.swift`: 8 families × light/dark, 12 semantic tokens, face chosen by `colorScheme`
  - [x] 12.2 All 16 palettes ported verbatim from `utils/themes.ts`; 29 legacy ids map forward
  - [x] 12.3 Deleted `sheetBackground`/`sheetTextPrimary`/`sheetTextSecondary` and every inline RGB literal; all call sites on tokens
  - [x] 12.4 Typography: per-theme title/body/mono trio + `display-xl` / `display-l` / `label-caps`, Dynamic Type aware via `relativeTo:`
  - [x] 12.4a Font pipeline: `Tools/build-fonts.py` merges the web's latin + latin-ext woff2 subsets into 57 static TTFs (3.36 MB, 20 families). **Neither subset renders Turkish alone** — latin has ç/ö/ü/ı, latin-ext has ş/ğ/İ — so the merge is mandatory, not an optimisation. Variable subsets are instanced to static weights first (the merger cannot handle VarStore) and renamed so each face gets a unique PostScript name.
  - [x] 12.5 Motion vocabulary in `Motion.swift`: rise, bar-in, width-in, line-draw, pace pulse, capped stagger, and `.contentTransition(.numericText())` counters, all gated on Reduce Motion
  - Verified: 25/25 iOS tests, 10/10 backend checks, build clean. Screenshotted Kağıt (light), Mürekkep (dark), Elektrik (light) in the simulator — palettes, both faces, and all three font roles render, Turkish glyphs intact.
  - ⚠️ Carried into Phase 15/16: `Motion`'s `ledgerRise` / `CountingMoney` are staged but not yet wired into views, and only `SummaryView` + `ReportSectionHeader` use the type scale so far. The rest of the views take it as they are rebuilt — applying it to markup that Phase 15/16 replaces would be wasted work.
- [x] **Phase 13** — Backend bootstrap schema v3 (blocks 15/16) — *done 2026-07-28*
  - [x] 13.1 `monthlyIntelligence` in the payload — un-defers Phase 5's deferral
  - [x] 13.2 `ytd.monthlySeries` for the year-over-year bars — buckets the two-year fetch `buildYtd` already performs, so no extra YNAB call
  - [x] 13.3a `budgetPace` (spent/total/used%/pace%/daysLeft/dailyAllowance, clamped when the range is wholly past or future)
  - [x] 13.3b `historicalMonthlyAverage` (trailing full months; the running month is excluded so it does not drag the average down)
  - [x] 13.3c `reportBrief`
  - [x] 13.4 `MOBILE_SCHEMA_VERSION` → 3, `bootstrap-v3.json` fixture, v2 fixture retained and still decoding, all new Swift fields optional
  - Verified: 22/22 backend checks, 31/31 iOS tests, web `tsc` + `vite build` clean.

#### Option A, taken with a safety net (decision 2026-07-28)

`monthlyIntelligence` and `reportBrief` are built by the web's TypeScript —
`utils/monthlyIntelligence.ts` and `utils/reportBrief.ts` — and the server now
**imports those modules directly**. Node strips the types natively; both modules
are pure with type-only imports. One implementation, no second copy to drift.

Note `server/reports/reportBrief.js` is *not* the same thing and must not be
used here: it is an older shape feeding the weekly HTML email and lacks
`selectedRangeSummary.periodLabel` / `fixedWeeklyComparison.summaryText`, so it
would silently produce a different brief.

The risk was that a serverless bundler might not trace a `.ts` specifier from a
`.js` entry, leaving the files out of the deployment. That is handled rather
than hoped away: `loadSharedBuilders()` imports lazily inside a `catch`, so a
trace miss logs once and omits two **optional** fields. The app then loses the
intelligence panel and the brief card but keeps every metric, category, chart
and scheduled payment. A silent production outage becomes a visible, partial
degradation.

**Confirm after the next deploy** — if `monthlyIntelligence` comes back `null`
against real data, the tracer missed the files and Phase 13.1/13.3c need
option B (port to `server/reports/*.js`):

```bash
curl -s -H "Authorization: Bearer $MOBILE_TOKEN" \
  https://butce.ustunfatih.com/api/mobile/v1/report/bootstrap \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print('schema', d.get('schemaVersion')); print('intelligence', 'OK' if d.get('monthlyIntelligence') else 'MISSING'); print('brief', 'OK' if d.get('reportBrief') else 'MISSING')"
```

`fetchAccounts` now also returns balances (`balance`, `clearedBalance`,
`unclearedBalance`, `type`, `onBudget`); the intelligence `accountHealth`
section needs them, and id+name alone only served the account filter.

- [x] **Phase 14** — Shell (needs 12) — *done 2026-07-28*
  - [x] 14.1 Tabs renamed → Özet / Rapor / **Nabız** / **Gelecek** / **Asistan**, each with the web's subtitle and an SF Symbol matched to its Lucide icon. The ids stay `ana|rapor|analiz|plan|zeka` and are now exposed as `AppTab.webId`, pinned by a test.
  - [x] 14.2 Shared chrome in `LedgerShell.swift`: `LedgerScreen` owns the title, subtitle, refresh, theme and settings actions, and pins the filter bar in a `safeAreaBar`. The five per-tab headers that duplicated this are gone.
  - [x] 14.3 Theme sheet: 8 cards, each rendered in **its own palette and its own title face** — the reason the fonts are bundled rather than substituted. No light/dark toggle (decision 2); a footnote says the face follows the device.
  - [x] 14.4 `.preferredColorScheme` dropped in Phase 12; the face resolves from `\.colorScheme`. Verified in the simulator: the same theme renders its light and dark faces as the system flips.
  - [x] 14.5 Fix swipe-between-tabs: exclude the system edge gutters, velocity-aware acceptance
  - [x] 14.6 **Native minimizing Liquid Glass tab bar** (`.tabBarMinimizeBehavior(.onScrollDown)`) via the iOS 26 `Tab` API — the bar shrinks to a floating pill as content scrolls. This is decision 1 paying off: it is unavailable on the web, and a pixel-copied web tab bar would have forfeited it.
  - [x] 14.7 Filter row now offers all six web date presets. The endpoint only resolves `thisMonth`/`prevMonth`; the rest are computed on-device and sent as an explicit range, which it already accepts — so no schema change. `ekstre` walks back a month when the statement cut has not come round yet.
  - Verified: 36/36 iOS tests, 22/22 backend checks. Screenshotted the renamed bar, the shared header, and the theme sheet.

  ⚠️ **Large-title mode renders an empty bar in this SDK.** The plan expected
  `.navigationTitle` + large display mode to be the native answer to the web's
  compacting header. It reserves the space but draws no text under
  `safeAreaBar` on iPhoneSimulator27.0 (Xcode beta), in both light and dark and
  with or without an opaque `toolbarBackground`. Inline mode renders correctly
  and is also tighter, so the shell uses `.inline` and recovers ~300pt of
  wasted vertical space. Worth retrying large-title on a stable Xcode.

  Dev affordance added: `-themeSheet` opens the picker on launch. The simulator
  automation tool cannot drive this Xcode beta (`SimulatorKit.framework` is
  absent from Xcode-beta, so both the live panel and tap injection fail), so
  launch flags stand in for taps.
- [x] **Phase 15** — Özet + Rapor (needs 12, 13, 14) — *done 2026-07-29*
  - [x] 15.1 Özet: month glyph with accent stop, tone-segmented narrative, icon chips, two-up tiles, movers CTA into Nabız
  - [x] 15.2 Budget status card with the pace marker at the elapsed share
  - [x] 15.3 Comparison card: area chart (solid current, dashed previous) + count-up total + YTD row + 12-month year-over-year bars
  - [x] 15.4 Rapor: category icons in the muted palette, `B` / `AŞTI` badges, trend arrows, top-3 prose line
  - [x] 15.5 Top-payees card
  - [x] 15.6 **Full-screen category detail** — a real navigation destination, so it gets the system back gesture and correct VoiceOver focus rather than the web's fixed overlay
  - [x] 15.7 Report brief entry card + a compact brief sheet
  - Verified: 44/44 iOS tests, 22/22 backend checks. Screenshotted Özet, Rapor, the category list and the detail screen.

  `OzetNarrative` ports `utils/summaryInsights.ts`, driven off the payload
  rather than re-deriving: same sentence, different-shaped input. `now` is
  injectable so the greeting, the "Bu ay" vs "Bu dönemde" wording and the
  end-of-month projection are all testable. Three tests initially failed on
  *wrong expectations rather than wrong code* — the fixture spends more than
  the previous period, and its range ends on the same day as `now`, so the
  projection is correctly suppressed.

  `rangeStart` / `rangeEnd` were added to the payload (optional, no version
  bump): day counts and the detail caption need the raw range, and re-parsing
  the localised `periodLabel` would have been fragile.

  Dev affordances added for screenshots, since the automation tool cannot drive
  this Xcode beta: `-scrollTo <anchor>` and `-categoryDetail <id>`.
- [x] **Phase 16** — Nabız + Gelecek + Asistan (needs 12, 13, 14) — *done 2026-07-29*
  - [x] 16.1 Pulse cards (SIÇRAMA / ANOMALİ / KÜÇÜK KAÇAK / KAZANÇ) + the intelligence panel. The panel's deeper sections are collapsed by default so the tab stays scannable.
  - [x] 16.2 Nabız: pulse lead sentence, busiest-day line, weekend-accented rhythm with the average, stacked person split with initial avatars
  - [x] 16.3 Gelecek: 14-day hero, Sabit/Değişken/Tahmin tiles, narrative lead
  - [x] 16.4 Gelecek: grouped payment calendar (Bu hafta / Bu ayın devamı / Daha sonra) with day badges and status text
  - [x] 16.5 Fix `PlanView.next30Items` — filtered by array order, now filters by actual date via `DayKey`
  - [x] 16.6 Asistan: chat bubbles + sticky composer + suggestion chips, keeping copy/share and the deterministic fallback
  - Verified: 49/49 iOS tests, 22/22 backend checks. Screenshotted all three tabs.

  The intelligence models grew a second wave (`spendingTempo`, `fixedCostDrift`,
  `householdComparison`, `categoryExplanations`, `scheduledCommand`,
  `accountHealth`), all optional, with a test that a payload carrying only the
  original four collections still decodes.

  Two content bugs found by looking at the rendered screens rather than by
  tests:
  - **Asistan's month-end forecast scaled the daily average by a hardcoded 30**,
    so a 9-day range projected ₺142.830 against ₺42.850 actually spent. It now
    reads `historicalMonthlyAverage`, which is what the web uses and what
    Phase 13 added. Regression test pins it.
  - **Gelecek's narrative quoted the 30-day fixed total inside a sentence about
    the next 14 days**, so the "fixed part" could exceed the total it was a
    part of. The sentence now uses the 14-day recurring share; the tiles still
    summarise 30 days but now say so. The web has the same flaw — worth porting
    back.

  Also corrected `DemoData`, which described a 39-day range while carrying a
  daily average computed over 9 days.
- [x] **Phase 17** — Native-only, 17.1–17.4 per decision 5 — *done 2026-07-29*
  - [x] 17.1 The category row now **zooms into** its detail screen
    (`matchedTransitionSource` + `.navigationTransition(.zoom)`) rather than
    being covered by it. This is the native answer to the web's fixed overlay.
  - [x] 17.2 Minimizing glass tab bar (landed in 14.6) + filter chips in a
    `GlassEffectContainer` with `.glassEffect(.regular.interactive())`, so
    neighbouring chips read as one piece of material and deform under the finger.
  - [x] 17.3 **On-device AI** via Foundation Models, as the tier-1 route:
    on-device → server → deterministic. The report is condensed into a compact
    brief rather than dumped in, because the model's context window is modest.
    Settings names the active tier, and each answer bubble says where it came
    from.
  - [x] 17.4 **Live Activity** countdown for an imminent large payment, on the
    Lock Screen and in the Dynamic Island. Deliberately conservative: within 5
    days, ≥20% of the upcoming month *and* ≥₺500, so a quiet month cannot
    promote a trivial charge. Reconciled after every sync — idempotent, ends
    activities that no longer qualify, and never stacks two.
  - [ ] 17.5 Further surfaces: Control Center control, interactive widgets, StandBy, Watch app — *after TestFlight*
  - [ ] 17.6 Audio Graphs, `.privacySensitive()`, iPad `NavigationSplitView` — *after TestFlight*
  - Verified: 60/60 iOS tests, build clean, `FoundationModels` and `ActivityKit`
    linked in both app and widget, `NSSupportsLiveActivities` set, `.appex`
    embedded. Glass chips screenshotted.

  ⚠️ **Device verification still owed.** Neither headline feature can be
  exercised in this simulator: Foundation Models needs Apple Intelligence
  hardware, and a Live Activity needs a real Lock Screen. Both are written to
  degrade rather than fail — an unavailable model falls through to the server
  route, and a refused activity only logs — but "it compiles and links" is not
  "it works". Test on your iPhone before trusting either.

  `PaymentActivityAttributes` lives in `Shared/` (app + widget both need it)
  while `PaymentActivityPolicy` is app-only, since it references
  `MobileUpcomingItem` which the widget target does not compile.
- [ ] **Phase 18** — QA sweep + device verification + TestFlight (rolls up Phases 10/11 leftovers)

### Bugs fixed ahead of the phases (2026-07-28)

- [x] `PlanView.next30Items` took the first N items by array order, so an
  out-of-order month or a mid-month window pulled in payments outside the
  30-day horizon. Now filtered by actual date. New `DayKey` helper in
  `Formatters.swift` (payload dates are ISO `YYYY-MM-DD`, so they sort
  lexicographically). Regression test added.
- [x] Tab swipe *required* starting within 32pt of the bezel — precisely where
  the system's interactive-pop and Control Center gestures live, so it both
  missed normal mid-screen swipes and fought the OS. The gutters are now
  excluded rather than required, with web-matched acceptance (>450pt/s or
  >80pt, rejected when more vertical than horizontal).
- [x] **Search was locale-dependent.** `localizedCaseInsensitiveContains` folds
  case using the ambient locale: `I`→`i` under en_US but `I`→`ı` under tr_TR, so
  "ULAŞIM" silently stopped matching "Ulaşım" on any phone not set to Turkish.
  Found because the existing test fails on an English-locale simulator. Now
  folds case *and* diacritics locale-independently, so matching is deterministic
  and plain ASCII finds accented text ("ulasim" → "Ulaşım").
  ⚠️ **The web has the same flaw** — `hooks/useTransactionSearch.ts` lowercases
  both sides with invariant `.toLowerCase()`, so "ULAŞIM" → "ulaşim" never
  matches "ulaşım" there either. Worth porting the fix back.

**Blocked on you before Phase 12 can be verified:** `xcode-select` points at
CommandLineTools, so `simctl` and iOS `xcodebuild` are unavailable —
`sudo xcode-select -s /Applications/Xcode-beta.app/Contents/Developer`.

**Open decisions before Phase 12 starts:** font bundling, design-parity vs.
platform idiom, on-device AI, §7 scope. See `REDESIGN-PLAN.md` §8.

**Confirmed decisions (2026-07-11, from user):** SwiftUI is the platform (Expo
deleted). All 3 iPhones run iOS 26+. Apple Developer Program membership will be
activated for TestFlight. Native extras to build: Home Screen widget, background
refresh + local notifications, Face ID lock, haptics, native PDF share, Lock
Screen widget. **Siri App Shortcuts are dropped** (not wanted).

---

## 1. Scope and decisions (do not re-litigate these)

- **Target app: `apps/ios-native` (SwiftUI).** This is the active iOS app: newest
  commits, code signing configured (team `23BJ9QDJAH`), live data, themes, tests.
  The older Expo app at `apps/ios` is retired (Phase 0 removes it). Do NOT add
  features to `apps/ios`.
- **Goal: functional and visual parity with the PWA's mobile layout** (the
  "friendly financial ledger" redesign), then iOS-only enhancements on top.
- **Users: 1 now (Fatih's iPhone, direct Xcode install), 3 total later via
  TestFlight** (Fatih, Şengül, Barış — the family members in `FLAGS` in `App.tsx`).
  Keep everything sized for 3 trusted users. No public App Store release planned.
- **Auth model stays static per-user bearer tokens** (`MOBILE_USERS_JSON` /
  `MOBILE_DEV_TOKEN` env on Vercel, token stored in iOS Keychain). For 3 invited
  family users this is sufficient. Do not build OAuth/registration/password flows.
- **No secrets in the app.** The app must never contain or receive
  `YNAB_ACCESS_TOKEN`, `GEMINI_API_KEY`, or `GROQ_API_KEY`. All YNAB and AI calls
  go through the Vercel backend at `https://butce.ustunfatih.com`.
- **Read-mostly app.** The only write action at parity is updating a
  transaction's payee (the "missing payee" flow, `PUT /api/transactions/payee`).
  Do not add transaction creation/editing beyond that.
- **Language: Turkish UI**, matching the PWA's strings wherever they exist.
- **Charts: Swift Charts** (already in use). Do not add chart dependencies.
- **Minimum iOS: 26.0** (set in `project.yml`). All 3 target iPhones must run
  iOS 26+. If one cannot, lower `deploymentTarget` and guard `glassEffect` usage
  (the `glassEffectIfAvailable` pattern in `RootView.swift` already does this).

## 2. Ground rules for any agent working on this

1. **Work happens in two places only:**
   - iOS app: `apps/ios-native/`
   - Backend for mobile: `api/mobile/`, `server/mobileReportBootstrap.js`,
     `server/mobileAuth.js`, `vercel.json` (rewrites), and `server/index.js`
     (local dev server mirror of the rewrites).
2. **Never modify the web app's behavior.** Files like `App.tsx`,
   `components/**` (except reading them as reference), `api/reports*`,
   `api/ynab.js` are the PWA. Mobile endpoints live beside them, additive only.
3. **After adding/removing/renaming any Swift file**, run:
   ```bash
   cd apps/ios-native && xcodegen generate
   ```
   (xcodegen is at `/opt/homebrew/bin/xcodegen`; the `.xcodeproj` is generated
   from `project.yml` and is committed. Commit both together.)
4. **Build & test commands** (run from `apps/ios-native/`). NOTE: the machine's
   default developer dir is only CommandLineTools (no `xcodebuild`); full Xcode
   is at a beta path, so you MUST export `DEVELOPER_DIR` first:
   ```bash
   export DEVELOPER_DIR="/Applications/Xcode-beta 2.app/Contents/Developer"
   export PATH="$DEVELOPER_DIR/usr/bin:$PATH"   # so simctl resolves at cleanup
   # Build for simulator
   xcodebuild -project HarcamaTakip.xcodeproj -scheme HarcamaTakip \
     -destination 'platform=iOS Simulator,name=iPhone 17 Pro' build
   # Unit tests
   xcodebuild -project HarcamaTakip.xcodeproj -scheme HarcamaTakip \
     -destination 'platform=iOS Simulator,name=iPhone 17 Pro' test
   ```
   (If that simulator name doesn't exist, list with `xcrun simctl list devices`
   and pick any iOS 26 iPhone. iPhone 17 Pro is present on this machine.)
5. **Backend changes are plain JS serverless functions** (Vercel style, ESM).
   Test locally with `npm run preview` (starts `server/index.js`, which mirrors
   the Vercel rewrites — if you add a rewrite in `vercel.json`, add the matching
   route in `server/index.js` too, see the existing `/api/mobile/v1/*` handling
   around line 180).
6. **Mobile API contract is versioned.** The bootstrap endpoint sends
   `X-Mobile-Schema-Version`. When you add fields, keep old fields working and
   bump the version number. New fields must be optional in the Swift `Codable`
   models (`Models.swift`) so an old app never crashes on a new payload.
7. **Every parity slice updates the tracker.** The parity tracker lives at
   `apps/ios-native/PARITY.md` (created in Phase 0). Flip statuses as you ship.
8. **Definition of done for every phase:** builds clean, unit tests pass, the
   feature renders with live data on the simulator against production
   (`https://butce.ustunfatih.com`) using a valid mobile token, offline cached
   mode still works (airplane-mode relaunch shows last snapshot + offline pill),
   and VoiceOver labels exist for new interactive elements.

## 3. Architecture reference (state as of 2026-07-11)

### PWA mobile layout — what we are replicating

Tab IDs from `components/report/mobile/types.ts`:
`'ana' | 'rapor' | 'analiz' | 'plan' | 'zeka'` rendered by
`components/report/mobile/MobileLedgerLayout.tsx`.

| PWA tab | PWA component(s) | Content |
| --- | --- | --- |
| Ana (Özet) | `MobileSummaryInsightsTab.tsx`, `utils/summaryInsights.ts` | Editorial narrative: hero sentence, YTD total + delta, top movers vs previous period, upcoming payments count/total, budget-risk chip |
| Rapor | `MobileOzetTab.tsx` + `ReportBriefEntryCard`, `LedgerMobileSearchPanel`, `MobileKumulatifCard`, `MobileDonutChartCard`, `MobileCategoryRow`, `WeeklyRecapCard`, `MissingPayeeCard` | Report brief entry card, search (transactions/payees/categories), cumulative comparison chart, donut chart, full expandable category list w/ payee breakdown + prorated budget targets, "show all categories" toggle, weekly recap, missing-payee nudge |
| Analiz | `MobileAnalizTab.tsx` + `MonthlyIntelligencePanel` | Period comparison hero (₺ delta + %), top 3 change drivers, busiest-day narrative, cumulative chart, weekday rhythm bars, per-person (flag) split, monthly intelligence panel |
| Plan | `MobileGelecekTab.tsx` (`reportData.futurePaymentsByMonth`) | Future N months bar chart with tap-to-select month detail, totals/average, next-30-days scheduled payment list |
| Zeka | `MobileZekaTab.tsx`, `utils/aiQuery.ts` | "Bu ay nasıl gidiyor?" hero (delta, overrun, forecast stats), 4 insight cards (comparison/budget/pattern/forecast), AI Q&A chat with history, deterministic fallback when AI unavailable |

Shared shell features (in `MobileLedgerLayout.tsx` / `LedgerMobileHeader.tsx`):
swipe between tabs, person (flag) filter — Tümü/Barış(orange)/Şengül(purple)/Fatih —,
date presets + custom range sheet, theme picker, pull/manual refresh, offline
banner, share-view read-only mode (not needed on iOS).

### iOS app — what exists already

`apps/ios-native/Sources/`:

- `HarcamaTakipApp.swift` — entry, SwiftData container, `AppStore` env injection.
- `RootView.swift` — 5-tab `TabView` (Özet/Rapor/Analiz/Plan/Zeka), launch/error
  states, edge-swipe tab switching, offline pill, settings sheet.
- `AppStore.swift` — `@Observable` store: load/refresh/filters, SwiftData report
  cache (`CachedReportRecord`), Keychain token, theme persistence, `askAI`.
- `APIClient.swift` — `GET /api/mobile/v1/me`, `GET /api/mobile/v1/report/bootstrap`
  (+ filter query params), `POST /api/ai/generate`. Base URL from Info.plist
  (`API_BASE_URL` → `https://butce.ustunfatih.com`).
- `Models.swift` — `MobileSession`, `MobileReportBootstrap` (metrics, comparison,
  weekdayRhythm, categories w/ payees, focusAreas), `DemoData`.
- `SummaryView.swift` — Özet: editorial header, metric chips, YTD/highlight lines,
  comparison chart, category rows, focus areas.
- `SecondaryViews.swift` — Rapor (filter bar, comparison chart, flat category
  list), Analiz (weekday bars + placeholder cards), Plan (placeholder), Zeka
  (single-question AI box), Settings (token, theme, cache).
- `Theme.swift` — 6 themes (Kağıt/Gece/Orman/Rose Night/Safran/Glacier) mirroring
  PWA themes. `Glass.swift` — `GlassSurface` container.
- `KeychainStore.swift` — token storage. `Tests/HarcamaTakipTests.swift` — 3 tests.

### Backend mobile surface — what exists already

- `GET /api/mobile/v1/me` → rewrite → `api/me.js` (session echo).
- `GET /api/mobile/v1/report/bootstrap` → `api/mobile/report/bootstrap.js` →
  `server/mobileReportBootstrap.js`. Payload today: `session`, `periodLabel`,
  `lastSyncedAtLabel`, 3 `metrics`, `comparison` (daily cumulative, current vs
  fixed previous month), `weekdayRhythm`, top-6 `categories` (top-8 payees each,
  preformatted strings + numeric values), 3 `focusAreas`.
- Auth: `server/mobileAuth.js` — `Authorization: Bearer <token>` matched against
  `MOBILE_DEV_TOKEN` (single user shorthand) or `MOBILE_USERS_JSON` (array of
  `{token,userId,displayName,tenantKey,flag,defaultBudgetId,roles}`).
- `POST /api/ai/generate` — Gemini→Groq proxy. **Currently unauthenticated**
  (fixed in Phase 0).

### Known gaps (why the phases below exist)

1. Bootstrap payload is far narrower than the PWA's `ReportData`: no full
   category list, no transaction list (search impossible), no scheduled/future
   payments, no YTD, no movers, no budget targets, no monthly intelligence, no
   weekly recap, no report brief.
2. iOS filter bar only offers "Tümü" + the session user; PWA offers all 3 family
   members + custom date range + account filter.
3. Analiz/Plan tabs are placeholders; Zeka lacks insight cards, history, fallback.
4. `/api/ai/generate` is open to the internet without auth.
5. Parity tracker (`apps/ios/docs/WEB_PARITY_TRACKER.md`) documents the retired
   Expo app and predates the PWA ledger redesign.

---

## Phase 0 — Housekeeping and security (do first, small)

**Objective:** one iOS app, secured AI endpoint, fresh tracker.

Steps:

1. **Retire the Expo app.** `git rm -r apps/ios` (keep `apps/ios-native`).
   Before deleting, copy anything still referenced: nothing in the web build
   imports from `apps/ios`; verify with
   `grep -rn "apps/ios/" --include="*.ts*" --include="*.js" . | grep -v node_modules | grep -v apps/ios`.
   Expected: no hits outside `apps/ios` itself and docs.
2. **Create `apps/ios-native/PARITY.md`** by copying the table structure of
   `apps/ios/docs/WEB_PARITY_TRACKER.md` but re-keyed to the current PWA tabs
   (Ana/Rapor/Analiz/Plan/Zeka as in section 3 above) and current iOS files.
   Mark current statuses honestly (mostly Partial/Planned).
3. **Secure `/api/ai/generate`.** In `api/ai/generate.js`, require either a
   valid mobile session (`getMobileSessionFromRequest` from
   `server/mobileAuth.js`) **or** the existing web-app auth used by other
   endpoints (look at how `api/mobile/report/bootstrap.js` and the web's
   authenticated endpoints check auth; the web PWA calls this endpoint from the
   browser, so the check must accept the web session cookie too — inspect
   `api/_shared/httpSecurity.js` and `api/auth.js` for the web session
   mechanism before writing code). Return 401 with a JSON error when neither is
   present. Verify the PWA's Zeka tab still works after the change
   (`utils/aiQuery.ts` → `callAI`), and that `curl -X POST .../api/ai/generate`
   without credentials now gets 401.
4. **Fix the iOS Rapor tab regression risk:** nothing to do in code here, but
   note in PARITY.md that iOS "Rapor" should replicate PWA "Rapor"
   (`MobileOzetTab`) and iOS "Özet" replicates PWA "Ana"
   (`MobileSummaryInsightsTab`) — the names are confusable.

Acceptance: repo has one iOS app; `PARITY.md` exists; unauthenticated AI call
returns 401; PWA Zeka Q&A still answers.

---

## Phase 1 — Backend: expand the mobile bootstrap payload (schema v2)

**Objective:** the server exposes everything the five tabs need, so all later
iOS phases are pure UI work. Keep one endpoint (payloads are small at family
scale); bump `X-Mobile-Schema-Version` to `2`. All new fields optional.

Work in `server/mobileReportBootstrap.js` (+ helpers it already imports from
`server/reports/reportData.js` — reuse `fetchTransactions`, `fetchBudgets`,
`aggregateByCategory`, `aggregatePayees`; check what else exists there before
writing anything new, e.g. scheduled-transaction fetching used by
`api/reports.js` and the Gelecek web tab).

Add to the payload:

1. `categories`: remove the `.slice(0, 6)` cap — return all categories; keep
   top-8 payees per category but add `transactionCount` per payee. Add per
   category: `sharePercent` (number), `previousAmountValue` (same category in
   previous period, for trend badges), `budgetTargetValue` (nullable — from the
   same source the PWA uses: `hooks/useEffectiveBudget.ts` reads
   `api/family-settings.js`; on the server read the family settings store
   directly and prorate with the logic of `utils/budgets/prorateBudget.ts` —
   port that small pure function to the server file, it's a few lines).
2. `transactions`: flat list for the selected range (id, date, payee, category
   id/name, amountValue, flagColor, accountName). This powers search and payee
   drill-down. Family scale = a few hundred rows/month; fine in one payload.
3. `ytd`: `{ totalValue, totalLabel, deltaValue, deltaLabel }` — year-to-date
   spend vs same span last year. Mirror `utils/summaryInsights.ts`
   (`buildOzetNarrative`) semantics; read that file first and copy its rules.
4. `movers`: top 3 categories by absolute change vs previous period
   `{ name, changePercent, changeAmountValue, direction }` (same-day-aligned
   like the PWA's "same-day movers" — see `buildOzetNarrative`).
5. `upcoming`: from YNAB scheduled transactions —
   `{ next30DaysTotalValue, next30DaysCount, months: [{ month: "2026-08", label: "Ağustos 2026", totalValue, items: [{ date, payee, amountValue, isRecurring, categoryName }] }] }`
   for the next 12 months. Look at how the web builds
   `reportData.futurePaymentsByMonth` (grep `futurePaymentsByMonth` in
   `server/` and `utils/`) and reuse that logic; `isRecurring` = YNAB scheduled
   transaction `frequency !== 'never'`.
6. `budgetRisk`: `{ label, percent, overrunTotalValue }` — categories over their
   prorated target (same rules as PWA budget risk chip in summaryInsights).
7. `weeklyRecap`: mirror the inputs of `components/WeeklyRecapCard.tsx` (read it;
   it derives last-7-days totals and comparisons from transactions — since
   `transactions` are now in the payload, iOS *could* compute this client-side;
   choose server-side only if the web component uses data not in the payload.
   If client-side suffices, skip this field and note it in PARITY.md).
8. `monthlyIntelligence`: whatever `reportData.monthlyIntelligence` contains
   (grep `monthlyIntelligence` in `server/` — if it's computed in the web
   client from transactions, compute on iOS instead and skip the field).
9. `flags`: the family filter list `[{ value, label }]` — `''`→Tümü,
   `orange`→Barış, `purple`→Şengül, `fatih`→Fatih. Source of truth today is the
   hardcoded `FLAGS` array in `App.tsx`; move the canonical list into a small
   shared server module (e.g. `server/familyFlags.js`) returned in the payload,
   so iOS never hardcodes family members. (Leave the web's copy alone.)
10. `accounts`: id+name list for the account filter (YNAB accounts endpoint,
    already proxied for the web — reuse the server fetch).

Also:

- Accept `datePreset` values the PWA supports (grep `handleDatePreset` /
  date preset ids in the mobile header components) plus `start`/`end` custom
  range — `resolveSelectedRange` already takes options; extend to match.
- Update `server/index.js` local mirror if any new query params/routes appear.
- Add a fixture test: capture one real (or synthesized) v2 JSON payload into
  `apps/ios-native/Tests/Fixtures/bootstrap-v2.json`, and add a Swift test that
  decodes it into `MobileReportBootstrap` (guards against contract drift).
  Register the fixture in `project.yml` test target resources, run `xcodegen generate`.

Acceptance: `curl -H "Authorization: Bearer $MOBILE_DEV_TOKEN" 'https://butce.ustunfatih.com/api/mobile/v1/report/bootstrap?datePreset=thisMonth'`
returns all new fields; existing iOS build (schema v1 models) still decodes it
(old fields unchanged); Swift fixture test passes.

---

## Phase 2 — iOS models + store for schema v2

**Objective:** Swift side understands the full payload; no UI yet.

1. Extend `Models.swift` with optional `Codable` structs for every Phase 1
   field (`MobileTransaction`, `MobileYTD`, `MobileMover`, `MobileUpcoming*`,
   `MobileBudgetRisk`, `MobileFlagOption`, `MobileAccount`, …). All optional.
   Keep `Equatable` + `Identifiable` conformances consistent with existing code.
2. Extend `DemoData` so previews/tests cover the new fields.
3. `AppStore.swift`: expose derived helpers the tabs will need
   (`transactions(for categoryId:)`, `searchResults(query:)` — simple
   case/locale-insensitive contains over payee/category/amount —, `flags`,
   `accounts`, `upcomingMonths`). Pure functions on the store; no new files
   unless one grows past ~200 lines.
4. Update the SwiftData cache: payload is still one JSON blob in
   `CachedReportRecord` — no change needed (verify decode of cached v1 blob
   doesn't crash: all new fields optional makes it safe).
5. Tests: decode fixture (from Phase 1), search helper returns expected rows,
   flags default ordering.

Acceptance: build + tests green; app runs unchanged visually.

---

## Phase 3 — Rapor tab parity (the dense report screen)

Replicate PWA `MobileOzetTab.tsx` in `ReportView` (currently in
`SecondaryViews.swift`; move `ReportView` into a new `ReportView.swift` when it
grows — remember `xcodegen generate`).

Order of work (each bullet is one commit-sized slice):

1. **Full category list** with expandable rows: amount, share %, transaction
   count; tap to expand payee breakdown (payee name, total, count). Show first
   8 categories, then a "Tüm kategorileri gör (N)" expander button —
   mirror `REDESIGN_CATEGORY_PREVIEW_COUNT` behavior (value is in
   `components/report/mobile/constants.ts`).
2. **Budget usage per category**: when `budgetTargetValue` present, a thin
   progress bar under the row (spent/target, red when >100%). Match PWA
   `MobileCategoryRow.tsx` visuals loosely — native equivalents, not pixel copies.
3. **Donut chart card**: Swift Charts `SectorMark` of category shares (top 6 +
   "Diğer"), total in the center, legend rows. Reference:
   `MobileDonutChartCard.tsx`.
4. **Cumulative comparison card**: the existing `ComparisonBars` line chart is
   close; add the delta headline (`comparison.deltaLabel`) and current/previous
   totals row like `MobileKumulatifCard.tsx`.
5. **Search**: search field at top (native `.searchable` or a styled TextField);
   results grouped as Kategoriler / Satıcılar / İşlemler; tapping a category
   result scrolls to and expands that category (use `ScrollViewReader`).
   Reference: `LedgerMobileSearchPanel.tsx`.
6. **Weekly recap card**: compute from `transactions` (last 7 days vs previous
   7): total, per-day mini bars, biggest day. Reference `WeeklyRecapCard.tsx`.
7. **Missing payee flow** (the one write action): count transactions with empty
   payee; show nudge card; sheet lists them; tapping one lets the user type a
   payee name and `PUT /api/transactions/payee` with
   `{ budgetId, transactionId, payeeName }` + bearer token. Add
   `updatePayee(...)` to `APIClient.swift`. Refresh report after success.
   Check the endpoint's auth accepts the mobile bearer token — if it currently
   only accepts the web session, extend it like Phase 0 step 3 did for AI.

Acceptance: side-by-side with the PWA on the same date range, Rapor shows the
same categories, totals, shares, and search finds the same transactions.

---

## Phase 4 — Özet (Ana) tab parity

Replicate `MobileSummaryInsightsTab.tsx` narrative in `SummaryView.swift` using
the new payload fields:

1. Hero narrative sentence (period spend, delta vs previous — copy the tone/
   wording rules from `utils/summaryInsights.ts` `buildOzetNarrative`).
2. YTD block: total + delta vs last year (`ytd` field).
3. Movers list: top 3 same-day-aligned category changes with % and ₺.
4. Upcoming chip: next-30-days count + total (`upcoming`).
5. Budget risk chip: `budgetRisk.label` + percent, warning tint when present.
6. Keep the existing comparison chart and focus areas below the narrative.

Acceptance: Özet reads as the same "editorial" summary the PWA shows for the
same filters.

---

## Phase 5 — Analiz tab parity

Replace the placeholder `AnalysisView` (new file `AnalysisView.swift`):

1. Comparison hero: "Önceki döneme göre ₺X daha az/daha fazla harcadın" + %
   (from `comparison` totals — same math as `MobileAnalizTab.tsx`).
2. "Değişimi etkileyenler": top 3 drivers with signed % (from `movers`).
3. Busiest-day narrative line + weekday rhythm bars (exists; add tap-to-select
   day showing total + transaction count, matching PWA behavior).
4. Cumulative comparison card (reuse the Rapor component).
5. Per-person split: horizontal share bars per family flag computed from
   `transactions` (`flagColor`) — reference the `whoSplit` block in
   `MobileAnalizTab.tsx`.
6. Monthly intelligence panel if the field/data exists (see Phase 1 item 8);
   otherwise omit and record in PARITY.md.

## Phase 6 — Plan tab parity

Replace placeholder `FutureView` (new file `PlanView.swift`) using `upcoming`:

1. Months bar chart (12 months, Swift Charts `BarMark`), average line label,
   tap a bar to open the month's item list (payee, date, amount, recurring
   badge). Reference `MobileGelecekTab.tsx` `FutureMonthlyBarChart`.
2. Header stats: total across shown months, monthly average.
3. "Önümüzdeki 30 gün" list with date-grouped rows and recurring/one-time badges.
4. Empty state when no scheduled transactions.

## Phase 7 — Zeka tab parity

Upgrade `IntelligenceView` (new file `IntelligenceView.swift`):

1. Hero card "Bu ay nasıl gidiyor?": delta sentence + KAZANÇ/AŞIM/TAHMİN stat
   row. Forecast = simple month-end projection (dailyAverage × days in month —
   check `MobileZekaTab.tsx` for its exact forecast formula and copy it).
2. Four insight cards (comparison / budget overrun / weekly pattern / forecast)
   with tag + icon, all computed from payload — no AI needed.
3. Q&A: keep the existing ask flow but store a history of Q&A pairs in the view
   (newest first), add copy button (UIPasteboard) and share button
   (ShareLink) per answer.
4. Deterministic fallback: when `/api/ai/generate` fails, render a local
   summary built from metrics + movers (never an empty/error-only state) —
   mirror the PWA rule "AI çalışmadığında deterministik rapor özeti gösterilir".
5. Rate-limit guard: disable the send button while a request is in flight
   (exists) and cap history at ~20 pairs.

## Phase 8 — Shell: filters, settings, offline polish

1. **Person filter**: chips for all `flags` from the payload (Tümü/Barış/
   Şengül/Fatih), not just the session user. Selected flag drives the `flag`
   query param (`''` → `all`). Put the filter bar in a shared component used by
   Rapor and Analiz (matching PWA header behavior).
2. **Date presets**: match the PWA's preset list (read the preset ids in
   `LedgerMobileHeader.tsx` / `MobileFilterRow.tsx`) + custom range sheet with
   two `DatePicker`s → `start`/`end` params.
3. **Account filter**: menu fed by `accounts`.
4. **Pull-to-refresh** on every tab's ScrollView (`.refreshable`), keeping the
   existing manual refresh.
5. **Settings**: show schema version + last sync time; keep token entry, theme
   picker, cache clear. Add "Bağlantıyı test et" row that calls `/me` and shows
   the result.
6. **Offline**: verify each new tab renders from the cached snapshot with the
   offline pill; label stale data with the cached `lastSyncedAtLabel`.

Acceptance: all filters round-trip to the API and change every tab; airplane
mode relaunch shows all five tabs from cache.

---

## Phase 9 — Native advantages (what makes the app better than the PWA)

Do these after parity. Each is independent; suggested order:

1. **Face ID / Touch ID app lock** (`LocalAuthentication`): optional toggle in
   Settings (persist in UserDefaults); when on, blur content + require
   `LAContext.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics)` on
   launch and on returning from background after >1 min. Financial data
   deserves it and the PWA can't do it.
2. **Haptics**: `UIImpactFeedbackGenerator(style: .light)` on tab switch,
   filter change, category expand; `.success` notification haptic after refresh.
   One small helper in a `Haptics.swift`.
3. **Home Screen widget** (WidgetKit, new extension target in `project.yml` —
   read XcodeGen docs for `app-extension` target type):
   - Small: month-to-date total + delta arrow.
   - Medium: total + top 3 categories bars + budget risk tint.
   - Data: App Group (`group.com.ustunfatih.harcamatakip`) shared UserDefaults;
     the app writes a compact JSON snapshot after every successful refresh;
     the widget timeline reads it (no network in the widget at first —
     simplest reliable version). Add the App Group capability to both targets
     in `project.yml`.
4. **Background refresh + local notifications** (no push server needed):
   `BGAppRefreshTask` registered at launch, fetches bootstrap ~daily, updates
   the widget snapshot, and fires a **local** notification when: budget risk
   appears (category crossed 100% of prorated target) or a scheduled payment
   lands within 3 days. Toggle in Settings. This replaces server-side push
   entirely at family scale — do NOT build APNs infrastructure.
5. ~~App Intents / Siri Shortcuts~~ — **dropped per user decision (2026-07-11).**
6. **Native share/PDF**: on Rapor, a share button that renders a one-page
   summary (ImageRenderer of a dedicated SwiftUI report view → PDF) and
   presents `ShareLink`. Keep it to one page; do not port `pdfmake` layouts.
7. **Lock Screen widget** (accessory circular/rectangular): MTD total —
   trivial once #3 exists.

Deliberately skipped (revisit only if asked): Siri App Shortcuts (user opted
out), Live Activities, iCloud sync, Apple Watch app, Spotlight indexing of
transactions, APNs remote push.

---

## Phase 10 — TestFlight for 3 users

Prereqs (user actions, cannot be automated):

- Active Apple Developer Program membership ($99/yr) on team `23BJ9QDJAH`.
- App Store Connect access for the account.

Steps:

1. **App record**: App Store Connect → New App → platform iOS, bundle ID
   `com.ustunfatih.harcamatakip`, name "HarcamaTakip" (or a unique variant if
   taken), primary language Turkish, SKU freeform.
2. **Versioning**: DONE — `MARKETING_VERSION 1.0.0` + `CURRENT_PROJECT_VERSION 1`
   set in `project.yml`. Bump the build number every upload.
3. **Icons/launch**: DONE — asset catalog present; the 1024px marketing icon's
   alpha channel was stripped (App Store Connect rejects alpha). No further action.
4. **Privacy**: App Privacy section — data collected: "Financial Info" (spend
   data, linked to user, not used for tracking). Add a short privacy policy
   URL (a static page on butce.ustunfatih.com is fine). Encryption: already
   declared `ITSAppUsesNonExemptEncryption: NO`.
5. **Per-user tokens**: generate 3 long random tokens
   (`openssl rand -hex 32` each), set `MOBILE_USERS_JSON` on Vercel:
   ```json
   [{"token":"…","userId":"fatih","displayName":"Fatih","tenantKey":"family-budget","flag":"fatih","roles":["owner"]},
    {"token":"…","userId":"sengul","displayName":"Şengül","tenantKey":"family-budget","flag":"purple","roles":["viewer"]},
    {"token":"…","userId":"baris","displayName":"Barış","tenantKey":"family-budget","flag":"orange","roles":["viewer"]}]
   ```
   Remove `MOBILE_DEV_TOKEN` once all three personal tokens work. Deliver each
   token to its user over iMessage/AirDrop; they paste it once into Settings.
6. **Upload**: Xcode → Product → Archive → Distribute → TestFlight (App Store
   Connect). First build triggers a short review for external testers; for
   **internal testing** (add the 3 users to the team as App Store Connect
   users, or use an internal group) no review wait is needed. Internal
   testing is the right fit for 3 family members.
7. **Onboarding polish**: first-launch screen already asks for the token via
   Settings; make the `ConnectionRequiredView` copy explain "token'ınızı
   Fatih'ten alın" for non-owner users.
8. **Crash/feedback**: TestFlight's built-in crash reporting and screenshot
   feedback is sufficient. Do not add a crash SDK.

Acceptance: 3 devices running the TestFlight build against production with
per-user tokens; each sees their own flag filter defaulting correctly.

---

## Phase 11 — Final QA sweep

- Run the full verification checklist from section 2 (ground rule 8) on every tab.
- Dynamic Type: crank text size to XXL — no clipped/overlapping layouts.
- VoiceOver pass across all five tabs.
- Both smallest (SE-class if supported) and largest iPhone simulators.
- All 6 themes on light/dark-leaning backgrounds.
- Token revocation: change a token server-side → app shows the auth error path,
  re-entering the new token recovers.
- Update `PARITY.md` statuses to Done; note anything deliberately deferred.

---

## Appendix — quick reference

- Production API: `https://butce.ustunfatih.com` (Info.plist `API_BASE_URL`).
- Mobile endpoints: `/api/mobile/v1/me`, `/api/mobile/v1/report/bootstrap`,
  `/api/ai/generate` (POST), `/api/transactions/payee` (PUT, Phase 3).
- Rewrites: `vercel.json` (mirror changes in `server/index.js` for local dev).
- Auth env: `MOBILE_USERS_JSON` (array) / `MOBILE_DEV_TOKEN` (single-user dev).
- Regenerate Xcode project after file changes: `cd apps/ios-native && xcodegen generate`.
- Family flags: `''`=Tümü, `orange`=Barış, `purple`=Şengül, `fatih`=Fatih.
- PWA reference components for each tab: see table in section 3.
