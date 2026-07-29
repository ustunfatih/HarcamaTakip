# iOS Redesign & Parity Plan — "Ledger" generation

**Audit date:** 2026-07-28
**Audited against:** `origin/main` @ `e235873`
**iOS code last touched:** `cd61b77` (2026-07-11) — 17 days and ~4,800 lines of web
change behind.

This document is the gap analysis and the build plan. `ROADMAP.md` remains the
live progress tracker; `PARITY.md` remains the status table. Read those for
"where are we"; read this for "what exactly has to be built and why".

---

## 0. Executive summary

The SwiftUI app reached parity with the **previous** web mobile design and then
the web moved. Between `cd61b77` and now, the PWA's mobile layer was largely
rewritten toward the "Ledger" prototype:

| | Web (now) | iOS (now) |
| --- | --- | --- |
| Themes | 8 families × light/dark = 16 palettes, 12 semantic tokens each | 6 fixed themes, single face, 5 ad-hoc colors |
| Typography | Per-theme font trio (title/body/mono) + `display-xl` / `display-l` / `label-caps` scale | System font only |
| Tab names | Özet · Rapor · **Nabız** · **Gelecek** · **Asistan** | Özet · Rapor · **Analiz** · **Plan** · **Zeka** |
| Motion | 7 keyframe families + count-up numerals | None |
| Özet | Narrative + budget-pace card + area chart + **12-month YoY bars** | Narrative + editorial rows |
| Rapor | + category icons, badges, top-payees, **full-screen category detail** | Flat rows, no detail screen |
| Nabız | **4 pulse cards + intelligence panel** | Movers list only |
| Gelecek | 14-day hero, fixed/variable/forecast, grouped calendar | Total/avg, flat list |
| Asistan | Chat bubbles + sticky composer + suggestion chips | Form + answer cards |

**The honest read:** this is not a touch-up. Sections 1–2 (design system) are a
foundation rewrite that everything else depends on, and three tabs need new
backend payload fields before their UI can exist at all. Section 7 is where the
iOS app stops copying the web and starts beating it.

**Recommended order:** Phase 12 (design system) → Phase 13 (backend) → these
unblock Phases 14–16 (tabs), which can then run in parallel. Phase 17 (native
extras) is independent and can start any time.

---

## 1. Design system gap — the blocking foundation

### 1.1 Theme model mismatch

`utils/themes.ts` now defines 8 theme families, each with a **light and a dark
face** and its own font pairing. The mode is chosen *independently* of the
family. `Sources/Theme.swift` has 6 themes where `isDark` is a fixed property of
the theme — so "Kağıt in dark mode" is not expressible at all.

Web semantic tokens per palette (12):

```
bg  surface  sunken  hairline  ink1  ink2  ink3  accent  pos  neg  warn  narrative
```

iOS currently has `accent`, `background`, `textPrimary`, `textSecondary`,
`hairline`, plus `sheetBackground`/`sheetTextPrimary`/`sheetTextSecondary` —
which are a **workaround**, not a design token. `sheetBackground` is
`Color.white.opacity(0.78)`, a white card painted over every theme, and the
sheet-text colors exist only to stay legible on it. Once real `surface` and
`ink1/2/3` tokens land, all three should be deleted.

Missing entirely: `sunken` (track/tile wells), `pos`, `neg`, `warn`,
`narrative`. Today `pos`/`neg` are hardcoded RGB literals inline in
`SummaryView.swift` and `AnalysisView.swift`.

**Work:**
- Rewrite `Theme.swift` as `ThemePalette` (12 colors) + `ThemeDefinition`
  (id, label, fontNote, fonts, light, dark) + independent `ThemeMode`.
- Port all 16 palettes verbatim from `utils/themes.ts` (hex values are the
  contract — do not re-derive them).
- Map the 6 legacy iOS theme ids onto the new 8 so existing installs migrate
  (`utils/themes.ts` `LEGACY_THEME_MAP` is the reference).
- Delete `sheetBackground` / `sheetTextPrimary` / `sheetTextSecondary` and the
  inline RGB literals; replace every call site with tokens.

### 1.2 Typography

Each web theme ships a font trio. The picker card renders each theme's name **in
that theme's own title face**, so typography is part of the visible product, not
decoration.

| Theme | Title | Body | Mono |
| --- | --- | --- | --- |
| Kağıt | Geist | Geist | Geist Mono |
| Mürekkep | Newsreader | Albert Sans | IBM Plex Mono |
| Lacivert | Space Grotesk | Space Grotesk | JetBrains Mono |
| Bahçe | Bricolage Grotesque | Hanken Grotesk | Red Hat Mono |
| Kehribar | Sora | Sora | Spline Sans Mono |
| Gül | Gantari | Gantari | Space Mono |
| Elektrik | Archivo | Archivo | Fragment Mono |
| Deniz | Hanken Grotesk | Hanken Grotesk | DM Mono |

All are open-licensed (OFL) and can be bundled. **Decision needed** — see §8.

Type scale to port (`index.css:433-437`, `687-689`):
- `display-xl` — 800 34px/1.05, tracking −0.03em (the month glyph)
- `display-l` — the narrative paragraph face
- `label-caps` — 700 12px/1.25, tracking 0.08em (every section label)
- financial figures — mono, `monospacedDigit()` everywhere

**Work:** a `Typography` type resolving the active theme's trio into
`Font` values, with Dynamic Type scaling via `.custom(_:size:relativeTo:)`.

### 1.3 Motion

Web animation vocabulary (`index.css:3429-3436`) with an `.ledger-lite` escape
hatch and `prefers-reduced-motion` support:

| Class | Effect | SwiftUI equivalent |
| --- | --- | --- |
| `ledger-rise` | 360ms section entrance | `.transition` + `.scrollTransition` |
| `ledger-bar-in` | 500ms spring bar grow from bottom | `.animation` on frame height |
| `ledger-width-in` | 600ms progress-bar fill from left | animated `.frame(width:)` |
| `ledger-draw-line` | 900ms SVG line draw | `.trim(to:)` animation |
| `ledger-sheet-up` | 400ms spring sheet | native `.sheet` (free) |
| `ledger-detail-in` | 340ms detail push | `.navigationTransition(.zoom)` |
| `ledger-pace-alert` | 1.8s pulsing pace marker | `PhaseAnimator` |
| `useCountUp` | 550ms cubic-out numeral ease | `.contentTransition(.numericText())` |

iOS has **none** of these. Note that the last two are cases where the native
version is strictly better — see §7.3.

---

## 2. Shell & navigation gap

### 2.1 Tab identity changed

`components/report/mobile/constants.ts` now defines:

| id | Label | Subtitle | Icon |
| --- | --- | --- | --- |
| `ana` | Özet | Durumumuz nasıl? | House |
| `rapor` | Rapor | Para nereye gitti? | FileText |
| `analiz` | **Nabız** | Ne değişti? | Activity |
| `plan` | **Gelecek** | Sırada ne var? | CalendarClock |
| `zeka` | **Asistan** | Bana açıkla | MessageCircle |

iOS `AppTab` still says Analiz / Plan / Zeka and uses different SF Symbols
(`sparkles`, `chart.bar.xaxis`, `waveform.path.ecg`, `calendar.badge.clock`,
`lightbulb.max`). Rename, re-map symbols to the closest SF equivalents
(`house`, `doc.text`, `waveform.path.ecg`, `calendar.badge.clock`,
`bubble.left.and.text.bubble.right`), and surface the subtitles.

⚠️ The internal ids stay `ana`/`rapor`/`analiz`/`plan`/`zeka` on both sides —
only the **labels** changed. Do not rename the ids; the `-tab` debug launch
argument and the payload both key off them.

### 2.2 Header & filter row

Web has a **single sticky block** — header + filter row pinned together — that
compacts on scroll with hysteresis (`isHeaderCompact`: collapses at y>60,
expands below y=20, so it cannot flicker). It carries: back, month + "Harcama"
title, refresh, budget settings, palette, light/dark toggle.

iOS repeats a bespoke header inside each tab's `ScrollView` and puts settings in
a toolbar item. There is no theme picker on the main surface and no light/dark
toggle at all.

**Work:** one shared `LedgerHeader` + `LedgerFilterRow` in a pinned container;
scroll-driven compaction; add palette and mode controls.

### 2.3 Other shell gaps

| Item | Web | iOS |
| --- | --- | --- |
| Tab bar | Custom, sliding accent pill (340ms spring), icon + 11px label | System `TabView` |
| Swipe between tabs | Full-width, velocity-aware (>0.45 px/ms or >80px) | Edge-only (start within 32px of bezel) |
| Theme sheet | Bottom sheet: mode toggle + 8 cards, each in its own palette **and font** | Missing |
| Date sheet | 6 presets + custom range | Present (`CustomDateRangeSheet`) ✅ |
| Category detail | Full-screen route | Missing |

✅ The swipe mismatch was a real usability bug, not just a parity gap, and was
**fixed 2026-07-28**: the gesture *required* starting within 32pt of the bezel —
exactly where the system's interactive-pop and Control Center gestures live — so
it both missed normal mid-screen swipes and fought the OS. The gutters are now
excluded rather than required, with web-matched acceptance.

✅ Also fixed 2026-07-28, found by running the suite: **search was
locale-dependent.** `localizedCaseInsensitiveContains` folds case with the
ambient locale, where `I`→`i` under en_US but `I`→`ı` under tr_TR, so "ULAŞIM"
silently stopped matching "Ulaşım" on any phone not set to Turkish. Now folds
case *and* diacritics locale-independently, with `ı`/`İ` mapped explicitly
(they are distinct base letters, not decomposable diacritics, so
`.diacriticInsensitive` alone does not catch them). Plain ASCII now finds
accented text: "ulasim" → "Ulaşım".

⚠️ **The web has the same flaw.** `hooks/useTransactionSearch.ts` lowercases
both sides with invariant `.toLowerCase()`, so "ULAŞIM" → "ulaşim" never matches
"ulaşım" there either. Worth porting the fix back.

---

## 3. Tab-by-tab gap

### 3.1 Özet (`ana`) — `MobileSummaryInsightsTab.tsx` vs `SummaryView.swift`

| Element | Web | iOS | Action |
| --- | --- | --- | --- |
| Month glyph | `display-xl` month + accent period, date range right-aligned | plain `periodLabel` | Build |
| Narrative | Multi-segment, **per-segment tone color** (muted/strong/pos/neg) from `buildOzetNarrative` | one flat sentence | Rewrite + port `summaryInsights.ts` |
| Chips | 3 icon chips (Flame/Wallet/CalendarDays) + user label | 2 plain chips | Rebuild |
| Budget status | `MobileBudgetStatusCard` — spend/budget, **pace marker** at elapsed-period %, ahead/behind state, daily allowance | **Missing** | Build + backend |
| Comparison | `MobileComparisonCard` — area chart w/ gradient, dashed previous line, count-up total, delta badge | `CumulativeComparisonCard` (simpler) | Upgrade |
| YTD | Row inside comparison card | separate editorial line | Merge |
| **YoY bars** | **12 month-pairs, this year vs last, truncated at elapsed month** | **Missing** | Build + backend |
| Movers | Dotted rows + "Tümünü Nabız'da gör" CTA | rows, no CTA | Add CTA |
| Two-up tiles | Yaklaşan / Bütçe riski side by side | one full-width chip | Rebuild |

### 3.2 Rapor (`rapor`) — `MobileOzetTab.tsx` vs `ReportView.swift`

Present on both: search, missing-payee flow, cumulative card, donut, category
list + show-all, weekly recap. iOS additionally has PDF share (native-only win).

Missing on iOS:
- **`ReportBriefEntryCard`** — the brief entry point; `reportBrief` is not in the
  mobile payload at all.
- **Category icons + muted palette** — web maps category name → Lucide icon
  (`getCategoryIcon`) and assigns from a 12-color muted palette. iOS draws a
  plain accent dot.
- **Badges** — `B` (user-defined budget active) and `AŞTI` (over budget).
- **Trend %** — `▲ 12.4%` when `|trendPct| >= 5`.
- **`MobileTopPayeesCard`** — top 6 merchants across all categories with rank,
  category caption, and mini bars.
- **`MobileCategoryDetailSheet`** — full-screen: spend-vs-budget bar,
  previous-period two-bar comparison, full merchant list, 25 transactions.
  This is the single largest missing screen.
- Prose line: "Harcamaların en çok X, Y, Z kategorilerinde yoğunlaştı."

Note the preview counts differ: web shows 8 (`REDESIGN_CATEGORY_PREVIEW_COUNT`),
iOS shows 8 (`previewCount`). ✅ Already aligned.

### 3.3 Nabız (`analiz`) — `MobileAnalizTab.tsx` vs `AnalysisView.swift`

**This tab has the biggest functional hole.** Web's centrepiece is
`MobilePulseCards` — four tagged cards derived from `monthlyIntelligence`:

| Tag | Source | Content |
| --- | --- | --- |
| `SIÇRAMA` | top riser in `spendingDrivers` | "%N arttı" + this-period total + txn count |
| `ANOMALİ` | first high/watch `anomalyTimeline` event | title, description, amount |
| `KÜÇÜK KAÇAK` | `merchantBehavior` w/ ≥4 txns | "N işlemde ₺X" + per-transaction average |
| `KAZANÇ` | top saver in `spendingDrivers` | "%N tasarruf" + delta |

Plus `MonthlyIntelligencePanel` (compact) below.

**`monthlyIntelligence` is not in the mobile bootstrap payload.** Neither card
set can be built until §4 lands. `ROADMAP.md` Phase 5 marked this "deferred" —
it is now load-bearing for the design and must be un-deferred.

Also missing: the tone-segmented pulse lead sentence, weekend-accented weekday
bars with the "ort. ₺X" average label, the busiest-day sentence, and the
stacked-bar + initial-avatar treatment of "Kim Harcadı" (iOS has the data, but
renders plain progress bars).

### 3.4 Gelecek (`plan`) — `MobileGelecekTab.tsx` vs `PlanView.swift`

| Element | Web | iOS | Action |
| --- | --- | --- | --- |
| Narrative lead | 14-day total + fixed portion | none | Build |
| Hero | "Önümüzdeki 14 gün", 32px mono, payment count | Total/avg stat cards | Rebuild |
| Breakdown | **Sabit / Değişken / Tahmin** tiles | none | Build |
| Months chart | Hand-rolled bars, value label above each, month+`yy` labels, tap-to-select | Swift Charts `BarMark` + tap overlay | Add value labels + year |
| Calendar | **Grouped**: Bu hafta / Bu ayın devamı / Daha sonra | flat list | Build |
| Row | Days-until badge tile, "Tekrarlayan" pill, status text (Hazır / Bakiyeyi kontrol et / Planlanmadı) | payee + category + date | Rebuild |
| Empty state | "Yaklaşan ödeme yok" + explanation | present ✅ | — |

`Tahmin` uses `historicalMonthlyAverage`, which is also not in the mobile payload.

✅ Bug found while auditing and **fixed 2026-07-28**: `PlanView.next30Items`
took `months.flatMap(\.items).prefix(next30DaysCount)`, trusting that the first
*N* items by array order were the next-30-days items. Now filtered by actual
date through the new `DayKey` helper in `Formatters.swift`.

### 3.5 Asistan (`zeka`) — `MobileZekaTab.tsx` vs `IntelligenceView.swift`

Structurally the closest of the five. Differences:

- **Q&A presentation** — web renders **chat bubbles** (user right, accent
  gradient, white text; assistant left, bordered, "Zeka" label). iOS renders
  symmetric cards.
- **Composer** — web has a sticky bottom `MobileAsistanComposer` with
  **suggestion chips** ("Neden bu ay daha fazla harcadım?", "Nerede tasarruf
  edebilirim?", "Bütçe içinde kalacak mıyım?", "Yaklaşan ödemelerim neler?")
  shown when history is empty. iOS has an inline form, no suggestions.
- **History cap** — web 3, iOS 20. Pick one (iOS's 20 is better; align web).
- Hero delta is underlined on web (2px, 3px offset).
- iOS keeps copy/share + deterministic fallback — **native wins, keep both**.

---

## 4. Backend payload gap (`server/mobileReportBootstrap.js`)

Schema is at v2 (451 lines). These fields are needed for the work above and do
not exist yet:

| Field | Needed by | Notes |
| --- | --- | --- |
| `monthlyIntelligence` | Nabız pulse cards + intelligence panel | Largest item. Web computes this server-side already — reuse, don't reimplement. |
| `ytd.monthlySeries` | Özet year-over-year bars | `{ current[12], previous[12], elapsedMonths, currentYear, previousYear }` — mirror `YtdMonthlySeries` in `types.ts:287`. `buildYtd` already loads 2 years of transactions, so this is a cheap bucket-and-sum on data already in hand. |
| `reportBrief` | Rapor brief card, Asistan DESEN insight | |
| `budgetPace` | Özet budget status card | `{ spent, budgetTotal, usedPct, pacePct, daysLeft, dailyAllowance, isAhead }`. Web derives client-side from `useEffectiveBudget`; mobile has no equivalent, so compute server-side. |
| `historicalMonthlyAverage` | Gelecek "Tahmin" tile | |
| `categories[].trendPct` | Rapor trend arrows | Derivable on-device from `previousAmountValue` — no backend change strictly required. |
| `categories[].color` | Rapor icon tint | Or assign from a bundled Swift palette by index (web uses index-based `MUTED_PALETTE`). Prefer the Swift-side palette — fewer bytes, same result. |

Bump `MOBILE_SCHEMA_VERSION` to 3, extend `Tests/Fixtures/bootstrap-v2.json`
(add a `bootstrap-v3.json`, keep v2 for the back-compat decode test), and keep
every new field **optional** in `Models.swift` so an older server keeps working.

---

## 5. Effort shape

| Phase | Scope | Depends on | Rough size |
| --- | --- | --- | --- |
| 12 | Design system: themes, typography, motion | — | Large |
| 13 | Backend v3 payload | — | Medium |
| 14 | Shell: tabs, header, filter, theme sheet | 12 | Medium |
| 15 | Özet + Rapor + category detail | 12, 13, 14 | Large |
| 16 | Nabız + Gelecek + Asistan | 12, 13, 14 | Large |
| 17 | Native-only features (§7) | 12 | Elastic |
| 18 | QA sweep, device verification, TestFlight | all | Medium |

12 and 13 have no dependency on each other and can run concurrently. 15 and 16
can run concurrently once 14 lands.

---

## 6. Verification

Every phase must end green on:

```bash
npm run test:mobile
```

```bash
xcodebuild -project apps/ios-native/HarcamaTakip.xcodeproj -scheme HarcamaTakip -destination 'platform=iOS Simulator,name=iPhone 17 Pro' test
```

Plus the established simulator screenshot loop:
`-uiPreview -tab <ana|rapor|analiz|plan|zeka>` seeds `DemoData` and opens
directly on a tab (DEBUG only, Release-excluded).

⚠️ **Blocked right now:** `xcode-select -p` points at
`/Library/Developer/CommandLineTools`, so `simctl` and iOS `xcodebuild` are
unavailable. `/Applications/Xcode-beta.app` is installed. Needs (your password,
so it can't be scripted here):

```bash
sudo xcode-select -s /Applications/Xcode-beta.app/Contents/Developer
```

`xcodegen` is also not installed — only needed if `project.yml` targets change.

---

## 7. Native-only: what iOS can do that the web cannot

Parity is the floor, not the ceiling. Ranked by *impact ÷ effort*.

### 7.1 Liquid Glass, properly (iOS 26)

The app already calls `.glassEffect(.regular.tint(_:), in:)` and
`.buttonStyle(.glass/.glassProminent)` in `Glass.swift` and `RootView.swift`, so
the foundation is there — but it is used as "a nicer card background". The
material's actual point is that glass elements **merge, morph and separate** as
the UI changes, and none of that is in use.

1. **`GlassEffectContainer` + `glassEffectID`** — the marquee one. Wrap the
   category list in a container and give each row a `glassEffectID` in a shared
   `@Namespace`. Tapping a category then *morphs* that row's glass into the
   full-screen detail (§3.2) instead of covering it with a modal. Two glass
   elements moving close together fuse and separate like mercury. This single
   effect is the strongest "this is not a website" signal available, and it
   lands exactly on the screen we have to build anyway.
2. **Minimizing tab bar** — `.tabBarMinimizeBehavior(.onScrollDown)`. The tab
   bar shrinks to a floating glass pill as content scrolls and re-expands on
   scroll up, giving the content the full screen. The web fakes the reverse of
   this with its compacting header; iOS gets the real thing for one modifier.
3. **Search as a tab role** — a `Tab(role: .search)` turns the Rapor search into
   a glass field that morphs out of the tab bar, replacing the inline
   `searchField` capsule.
4. **`.scrollEdgeEffect`** — content dissolving under the header instead of the
   web's hard 1px hairline. Directly replaces `--ledger-hairline` on the sticky
   container.
5. **Interactive glass on filter chips** — `.glassEffect(.regular.interactive())`
   makes the person/date/account chips deform and bounce under the finger.
6. **`.backgroundExtensionEffect()`** — the theme background bleeds under the
   status bar and into the iPad sidebar rather than stopping at a hard edge.

> API-surface caveat: these names are from the iOS 26 SDK. Confirm each against
> the installed SDK when implementing rather than trusting this list — Xcode
> here is a **beta**, and glass APIs moved during the 26 cycle.

### 7.2 On-device intelligence (Foundation Models) — **adopted**

**Yes, this is implementable.** iOS 26 ships the **Foundation Models**
framework: the on-device model behind Apple Intelligence, exposed to third-party
apps. No API key, no per-query cost, no network, and `@Generable` gives typed
structured output instead of prose you have to regex.

For a *family finance* app this is a category difference, not a nice-to-have:
spending data never leaves the phone, and answers work in airplane mode.

**But it does not fully replace Gemini, and the plan should not pretend it
does.** Two real constraints:

- **Device support.** Foundation Models requires an Apple Intelligence-capable
  device. Older iPhones return an unavailable model and must fall back. Check
  `SystemLanguageModel.default.availability` and route accordingly — never
  assume the model is there. (All three target phones are iOS 26+, but confirm
  the *hardware* is Apple Intelligence-capable before assuming the on-device
  tier is reachable for everyone.)
- **Capability.** It is a small on-device model with a modest context window —
  strong at summarizing, classifying and answering grounded questions over data
  you hand it, weaker at long multi-step reasoning over a large report than a
  frontier model. The report payload will need trimming to fit, not dumping.

**So: three tiers, not a swap.**

| Tier | Handles | Route |
| --- | --- | --- |
| 1 · On-device | The four canned suggestions and most "why did X go up?" questions — grounded, short, over data already on the phone | Foundation Models |
| 2 · Server | Long or open-ended questions, and every device without Apple Intelligence | existing `/api/ai/generate` |
| 3 · Deterministic | Both unavailable | existing `deterministicSummary()` — already built |

Tier 3 already exists in `IntelligenceView.swift`, so this is additive: tier 1 is
new, tier 2 is what ships today, tier 3 stays as the floor.

Secondary win: `@Generable` lets the four insight cards (§3.5) and the Nabız
pulse cards (§3.3) be generated as *typed structs* with `@Guide` constraints,
rather than assembled from string interpolation as they are now.

> Verify `SystemLanguageModel` / `LanguageModelSession` / `@Generable` against
> the installed SDK before building — same beta caveat as §7.1.

### 7.3 Motion the web can't match

- **`.contentTransition(.numericText())`** — true odometer digit rolling.
  `useCountUp` is a 550ms interpolation of the whole number; this animates each
  digit independently. Strictly better, and *less* code than the web version.
- **`.scrollTransition`** — cards that scale/fade as they enter the viewport,
  tied to actual scroll position rather than a fire-once CSS keyframe.
- **`.navigationTransition(.zoom)`** — the category row physically expanding
  into its detail screen.
- **`PhaseAnimator` / `KeyframeAnimator`** — the pulsing pace marker and bar
  entrances, with real spring physics instead of cubic-bezier approximations.
- **`.sensoryFeedback`** — haptic ticks while scrubbing the comparison chart.
  There is no web equivalent on iOS Safari at all.

### 7.4 Off-app surfaces

7. **Live Activity + Dynamic Island** — a countdown to a large upcoming payment
   ("Kira · 3 gün · ₺28.000") live on the Lock Screen. The `upcoming` payload
   already has everything needed. Genuinely impossible on web.
8. **Control Center / Action Button control** (`ControlWidget`) — one press to
   see today's spend or jump into the report.
9. **Interactive widgets** — the widget exists but is static. `AppIntent`
   buttons let it switch person filter or mark a payment seen without opening
   the app.
10. **StandBy mode** — the medium widget as a bedside spend display.
11. **Apple Watch app** — month-to-date on the wrist + a complication.
12. **Spotlight via App Intents** — typing "Migros" in Spotlight jumps straight
    to that merchant's transactions. ⚠️ Siri App Shortcuts were explicitly
    dropped on 2026-07-11; this is adjacent enough that it needs your re-confirm
    before building.

### 7.5 Native affordances

13. **VoiceOver Audio Graphs** (`.accessibilityChartDescriptor`) — charts become
    *audible* tone sweeps. No web equivalent exists.
14. **`.privacySensitive()` + redaction** — amounts auto-blur in the app
    switcher. Complements the existing Face ID lock.
15. **Receipt scanning** — VisionKit `DataScannerViewController` to read a
    receipt total straight into a transaction.
16. **iPad `NavigationSplitView`** — same codebase, real tablet layout.
17. **Handoff / Universal Links** — continue on the web app from the phone.
18. **Swift Charts properly** — `chartXSelection` with rule marks and haptic
    scrubbing, `chartScrollableAxes` for a scrollable 24-month history. The web
    hand-rolls SVG paths; every one of these is free here.

### 7.6 Explicitly not recommended

- **FinanceKit** — Apple Card/Cash only, requires a special entitlement, and the
  data comes from YNAB. No fit.
- **Siri App Shortcuts** — dropped by decision on 2026-07-11. Listed under §7.4
  item 12 only because Spotlight indexing shares the App Intents plumbing.

---

## 8. Decisions (settled 2026-07-28)

> **Standing rule:** where the native iOS way and any other approach disagree,
> **native wins.** Don't stop to ask when a parity gap has an obvious native
> answer — take it and note the divergence here. Only raise it when going native
> would drop user-visible *functionality* the web has, not merely change how it
> looks.

1. **Platform idiom over pixel parity — decided: native.** The native minimizing
   Liquid Glass tab bar replaces the web's custom bar with its sliding pill.
   Same for sheets, navigation and search. §7.1 items 2–3 only exist on the
   native path; a pixel-copied web tab bar forfeits them.
2. **Dark mode — decided: system-driven.** The theme picker's light/dark toggle
   is **dropped**. A theme family is chosen by the user; the light or dark face
   is picked by the system trait (`colorScheme`). Consequences:
   - `Theme.swift` still needs both faces per family (§1.1) — only the *manual
     selector* goes away, not the palettes.
   - Drop `.preferredColorScheme(...)` from `RootView`; the app follows the
     device instead of forcing a scheme from the theme.
   - `ThemeModeToggle` has no iOS counterpart. `MobileThemeSheet`'s iOS version
     is the 8-card grid alone.
   - Bonus: the iOS app picks up the system's scheduled/automatic dark mode for
     free, which the web toggle cannot do.
3. **On-device AI — decided: adopt, tiered.** See §7.2 for the routing rules and
   the device-support caveat.
4. **Fonts — bundle all 8 OFL trios.** Bundling custom fonts is entirely normal
   on iOS, so the standing rule doesn't push either way; the deciding factor is
   that the theme picker renders each theme's name in its own face, making
   substitution visible in the product rather than hidden. ~2–4 MB.
5. **Scope of §7.** 17.1–17.4 this round; 17.5–17.6 after TestFlight.

---

## 9. Reference map

| Web | iOS |
| --- | --- |
| `components/report/mobile/MobileLedgerLayout.tsx` | `Sources/RootView.swift` |
| `components/report/mobile/MobileSummaryInsightsTab.tsx` | `Sources/SummaryView.swift` |
| `components/report/mobile/MobileOzetTab.tsx` | `Sources/ReportView.swift` |
| `components/report/mobile/MobileAnalizTab.tsx` | `Sources/AnalysisView.swift` |
| `components/report/mobile/MobileGelecekTab.tsx` | `Sources/PlanView.swift` |
| `components/report/mobile/MobileZekaTab.tsx` | `Sources/IntelligenceView.swift` |
| `utils/themes.ts` | `Sources/Theme.swift` |
| `index.css` (ledger tokens + keyframes) | `Sources/Theme.swift`, `Sources/Glass.swift` |
| `utils/summaryInsights.ts` | *(to be ported)* |
| `server/mobileReportBootstrap.js` | `Sources/Models.swift`, `Sources/APIClient.swift` |
