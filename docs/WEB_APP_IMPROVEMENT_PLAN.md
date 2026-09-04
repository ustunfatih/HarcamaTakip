# HarcamaTakip Web App — Improvement Plan

**Audit date:** 4 September 2026
**Audited commit:** `c6d3046` (main)
**Scope:** the React/Vite web PWA (`App.tsx`, `components/`, `hooks/`, `utils/`, `index.css`, `styles/`) plus the API/server layer it depends on (`api/`, `server/`, `vercel.json`). The SwiftUI app under `apps/ios-native` is out of scope.

Every claim below was verified against the code and against a real production build (`npx vite build`) at audit time. Where a number is quoted, it came from that build. **Re-verify before you change anything** — the repo may have moved on.

---

## 0. How to work through this document

### 0.1 Branch plan

Three branches, executed in this order. Do **not** mix concerns across branches — each gets its own PR.

| Order | Branch | Covers | Why this order |
|-------|--------|--------|----------------|
| 1 | `claude/design-pass` | Tasks D1–D9 | D1 changes type sizes app-wide; everything else visual should land on top of it, not underneath |
| 2 | `claude/performance-pass` | Tasks P1–P6 | Some perf work touches files D-tasks edit (`ReportView.tsx`, `vite.config.ts`); rebasing onto a merged design branch avoids conflicts |
| 3 | `claude/security-pass` | Tasks S1–S6 | Independent of the other two; server/API files only, except S1 |

Branch off the latest `main` each time. If the previous PR has not merged yet, branch off the previous branch and say so in the PR description.

**Appendix C carries a ready-to-paste opening prompt for each of the three branches.** Use those to start each session rather than improvising a brief.

### 0.2 Commands you will need

```bash
npm ci                    # first time only
npm run dev               # local dev server (Vite, port 5173)
npm test                  # custom runner: node ./scripts/run-tests.cjs
npm run build             # tsc && vite build — MUST pass before every commit
npm run perf:budget       # bundle budget gate (see 0.3)
npm run build:budget      # build + budget in one go
npm run build:analyze     # writes stats.html for chunk inspection
npm run a11y:contrast-audit
```

### 0.3 Hard gates — do not break these

1. **`npm run build` must pass.** It runs `tsc` first, so type errors block the build.
2. **`npm test` must pass.** In particular `tests/reliability/viteChunkingContract.test.ts` asserts on the *literal source text* of `vite.config.ts`. If you edit that file, these exact substrings must survive:
   - `function getNodeModulePackageName`, `function getVendorChunkName`
   - `const packageName = getNodeModulePackageName(id)`, `return getVendorChunkName(packageName)`
   - `return 'framework'`, `return 'charts'`, `return 'motion'`, `return 'icons'`, `return 'vendor-misc'`
   - `if (id.includes('/components/DeneyselTab')) return 'tab-deneysel'`
   - `if (id.includes('/components/GelecekTab')) return 'tab-gelecek'`
   - `return undefined`, `resolveDependencies`
   - `!dep.includes('/tab-deneysel-')`, `!dep.includes('/tab-gelecek-')`, `!dep.includes('/charts-')`, `!dep.includes('/motion-')`, `!dep.includes('/ai-')`, `!dep.includes('/pdf-')`
3. **`npm run perf:budget` must pass.** Thresholds live in `scripts/check-bundle-budget.cjs`:
   - `MAX_TOTAL_CSS_KB = 220` — **current CSS is 219.41 KB. You have 0.6 KB of headroom.** Any task that adds CSS must remove at least as much. Task D1 and Task P5 are the two that matter here; do P5's dead-CSS deletion first if D1 pushes you over.
   - `MAX_INITIAL_JS_KB = 650`, `MAX_INITIAL_CHUNK_KB = 260`, `MAX_TOTAL_JS_KB = 3500`, `MAX_TOTAL_FONT_KB = 1100`.

### 0.4 Baseline build output (audit time, gzip in parentheses)

```
index.css                219.41 kB (33.10 kB)   <- single render-blocking stylesheet
pdf (pdfmake)          1,827.52 kB (814.78 kB)  <- correctly lazy, ignore
charts (recharts)        364.82 kB (105.17 kB)
framework (react)        178.68 kB (56.48 kB)
motion (framer-motion)   125.35 kB (40.87 kB)
index (app)              112.81 kB (35.83 kB)
ReportView                65.30 kB (15.94 kB)
DesktopLedgerLayout       57.92 kB (14.93 kB)
vendor-misc               45.95 kB (13.62 kB)
SoundPreferenceToggle     37.45 kB (12.18 kB)   <- uisfx, eagerly loaded
icons (lucide)            20.28 kB (7.25 kB)
```

Record the same table in each PR description, before and after.

### 0.5 Ground rules

- **Make the smallest change that fixes the stated problem.** Do not refactor adjacent code, rename things, or "improve" files you were not sent to.
- **Do not delete or weaken a test to make it pass.** If a test genuinely encodes stale behaviour, say so in the PR and leave it.
- **Turkish UI strings stay Turkish.** Match the surrounding tone. Never machine-translate existing copy.
- **Theme tokens only.** Colours come from `--ledger-*` / `--theme-*` custom properties (see `utils/themes.ts`). Never hardcode a hex value in a component.
- **`utils/themes.ts` and `public/theme-init.js` are mirrors of each other.** If you touch theme data in one, update the other — there is no generator.
- If a task turns out to be wrong or already fixed, **stop and report it** rather than inventing a substitute.
- **Tick the tracker in §0.6** as part of the same commit that implements a task, filling in the commit SHA. A task is done only once its verification step passed.

---

### 0.6 Task status tracker

**Keep this current.** When you finish a task, tick its box and fill in the commit/PR
column in the same commit that implements it. A task counts as done only when its
verification step passed — not when the code was written.

Status as of 4 September 2026: **0 of 21 tasks implemented.** The plan has been
written and merged; no task in it has been started.

#### Branch 1 — design (`claude/design-pass`)

| Done | Task | Summary | Landed in |
|:---:|---|---|---|
| [ ] | **D1** | Restore Tailwind theme config — 178 dead `text-hig-caption2` uses + visual pass | — |
| [ ] | **D2** | Mobile tab bar leaks onto desktop layout at ≥1280px | — |
| [ ] | **D3** | Give tab switching a real transition + interactive swipe | — |
| [ ] | **D4** | Base sheet has enter animation but no exit; add drag-to-dismiss | — |
| [ ] | **D5** | Lite-mode suppression never reaches portalled UI | — |
| [ ] | **D6** | Lite mode fires on far too many devices | — |
| [ ] | **D7** | Motion tokens exist in docs but not in code | — |
| [ ] | **D8** | A11y: tablist semantics, focus trap, layout-animating pill | — |
| [ ] | **D9** | Delete 26 unreferenced components | — |

#### Branch 2 — performance (`claude/performance-pass`)

| Done | Task | Summary | Landed in |
|:---:|---|---|---|
| [ ] | **P1** | Framer Motion ships in full on mobile critical path (~25–30 KB gzip) | — |
| [ ] | **P2** | Recharts (105 KB gzip) blocks the desktop layout | — |
| [ ] | **P3** | Both layouts mount simultaneously on desktop | — |
| [ ] | **P4** | `uisfx` loads eagerly even when sound is off (12 KB gzip) | — |
| [ ] | **P5** | 219 KB of CSS in one render-blocking stylesheet | — |
| [ ] | **P6** | Report computation on the main thread (measure first) | — |

#### Branch 3 — security (`claude/security-pass`)

| Done | Task | Summary | Landed in |
|:---:|---|---|---|
| [ ] | **S1** | Gemini API key embedded in the public client bundle | — |
| [ ] | **S2** | No rate limiting on login in production | — |
| [ ] | **S3** | `/kisi/:token` unauthenticated, unthrottled, leaks its token | — |
| [ ] | **S4** | No security headers on the Vercel deployment | — |
| [ ] | **S5** | YNAB proxy marks financial data publicly cacheable | — |
| [ ] | **S6** | Sessions cannot be revoked (decision required — see task) | — |

#### Work done outside this plan

Recorded here so the tracker reflects reality, but **not** part of the 21 tasks:

| Done | Item | Summary | Landed in |
|:---:|---|---|---|
| [x] | Dependency scan | `browserslist` 4.28.4 → 4.28.8, clearing GHSA-73wf-gq98-2v4g and GHSA-c83g-rgw3-j3cx (both CVSS 7.5). The `osv-scan` CI check was already red on `main`; fixed while opening this plan's PR. | `a0a61f0` (PR #302) |

#### Known pre-existing failure, deliberately not fixed

| Item | Detail |
|---|---|
| Service worker contract test | `tests/reliability/serviceWorkerContract.test.ts:34` pins the literal `const CACHE_VERSION = 'v10';` while `public/sw.js:10` has been `v11` since commit `4f997a9`. Red on `main`, not run by any GitHub workflow, so it blocks nothing. Bumping the assertion would make it pass but leaves the brittleness — it breaks again on every legitimate cache-version bump. Owner decision required. |

---

# BRANCH 1 — `claude/design-pass`

Design is the top priority. Tasks are ordered so the riskiest (D1) lands first while the tree is clean.

---

## D1 — Restore the Tailwind theme config (178 dead typography classes)

**Priority: critical. This is the single highest-impact item in the document.**

### The problem

`index.css` line 7 uses Tailwind v4 (`@import 'tailwindcss';`). Tailwind v4 **ignores a v3-style JS config unless the CSS explicitly loads it** with an `@config` directive. `index.css` has no `@config`, no `@theme`, and no `@source`. Therefore the entire `tailwind.config.js` (10 KB: colours, the HIG type scale, shadows, keyframes, animations) has never been applied.

Verified against the built CSS (`dist/assets/index-*.css`):

| Class | Uses in code | Rules emitted |
|---|---|---|
| `text-hig-caption2` | **178** | **0** |
| `bg-dss-background` | 2 (`index.html` `<body>`) | 0 |
| `text-dss-label` | 2 (`index.html` `<body>`) | 0 |
| `selection:bg-dss-primary` | 1 (`index.html` `<body>`) | 0 |
| `animate-slide-down` | 1 (`components/OfflineBanner.tsx:83`) | 0 |

Consequence: 178 elements that should render at **11px / 13px line-height / weight 400** currently inherit whatever their parent sets. The `<body>` background/text colours declared in `index.html` do nothing (the visible background comes from `--ledger-bg` inline styles set by `theme-init.js`). The offline banner has no entrance animation.

Notably, `animate-fade-in`, `animate-pulse`, `animate-spin` and `animate-slide-up` **do** work — they are hand-written in `index.css`, not inherited from the config. Do not assume every Tailwind-looking class is broken; only the five above are.

### Why NOT to just add `@config`

Adding `@config "./tailwind.config.js";` would restore all of it — and emit hundreds of utilities for colour namespaces (`neo.*`, `primary.*`, `accent.*`, `ios.*`, `dss.*`), shadows, and keyframes that nothing uses. With **0.6 KB of CSS budget headroom**, that will fail `npm run perf:budget`. It would also silently activate `darkMode: 'class'`, which conflicts with the existing `@custom-variant dark (...)` on line 8 of `index.css`.

**Take the surgical route instead.**

### Steps

1. Confirm the finding still holds before changing anything:
   ```bash
   npm run build
   grep -c "text-hig-caption2" dist/assets/*.css     # expect 0
   grep -rho "text-hig-caption2" --include=*.tsx . | grep -v node_modules | wc -l   # expect ~178
   ```
   If the first number is not 0, this task is already done — stop and report.

2. In `index.css`, immediately after the `@custom-variant dark (...)` line (line 8), add a `@theme` block defining **only** the tokens that are actually used:

   ```css
   @theme {
     --text-hig-caption2: 11px;
     --text-hig-caption2--line-height: 13px;
     --text-hig-caption2--font-weight: 400;
   }
   ```

   Verify with `npm run build && grep -c "text-hig-caption2" dist/assets/*.css` that a rule is now emitted. Tailwind v4's `@theme` namespace for font sizes is `--text-*`; if the generated utility does not appear, fall back to a hand-written rule in `index.css` instead:
   ```css
   .text-hig-caption2 { font-size: 11px; line-height: 13px; font-weight: 400; }
   ```
   Either is acceptable. The hand-written version is ~70 bytes and guaranteed to work; prefer it if `@theme` gives you any trouble.

3. **Visual pass — this is the part that matters.** Restoring the class shrinks text in 178 places at once. Run the app (`npm run dev`) and walk every surface, comparing before/after:
   - Mobile (375×812 viewport in devtools): all five tabs — Ana, Rapor, Analiz, Plan, Zeka. Header, filter row, category rows, insight cards, tab bar labels.
   - Desktop (1440×900): the `DesktopLedgerLayout` — hero trend card, category table, right rail, category drawer.
   - Every sheet: theme sheet, date-range sheet, report brief, budget settings, missing-payee, notification centre, command palette.
   - Both light and dark, in at least two themes (`kagit` and `contra` — contra has its own radius/shadow overrides).

   For each place where 11px now looks **too small** (dense financial rows, secondary labels under a number, badge text), do not revert D1 — instead change that specific element to a larger, real utility (`text-xs` = 12px, `text-sm` = 14px) or a `--ledger-*`-driven inline size consistent with its neighbours. Record in the PR body which components you resized and why.

4. Fix the `<body>` classes in `index.html`. They currently read:
   ```html
   class="bg-dss-background dark:bg-black text-dss-label dark:text-white transition-colors duration-300 selection:bg-dss-primary selection:text-white overscroll-none"
   ```
   `bg-dss-background`, `text-dss-label` and `selection:bg-dss-primary` emit nothing. Replace them with theme-token-driven CSS in `index.css` so the body honours the active theme rather than a hardcoded iOS grey:
   ```css
   body {
     background: var(--ledger-bg);
     color: var(--ledger-ink-1);
   }
   body ::selection { background: var(--theme-accent); color: var(--ledger-bg); }
   ```
   and reduce the `<body>` class list to `class="transition-colors duration-300 overscroll-none"`. Check that no theme regresses — `theme-init.js` sets `--ledger-bg` before first paint, so there should be no flash.

5. Fix `animate-slide-down` in `components/OfflineBanner.tsx:83`. Either add the keyframe to `index.css` next to the existing `animate-slide-up` definition, or swap the class for the existing `animate-slide-up`/`animate-fade-in`. A banner that slides down from the top edge is the correct motion; prefer adding the keyframe.

6. Decide the fate of `tailwind.config.js`. After this task it is still not loaded and still misleading. **Do not delete it in this branch** (it is 10 KB of design intent and several tasks below reference its values). Instead add a comment block at the top:
   ```js
   /**
    * NOTE: Tailwind v4 does NOT load this file. index.css uses `@import 'tailwindcss'`
    * with no `@config` directive, so everything below is reference-only design intent.
    * Tokens that are actually applied live in index.css (@theme block + hand-written rules).
    * Do not add tokens here expecting them to work.
    */
   ```

### Verification

- `npm run build && npm run perf:budget` — CSS total must stay under 220 KB.
- `npm test`
- Screenshots of at least mobile Ana tab and desktop ledger, light + dark, before and after, in the PR body.

### Risk

Medium-high visual churn, zero functional risk. If the visual pass reveals that 11px is wrong for most of the 178 sites, the correct response is to change the *class* used at those sites, not to leave a class that does nothing.

---

## D2 — Mobile tab bar leaks onto the desktop layout

### The problem

`components/report/mobile/MobileTabBar.tsx` renders through `createPortal(tabBar, document.body)`. `components/ReportView.tsx` wraps `<MobileLedgerLayout>` in `<div className="xl:hidden">` — but a portal's DOM lives on `<body>`, outside that wrapper, so the wrapper's `display: none` cannot reach it. Nothing in `index.css` hides `.ledger-tab-bar` at `min-width: 1280px`; the only rule touching it is `body[data-modal-open='true'] .ledger-tab-bar { display: none }` at `index.css:3489`.

Result: at viewports ≥1280px the mobile bottom tab bar is painted, fixed, over the desktop layout, and is clickable.

### Steps

1. Reproduce: `npm run dev`, log in, widen the window past 1280px. Confirm the bar is there. (If it is not, stop and report — something else must be hiding it.)
2. Fix at the source, not with CSS. In `ReportView.tsx` you already track `isDesktopLayout` via `window.matchMedia('(min-width: 1280px)')` (line ~133). Pass that down, or better, combine with **task P3** which removes the double mount entirely. If you are doing D2 standalone, add a CSS rule next to the existing modal rule in `index.css`:
   ```css
   @media (min-width: 1280px) {
     .ledger-tab-bar { display: none; }
   }
   ```
   This is a safe stopgap. When P3 lands, the rule becomes redundant but harmless — leave it as defence in depth and note that in the P3 PR.
3. Audit for the same class of bug: any component that portals to `document.body` and relies on an ancestor class. Grep `createPortal` and check each call site. Known cases: `MobileTabBar`, `MobileLedgerSheet`, `ContextMenu`. Task D5 covers the `.ledger-lite` variant of this bug.

### Verification

Manual, at 1279px and 1281px, in both layouts, with and without a sheet open.

---

## D3 — Give tab switching a real transition

### The problem

`components/report/mobile/MobileLedgerLayout.tsx` computes `tabBody` in a `useMemo` and renders it directly. Switching tabs — by tapping the tab bar or by the swipe gesture in `handleTouchEnd` (lines ~120–139) — swaps the subtree instantly. There is no enter, no exit, no direction.

The swipe is also fully discrete: `handleTouchStart`/`handleTouchEnd` measure the gesture only at the end and jump. Nothing follows the finger.

Meanwhile `tailwind.config.js` defines `slide-left`, `slide-right`, `page-enter` and `stagger-1/2/3` for exactly this purpose, and they are used **zero times** in the codebase (and, per D1, would not work anyway).

The lazy-tab Suspense fallback is bare text: `<div className="px-4 py-10 text-center text-sm">Bölüm hazırlanıyor…</div>`.

This is the app's most-used interaction and currently its least polished.

### Steps

1. Wrap the tab body in Framer Motion's `AnimatePresence` with `mode="wait"` (or `mode="popLayout"` if you want overlap — test both, `wait` is safer with variable-height tabs).

2. Track direction. `TAB_ORDER` already exists (`['ana', 'rapor', 'analiz', 'plan', 'zeka']`). Keep a ref of the previous tab index; direction is `+1` if the new index is higher, `-1` if lower. Variants:
   ```tsx
   const tabVariants = {
     enter: (dir: number) => ({ x: dir > 0 ? 24 : -24, opacity: 0 }),
     center: { x: 0, opacity: 1 },
     exit:  (dir: number) => ({ x: dir > 0 ? -24 : 24, opacity: 0 }),
   };
   ```
   Use a small translate (24px, not a full screen width) — a full-width slide on a 5-tab bar feels sluggish and forces layout of off-screen content.

3. Durations: **220 ms enter, 160 ms exit**, easing `cubic-bezier(0.16, 1, 0.3, 1)`. This matches the "Standard (card, tab)" row of `docs/design-system/06-motion.md`. Read that document before choosing anything different, and use the tokens introduced in **D7**.

4. Respect reduced motion. `MobileLedgerLayout` receives `isLiteMode`. Also read Framer's `useReducedMotion()`. If either is true, set all durations to 0 (do not skip `AnimatePresence` entirely — that would fork the render path).

5. Make the swipe interactive. Replace the discrete touch handlers with a `motion.div` carrying `drag="x"`, `dragConstraints={{ left: 0, right: 0 }}`, `dragElastic={0.18}`, and an `onDragEnd` that commits the tab change when `offset.x` exceeds ~80px or `velocity.x` exceeds ~450. Keep `touchAction: 'pan-y'` on the container so vertical scrolling still works, and keep the existing guard that ignores gestures whose vertical component dominates (`Math.abs(offsetY) > Math.abs(offsetX) * 0.75`). Disable drag entirely when `isLiteMode` is true.

6. Replace the Suspense text fallback with a skeleton. `components/Skeleton.tsx` already exports `SkeletonCategoryList`, `SkeletonChart`, `SkeletonPieChart`, `SkeletonQuickStats`; `components/ui/Shimmer.tsx` exists too. Compose a per-tab skeleton that roughly matches each tab's real layout so the swap does not jump.

7. `MobileTabBar` currently calls `window.scrollTo({ top: 0, behavior: 'smooth' })` on every tab tap. Combined with a slide transition this reads as two competing motions. Change it to instant (`behavior: 'auto'`) when a tab transition is playing, or better: preserve each tab's scroll position in a ref keyed by tab id and restore it on return, falling back to 0 for a first visit. Preserving position is the native-feeling behaviour and is what users expect from a tab bar.

### Verification

Test on a real phone if possible, otherwise devtools touch emulation. Check: tap-switch, swipe-left, swipe-right, swipe-and-release-below-threshold (must spring back), swipe at the first and last tab (must resist, not switch), and all of it again with "Reduce motion" enabled in the OS.

---

## D4 — Sheets have an enter animation but no exit

### The problem

`components/report/mobile/MobileLedgerSheet.tsx` — the base sheet used by `MobileThemeSheet` and `MobileDateRangeSheet` — does `if (!isOpen || typeof document === 'undefined') return null;` and relies on the CSS class `.ledger-sheet-up` (`index.css:3434`, a 400 ms `ledgerSheetUp` keyframe) for entry. On close the component unmounts immediately: the sheet vanishes with no exit animation and the scrim pops out.

Meanwhile `ReportBriefSheet`, `BudgetSettingsSheet`, `MissingPayeeSheet` and `SubscriptionsDashboard` all use Framer `AnimatePresence` with proper exits. **The app has two different motion languages for the same UI primitive.**

The 400 ms entry also contradicts `docs/design-system/06-motion.md`, which specifies 240–280 ms for modals and sheets.

The grabber pill (the 36×4 rounded bar at the top) is `aria-hidden` decoration — it signals "drag me" and does nothing.

### Steps

1. Convert `MobileLedgerSheet` to `AnimatePresence`:
   - Scrim: `motion.div`, opacity `0 → 1`, 200 ms in / 160 ms out, easing `ease-out`.
   - Panel: `motion.div`, `y: '100%' → 0`, **260 ms** in with `cubic-bezier(0.32, 0.72, 0, 1)` (iOS sheet feel), **200 ms** out with `ease-in`.
   - Remove the `.ledger-sheet-up` class usage from this component. Leave the CSS rule in place until you have grepped for other consumers (`grep -rn "ledger-sheet-up" --include=*.tsx .`); delete it in **P5** if nothing else uses it.
2. Add drag-to-dismiss: `drag="y"`, `dragConstraints={{ top: 0, bottom: 0 }}`, `dragElastic={{ top: 0, bottom: 0.4 }}`, `onDragEnd` closing when `offset.y > 120 || velocity.y > 500`. This makes the grabber honest.
3. Add a focus trap and focus return — see **D6**, which covers all dialogs including this one.
4. Audit the other sheets for consistency of duration and easing, and align them to the same numbers via the D7 tokens. `ReportBriefSheet`, `BudgetSettingsSheet`, `MissingPayeeSheet`, `LedgerMobileCustomDateSheet`, `MobileCategoryDetailSheet`, `DesktopCategoryDrawer`, `NotificationCenterSheet`, `CommandPalette`, `FilterBottomSheet` (dead, ignore — see D9).
5. `hooks/useModalOpen.ts` refcounts `body[data-modal-open]` to hide the tab bar behind a sheet. With an exit animation the flag must not clear until the exit finishes, or the tab bar will pop back in mid-animation. Move the `useModalOpen(isOpen)` call so it stays true through the exit — the simplest correct approach is to keep the hook as-is but delay the unmount via `AnimatePresence`'s `onExitComplete`, or drive the flag from a local `isPresent` state.

### Verification

Open and close every sheet in the app, in both light and dark, watching for: scrim flashing, tab bar popping, panel jumping, and the sheet reappearing for one frame. Test drag-dismiss at slow and fast velocities and a drag that does not reach the threshold.

---

## D5 — Lite-mode animation suppression never reaches portalled UI

### The problem

`index.css:3438–3448` disables the ledger animation set under a `.ledger-lite` ancestor:
```css
.ledger-lite .ledger-rise, .ledger-lite .ledger-sheet-up, ... { animation: none !important; }
```
But `.ledger-lite` is applied to the layout `<div>` in `MobileLedgerLayout` (`className={isLiteMode ? 'ledger-lite' : undefined}`), while sheets and the tab bar are portalled to `<body>` — outside that subtree. The descendant selector cannot match them, so lite mode does not suppress their animation.

The `@media (prefers-reduced-motion: reduce)` block at `index.css:3450` uses bare selectors and is therefore unaffected — accessibility is fine; only the performance-driven path is broken.

### Steps

1. Move the flag to the document root. In `ReportView.tsx`, where `isLiteMode` is computed, add an effect:
   ```tsx
   useEffect(() => {
     document.documentElement.dataset.lite = isLiteMode ? 'true' : 'false';
   }, [isLiteMode]);
   ```
2. Change the CSS selectors from `.ledger-lite .ledger-sheet-up` to `:root[data-lite='true'] .ledger-sheet-up` (and likewise for every entry in that block).
3. Keep the `.ledger-lite` class on the layout div only if something else depends on it — `grep -rn "ledger-lite" --include=*.tsx --include=*.css .` first. If nothing else uses it, remove the class and the prop threading in a follow-up commit within this branch.
4. While you are here, `MobileTabBar` gates its pill transition on `isLiteMode` but never checks `prefers-reduced-motion` directly. With the root attribute in place, move that transition into CSS so both the media query and the attribute govern it uniformly.

---

## D6 — Lite mode fires on far too many devices

### The problem

`components/ReportView.tsx` (~line 104):
```tsx
const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
setIsLiteMode(Boolean(media.matches || lowCpu || lowMemory || nav.connection?.saveData));
```

`navigator.deviceMemory` is a coarse, capped signal — Chrome reports 4 on a very large share of perfectly capable Android phones, and Safari does not implement it at all. `hardwareConcurrency <= 4` catches most mid-range phones. In practice a large fraction of users silently lose every animation in the app, which is precisely the design quality this branch is trying to raise.

It also conflates two different things under one flag: "this user asked for less motion" (an accessibility preference) and "this device may be slow" (a performance heuristic).

### Steps

1. Split the flag into two:
   - `prefersReducedMotion` — from `matchMedia('(prefers-reduced-motion: reduce)')`, live-updating via a `change` listener (the current code reads `.matches` once and never re-checks).
   - `isLowPower` — the device heuristic.
2. Tighten the heuristic: `hardwareConcurrency <= 2`, drop the `deviceMemory` condition entirely (or raise it to `<= 2`), keep `connection.saveData`.
3. Map them to different behaviours rather than one kill switch:
   - `prefersReducedMotion` → no transforms, no slides; cross-fades only, or nothing.
   - `isLowPower` → keep transitions but drop the expensive ones: no `backdrop-filter` (there are 47 uses across `index.css` and `styles/glass.css`), no blur layers, no `Aurora`-style background animation, shorter durations.
4. Thread both through the same props you already thread `isLiteMode` through, and set both as root data attributes (`data-lite`, `data-reduced-motion`) per D5 so CSS can respond too.

### Verification

Force each combination via devtools (Rendering → Emulate CSS `prefers-reduced-motion`) and by temporarily hardcoding the flags. Confirm that a default desktop Chrome session gets full motion.

---

## D7 — Motion tokens exist in docs but not in code

### The problem

`docs/design-system/06-motion.md` specifies a duration scale (micro 100–130 ms, standard 180–220 ms, modal/sheet 240–280 ms, page 260–320 ms) and named easings (`smooth` = `cubic-bezier(0.16, 1, 0.3, 1)`, `bounce` = `cubic-bezier(0.34, 1.56, 0.64, 1)`).

There are **no** `--duration-*` or `--ease-*` custom properties anywhere in the codebase. Every component hardcodes its own values inline, and several contradict the doc:

| Where | Value | Doc says |
|---|---|---|
| `index.css:3434` `.ledger-sheet-up` | 400 ms | 240–280 ms |
| `MobileTabBar.tsx` pill | 340 ms `cubic-bezier(0.3, 1.25, 0.5, 1)` | 180–220 ms |
| `MobileTabBar.tsx` button | 180 ms `ease` | ok |
| `App.tsx` boot card | 650 ms `cubic-bezier(0.34,1.56,0.64,1)` | — |
| `index.css:3435` `.ledger-detail-in` | 340 ms | — |
| `ReportView.tsx` root | `duration-700` colour transition | — |

### Steps

1. Add the scale to `index.css` at `:root` (this is a handful of bytes — safe for the CSS budget):
   ```css
   :root {
     --ease-smooth: cubic-bezier(0.16, 1, 0.3, 1);
     --ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
     --ease-sheet:  cubic-bezier(0.32, 0.72, 0, 1);
     --duration-micro: 120ms;
     --duration-standard: 200ms;
     --duration-sheet: 260ms;
     --duration-page: 280ms;
   }
   @media (prefers-reduced-motion: reduce) {
     :root { --duration-micro: 0ms; --duration-standard: 0ms; --duration-sheet: 0ms; --duration-page: 0ms; }
   }
   ```
   The media-query override is the cheap win: every consumer that uses the token gets reduced-motion support for free.
2. Export the same numbers from a TS module for Framer Motion consumers — `components/report/desktop/ledgerMotion.ts` already exists and is the natural home. Add `DURATION` and `EASE` constants there and import them in the motion components rather than typing literals.
3. Migrate the hardcoded values listed in the table above to the tokens. Do not migrate every transition in the codebase in this branch — start with the sheet, the tab bar, and the tab transition from D3. Note remaining offenders in the PR body as follow-up.

---

## D8 — Accessibility gaps in the interactive chrome

Three separate, verified defects. Fix all three in one commit.

### D8a — Broken tablist semantics

`components/report/mobile/MobileTabBar.tsx` renders a `<nav aria-label="Rapor bölümleri">` whose children carry `role="tab"`. A `role="tab"` must be inside a `role="tablist"`; without it, screen readers do not announce position ("2 of 5") or treat the group as tabs.

Each button also carries `aria-controls={`panel-${tab.id}`}` — **and no element with those ids exists.** The `<main>` in `MobileLedgerLayout` has no `id` and no `role="tabpanel"`.

Fix:
- Add `role="tablist"` to the `<nav>` (keep the `aria-label`).
- Give the `<main>` in `MobileLedgerLayout` `id={`panel-${activeTab}`}`, `role="tabpanel"`, `tabIndex={0}` and `aria-labelledby` pointing at the active tab button (give the buttons `id={`tab-${tab.id}`}`).
- Implement arrow-key navigation between tabs (Left/Right move focus, Home/End jump to first/last), which is the expected keyboard model for a tablist.

### D8b — No focus trap or focus return in any live dialog

`grep` for a focus trap finds exactly one implementation, in `components/ShareWarningModal.tsx:64` — and that component is **dead code** (see D9). Every live sheet and modal lets Tab escape to the page behind it, and none returns focus to the trigger on close.

Affected: `MobileLedgerSheet` (theme + date sheets), `ReportBriefSheet`, `BudgetSettingsSheet`, `MissingPayeeSheet`, `MobileCategoryDetailSheet`, `NotificationCenterSheet`, `CommandPalette`, `DesktopCategoryDrawer`, `GoalCreationModal`, `DesktopThemeMenu`.

Fix: write one hook, `hooks/useFocusTrap.ts`, that:
- On open, records `document.activeElement` and moves focus to the dialog (or its first focusable child).
- Cycles Tab/Shift-Tab within the dialog.
- On close, restores focus to the recorded element.
- Sets `aria-hidden="true"` / `inert` on the app root while open (guard: `inert` needs a feature check).

Then apply it in every component listed above. Do not duplicate the logic per component.

### D8c — Layout-animating tab pill

`MobileTabBar` animates the sliding accent pill with `transition: 'left 340ms ...'` and a `left: calc(...)` value. Animating `left` invalidates layout every frame. Switch to `transform: translateX(...)` with `transition: transform ...` — same visual, compositor-only. (This is a design fix as much as a perf one: `left` animation janks on low-end phones, which is where the pill matters most.)

---

## D9 — 26 unreferenced components (design drift)

### The problem

Twenty-six component files are not imported anywhere. Rollup tree-shakes them, so **there is no bundle cost** — but they represent three half-migrated design systems living side by side (iOS-26 Liquid Glass / Ledger / Contra), which is why the codebase has three different ways to build a sheet.

Verified unreferenced:

```
AnimatedHeaderScrollView   AnimatedText            Aurora
CashFlowSummaryCard        ContraLedgerLayout      FilterBottomSheet
FinancialHealthCard        GroupBreakdownCard      Hamburger
InsightTicker              LedgerAnalytics         LedgerCategoryTable
LedgerFilterBar            LedgerHeroRow           LedgerRightRail
LedgerSidebar              LedgerTopbar            ListSelector
PieChartSection            ProgressiveBlurHeaderLayer
QuickStatsCards            ShareWarningModal       SpendingTrendCard
StackAwareTabs             ThemeSwitch             TransactionModal
```

`ContraLedgerLayout.tsx` is the big one: 624 lines, and it is the only importer of `components/report/contra/contra.css` (**2001 lines**). Neither ships today.

### Steps

1. **Re-verify each one before deleting.** The audit grep excluded self-references; run it again:
   ```bash
   for f in AnimatedText Aurora ContraLedgerLayout ...; do
     echo "== $f"; grep -rn "\b$f\b" --include=*.tsx --include=*.ts . | grep -v node_modules | grep -v "/$f\.tsx"
   done
   ```
   Anything with a hit stays.
2. Delete the confirmed-dead files, including `components/report/contra/contra.css`.
3. **Keep the Contra *theme*.** `:root[data-accent='contra']` in `index.css` and the `contra` entry in `utils/themes.ts` / `public/theme-init.js` are live and user-selectable. Only the unused *layout component* goes.
4. `ShareWarningModal` contains the codebase's only focus-trap implementation — lift that logic into `hooks/useFocusTrap.ts` (D8b) **before** deleting the file.
5. `PieChartSection` and `MonthComparisonChart` are recharts consumers. Deleting them does not change the charts chunk (see P2), but note it in the PR.
6. If a component looks like unfinished-but-intended work rather than abandoned code (`Aurora`, `ProgressiveBlurHeaderLayer`, `StackAwareTabs` are candidates), **list it in the PR and leave it** rather than deleting. Ask rather than guess.

---

# BRANCH 2 — `claude/performance-pass`

Rebase onto `main` after branch 1 merges. Capture the build table (§0.4) before your first commit and after your last.

---

## P1 — Framer Motion ships in full on the mobile critical path

**Biggest single perf win: ~25–30 KB gzip off first interactive.**

### The problem

Two compounding issues:

1. **No `LazyMotion`.** All 23 importers do `import { motion } from 'framer-motion'`, which pulls the full feature set. The `motion` chunk is **125.35 KB (40.87 kB gzip)**.
2. **It is on the initial report path.** `components/ReportView.tsx` statically imports `LedgerMobileCustomDateSheet`, which imports `framer-motion` at module scope. So every mobile user downloads and parses the whole motion library before the report renders — largely for one date picker. `vite.config.ts` excludes `/motion-` from HTML modulepreload hints, which helps the preload waterfall but does not stop the static import.

### Steps

1. Lazy the date sheet. In `ReportView.tsx`, convert `LedgerMobileCustomDateSheet` to the same `lazy()` + `<Suspense>` pattern already used for `ReportBriefSheet` and `BudgetSettingsSheet` in that file, and only mount it when `showCustomDateInput` is true. Verify with `npm run build:analyze` that `motion` is no longer a static dependency of the `ReportView` chunk.
2. Adopt `LazyMotion`. In `App.tsx` (or `ReportView.tsx` — whichever is the highest common ancestor of all motion consumers), wrap the tree:
   ```tsx
   import { LazyMotion, domAnimation } from 'framer-motion';
   <LazyMotion features={domAnimation} strict>...</LazyMotion>
   ```
   Then change every `motion.div` → `m.div` (`import { m } from 'framer-motion'`). `strict` makes Framer throw if a `motion.*` component slips through, which is exactly what you want as a migration guard.

   Scope: 110 `motion.div`, 14 `motion.span`, 3 `motion.button`, 2 `motion.header`, 2 `motion.aside` across 23 files. This is mechanical; do it file by file and build after each few.

   **Caveat:** `domAnimation` does not include layout animations or `drag`. Tasks D3 and D4 introduce `drag`. If those have landed, you need `domMax` instead — which is bigger and cuts the saving roughly in half. **Check what D3/D4 actually shipped before choosing**, and if `drag` is in use, either use `domMax`, or split: `domAnimation` globally plus a nested `LazyMotion features={domMax}` around only the draggable sheets.
3. Re-run `npm run build` and record the new `motion` chunk size.

### Verification

- `npm run build && npm run perf:budget && npm test`
- Confirm every animation still runs — walk the same surfaces as D1's visual pass. `strict` mode will throw loudly on anything missed.

---

## P2 — Recharts (105 KB gzip) blocks the desktop layout

### The problem

`components/report/desktop/DesktopLedgerLayout.tsx:29` statically imports `HeroTrendCard`, which imports `recharts`. So the `charts` chunk — **364.82 KB (105.17 kB gzip)** — is a hard dependency of the desktop layout chunk and must download before the desktop shell paints.

The other recharts consumers (`ForecastChart`, `CashFlowTimeline` via `DeneyselTab`) are already behind lazy tab chunks and are fine.

### Steps

1. In `DesktopLedgerLayout.tsx`, convert `HeroTrendCard` to `lazy()` and wrap its usage (~line 867) in `<Suspense>` with a skeleton sized to the card so the layout does not jump. `components/Skeleton.tsx` has `SkeletonChart`.
2. Confirm with `npm run build:analyze` that `charts` is no longer a static dependency of `DesktopLedgerLayout`.
3. Do **not** try to replace recharts in this pass. It is a large, separate project; note it as a future option in the PR if the chunk still bothers you.
4. Do not change `vite.config.ts` chunk names — the contract test (§0.3) pins them.

---

## P3 — Both layouts mount simultaneously on desktop

### The problem

`components/ReportView.tsx` renders `<div className="xl:hidden"><MobileLedgerLayout .../></div>` **unconditionally**, and additionally renders `<DesktopLedgerLayout>` when `isDesktopLayout` is true. At ≥1280px both React trees are mounted. `display: none` skips paint and layout, but not React rendering, not effects, and not JS.

Concretely, on desktop you pay for: a second full component tree, a duplicate `window.scroll` listener (`MobileLedgerLayout` has one, `App.tsx` has another), a duplicate `useMissingPayeeTransactions` computation over the transaction set, and the portalled tab bar bug from D2.

### Steps

1. `isDesktopLayout` is already tracked with a `matchMedia('(min-width: 1280px)')` listener in the same file. Branch on it:
   ```tsx
   {isDesktopLayout ? (
     <Suspense fallback={null}><DesktopLedgerLayout ... /></Suspense>
   ) : (
     <MobileLedgerLayout ... />
   )}
   ```
   and drop the `xl:hidden` wrapper.
2. **Watch the initial-render flash.** `isDesktopLayout` starts `false` and is set in an effect, so a desktop user would mount the mobile layout for one frame. Initialise the state from the media query directly (`useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches)`) so the first render is already correct.
3. Give `DesktopLedgerLayout`'s Suspense a real fallback instead of `null` — with the mobile tree gone there is nothing on screen while the chunk loads. Reuse `LoadingState` from the same file.
4. Test resizing across the 1280px boundary in both directions. Component state (active tab, open sheets) will reset on the swap; confirm `activeTab` survives (it lives in `App.tsx`, so it should) and note anything that does not.

---

## P4 — `uisfx` loads eagerly even when sound is off

### The problem

`components/report/mobile/MobileTabBar.tsx` does `import { playUISound } from '../../../utils/uiSound'`, and `utils/uiSound.ts` line 1 does `import { createUISFX } from 'uisfx'` at module scope. `MobileTabBar` is in the initial report render, so the audio synth ships up front: the `SoundPreferenceToggle` chunk is **37.45 KB (12.18 kB gzip)**.

It loads even for users who have set `harcama-takip:sound-enabled` to `false`.

### Steps

1. Make `utils/uiSound.ts` load `uisfx` dynamically. Replace the static import with a dynamic one inside `getPlayer()`:
   ```ts
   let playerPromise: Promise<UISFXPlayer | null> | null = null;
   const getPlayer = (): Promise<UISFXPlayer | null> => {
     if (typeof window === 'undefined') return Promise.resolve(null);
     if (!readStoredSoundPreference()) return Promise.resolve(null);
     playerPromise ??= import('uisfx').then(({ createUISFX }) => createUISFX({ ... }));
     return playerPromise;
   };
   ```
   Import the types with `import type { ... } from 'uisfx'` so they cost nothing at runtime.
2. **Preserve the audio-unlock behaviour.** The current comment on `playUISound` is explicit: "The first call is synchronous so mobile browsers can unlock Web Audio without autoplay." Making the first call async can break unlocking on iOS Safari, because the user-gesture context is lost across an `await`.

   Mitigation: kick off the dynamic import *eagerly but off the critical path* — e.g. on the first `pointerdown` anywhere in the app, or in a `requestIdleCallback` after the report renders (mirror the `preloadTabChunksOnIdle` pattern in `App.tsx`). By the time a user taps a tab, the module is resolved and `play()` is synchronous again. Accept that the very first sound may be dropped; do not break unlocking to save 12 KB.
3. Keep `setUISoundEnabled` / `getUISoundEnabled` synchronous (they only touch `localStorage`).
4. **Test on a real iOS device or iOS Simulator Safari.** This is the one task in the document that cannot be validated in a desktop browser. If you cannot test it, say so in the PR rather than claiming it works.

---

## P5 — 219 KB of CSS in one render-blocking stylesheet

### The problem

`index.html` loads `<link rel="stylesheet" href="./index.css">` in `<head>` — render-blocking. Built size is **219.41 KB (33.10 kB gzip)** against a budget ceiling of 220 KB.

Composition: `index.css` (~89 KB source) + `styles/glass.css` (1028 lines) + Tailwind's generated utilities. Tailwind purges unused utilities; the hand-written CSS is never purged, and it contains at least three generations of design system (iOS-26 `hig-*` / glass, `neo-*`, `fintech-*`, `liquid-*`, the live `ledger-*`, and the `dashboard-*` shell).

### Steps

1. Measure before guessing. Build, then for each hand-written class prefix check whether anything in `components/` still uses it:
   ```bash
   for p in glass- hig- neo- liquid- fintech- dashboard- dss-; do
     echo "== $p"
     grep -rho "\b$p[a-zA-Z0-9-]*" --include=*.tsx . | grep -v node_modules | sort -u | head
   done
   ```
   The audit's rough counts: `hig-` 31 selectors with ~1 live consumer, `liquid-` 5 with 1, `fintech-` 9 with 1 (`components/Login.tsx` uses `.fintech-card`), `neo-` 1 with 8, `dashboard-` 10 with 5. Treat these as leads, not conclusions — verify each.
2. Delete blocks whose consumers are all gone (D9 removes many consumers, so do this **after** branch 1 merges). Prime candidates: the iOS-26 Liquid Glass layer in `styles/glass.css` if `GlassEffect`/`GlassButton` turn out to be unused, and the `hig-*` typography block superseded by D1.
3. Split per-theme CSS. `index.css` carries a `:root[data-accent='contra']` block and equivalents for other themes; only one is ever active. Move theme-specific blocks into separate files and load the active one on demand from `applyTheme` (`utils/themes.ts`). This is the larger structural win but also the riskier one — do it only if steps 1–2 do not free enough room, and test every theme switch afterwards.
4. Re-run `npm run perf:budget` after each deletion. Target: get comfortably under 200 KB so future work has headroom.

### Risk

High if done carelessly — deleting a rule that something still uses is an invisible regression until someone opens the right screen. Delete in small commits, one prefix at a time, and do a visual pass per commit.

---

## P6 — Report computation runs on the main thread

### The problem

`hooks/useReportData.ts` (1405 lines) runs the full pipeline — `aggregateByCategory`, `buildMonthlyIntelligence` (`utils/monthlyIntelligence.ts`, 559 lines), `buildReportBrief` (`utils/reportBrief.ts`, 782 lines) — synchronously on the main thread, and re-runs it on every filter or date change. The code is already instrumented: it calls `logPerf('report:generate', { ms, transactions, categories, scheduled })`.

The app already has a worker pattern to copy: `workers/searchIndex.worker.ts`, instantiated in `utils/searchIndexWorker.ts` via `new Worker(new URL(...), { type: 'module' })`.

### Steps

1. **Measure first.** Do not move anything until you know the cost. Run the app with a realistic dataset, read `report:generate` from the console, and check for long tasks in a Chrome performance profile while switching the person filter. If it is consistently under ~50 ms, **close this task as not-worth-doing and say so in the PR.** The cost scales with transaction history, so record the transaction count alongside the timing.
2. If it is expensive: move the pure computation (`buildMonthlyIntelligence`, `buildReportBrief`, and the aggregation) into `workers/reportCompute.worker.ts`, following the `searchIndex` worker's structure exactly. These functions must be pure and must not touch `window`/`localStorage` — audit them first; if they do, that is a prerequisite refactor.
3. Keep a synchronous fallback for browsers where the worker fails to construct, matching how `utils/searchIndexWorker.ts` degrades.
4. Note that `useDeferredValue(selectedFlag)` in `App.tsx` already keeps the filter UI responsive during recomputation. A worker helps the *other* interactions (scrolling, tab switching) during that window.
5. `tests/reliability/localSnapshot.test.ts` covers snapshot serialisation — make sure it still passes; the snapshot write already defers to `requestIdleCallback`.

---

# BRANCH 3 — `claude/security-pass`

Server and API only, except S1. None of these are known-exploited; they are hardening.

---

## S1 — Gemini API key is embedded in the public client bundle

### The problem

`VITE_GEMINI_API_KEY` is a Vite build-time variable, so its value is **inlined into the shipped JavaScript**. `.env.example` documents this as a deliberate trade-off ("WARNING: This value will be visible in the built JavaScript bundle"), but it means anyone who loads the site can read the key and spend the quota, and transaction data goes browser → Google directly rather than through your infrastructure.

Read sites:
- `components/YapayZekaTab.tsx:6, 342, 411, 553, 557, 584`
- `components/ReportBriefSheet.tsx:27, 53`
- `utils/aiQuery.ts:76`
- Declared in `vite-env.d.ts:5`

**The server proxy already exists and is already tried first.** `api/ai/generate.js` accepts `POST { prompt }`, authenticates via web session cookie or mobile bearer token, runs Gemini then falls back to Groq, and returns `{ text, provider }`. It returns `503 { error: 'no_server_key' }` when neither server key is configured — which is the signal `utils/aiQuery.ts` uses to fall through to the client key.

So the client key is only a *fallback*, and removing it is low-risk.

### Steps

1. Delete the `VITE_GEMINI_API_KEY` read from all four files. Keep the **user's own** key path (`localStorage.getItem('gemini-api-key')`) — that is a user-supplied key, not yours, and `YapayZekaTab` has UI for entering it.
2. Remove `VITE_GEMINI_API_KEY` from `vite-env.d.ts`. Also remove the unused `VITE_YNAB_TOKEN` declaration on line 4 — grep confirms nothing reads it, and leaving it invites someone to set it.
3. Update `.env.example`: delete the `VITE_GEMINI_API_KEY` section and its warning, and note under `GEMINI_API_KEY` that server-side is now the only app-provided path.
4. Update the copy in `YapayZekaTab` that currently branches on `!ENV_GEMINI_KEY` so the "enter your API key" UI shows correctly when the server has no key.
5. **Tell the user to rotate the key.** Any key ever shipped in a build is public. Add a line to the PR description: rotate at https://aistudio.google.com/app/apikey, set it as server-side `GEMINI_API_KEY` in Vercel, and delete the `VITE_GEMINI_API_KEY` environment variable from the Vercel project. `docs/SECRETS_ROTATION.md` exists — add the procedure there.
6. Optional follow-up (mention, do not implement unasked): the prompts sent to `/api/ai/generate` contain payee names and amounts. Redacting or aggregating before the call would reduce what leaves your infrastructure.

### Verification

`npm run build`, then `grep -r "AIza" dist/assets/*.js` must return nothing. Test the AI tab with a server key configured and with none.

---

## S2 — No rate limiting on login in production

### The problem

`server/rateLimiter.js` is only wired into `server/index.js` (lines 288, 355) — the **self-hosted preview server**. The Vercel deployment routes `/api/auth/:action` → `api/auth.js` → `server/authHandler.js`, and there is no limiter anywhere on that path. `ACCESS_CODE` can be guessed at request rate.

Second, smaller issue: `handleLogin` compares with `!==`:
```js
if ((!accessCode || submittedCode !== accessCode) && (!mobileDevToken || submittedCode !== mobileDevToken))
```
`server/sessionManager.js` already has a correct `safeEqual` using `crypto.timingSafeEqual` — the login path just does not use it.

### Steps

1. Add a limiter to `api/auth.js` for `action === 'login'`. **The in-memory limiter will not work correctly on Vercel** — each lambda instance has its own `Map`, and instances scale out, so limits are per-instance. Options, in order of preference:
   - Vercel KV / Upstash Redis with a fixed-window counter keyed by client IP. Requires a new dependency and env vars — flag this to the user before adding.
   - If no external store is acceptable: keep the in-memory limiter as a partial mitigation and **document clearly in the PR that it is best-effort on serverless**. Do not describe it as a fix.
2. Take the client IP from `x-forwarded-for` (first entry) on Vercel — the platform sets it and strips client-supplied values. Note the contrast with `server/rateLimiter.js`, which deliberately ignores `x-forwarded-for` because it runs where that header *is* client-controllable. Do not "harmonise" these; they are correct for their respective environments. Add a comment explaining why they differ.
3. Suggested limits: 5 attempts per 15 minutes per IP on login; return `429` with `Retry-After`. Do not rate-limit `action === 'status'` — the app polls it.
4. Replace the `!==` comparisons in `handleLogin` with `safeEqual` from `sessionManager.js` (export it if it is not already exported). Compare against both `accessCode` and `mobileDevToken` in constant time, and make sure a missing/empty configured value cannot short-circuit to a match.
5. `server/authHandler.test.ts` exists — extend it to cover the constant-time path and the limiter's 429.

---

## S3 — `/kisi/:token` is unauthenticated, unthrottled, and leaks its token

### The problem

`api/kisi.js` serves a per-person live spending page from a secret token in the URL path (`/kisi/:token`, rewritten by `vercel.json`). Four issues:

1. **Token lookup is non-constant-time**: `findFlagForToken` does `if (value === token)`.
2. **No rate limiting.** Unauthenticated, unlimited guessing, and every guess also burns a Vercel invocation.
3. **Token is in the URL.** It lands in platform access logs, browser history, and — since the response sets no `Referrer-Policy` — the `Referer` header of any external resource the page loads. Check `server/reports/personalPage.js` for external references; if the generated HTML pulls anything off-origin, the token leaks to that host.
4. **`handlePost` has no origin check.** `api/_shared/httpSecurity.js` exports `requireMutationOrigin` for exactly this and it is used elsewhere; the payee-rename POST does not call it. A cross-site form post could rename a payee if the attacker knows the token.

Credit where due: `handlePost` **does** re-fetch the transaction and verify it belongs to the token's flag (`matchesTransactionFlag`) before writing — that is the right pattern and should stay.

### Steps

1. Constant-time comparison in `findFlagForToken`, using `crypto.timingSafeEqual` on equal-length buffers (compare lengths first and return false on mismatch, as `safeEqual` in `sessionManager.js` does).
2. Rate-limit both GET and POST by IP. Same serverless caveat as S2 — pick the same storage approach for consistency.
3. Add response headers on both branches:
   ```js
   res.setHeader('Referrer-Policy', 'no-referrer');
   ```
   `X-Robots-Tag: noindex` and `Cache-Control: private, max-age=300` are already set on GET — keep them, and add both to any other branch that returns HTML.
4. Call `requireMutationOrigin(req)` at the top of `handlePost` and return 403 when it fails.
5. Audit `server/reports/personalPage.js` for off-origin asset URLs (fonts, images, scripts). Inline or self-host anything found.
6. `server/reports/personalPage.test.ts` exists — add coverage for the origin rejection.
7. Consider (raise with the user, do not implement unasked): moving the token from the path to a `HttpOnly` cookie set on first visit, so it stops appearing in logs and history.

---

## S4 — No security headers on the Vercel deployment

### The problem

`server/securityMiddleware.js` implements HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and a CSP — and only `server/index.js` calls it. That is the self-hosted server, not Vercel.

On the deployed app the only policy is the `<meta http-equiv="Content-Security-Policy">` in `index.html`. A meta CSP **cannot** express `frame-ancestors`, so there is no clickjacking protection in production, and there is no HSTS.

`vercel.json` has a `headers` array today, but only `Cache-Control` for `/assets/(.*)` and `/fonts/(.*)`.

### Steps

1. Add a `headers` entry in `vercel.json` for `"source": "/(.*)"` with:
   - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
   - `X-Frame-Options: DENY`
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=(), interest-cohort=()`
   - `Content-Security-Policy` mirroring `applyCSPHeader` in `securityMiddleware.js`, **including `frame-ancestors 'none'`**.
2. Keep the meta CSP in `index.html` as a defence-in-depth fallback, but make the two consistent — if they diverge, the intersection applies and something will break confusingly. Add a comment in each pointing at the other.
3. `Referrer-Policy` here is global; S3 needs the stricter `no-referrer` on `/kisi` specifically. A per-route `vercel.json` entry for `/kisi/(.*)` is the cleanest way, or set it in the handler (handler wins).
4. Add `Cache-Control: no-cache` for `/sw.js` and `/index.html` so a stale service worker or shell cannot pin users to an old deploy. Cross-check against `public/sw.js`, which already runs network-first for navigations and non-hashed JS/CSS — do not contradict it.
5. Test with `curl -I https://<deployment>/` after deploy, and re-run the app to confirm the CSP does not block anything (watch the console for CSP violations on every screen, especially the AI tab and any inline styles).

---

## S5 — YNAB proxy marks personal financial data publicly cacheable

### The problem

`server/ynabProxy.js` sets, on both the cache-hit and fresh paths:
```js
'Cache-Control': `public, max-age=${Math.floor(CACHE_TTL_MS / 1000)}`
```
`public` permits shared caches (CDNs, corporate proxies) to store and re-serve one user's transaction data.

### Steps

1. Change to `private, max-age=60`. One-line change, two sites in the file.
2. Check `services/ynabProxy.test.ts` for assertions on the header and update them.
3. While in this file, note (do not necessarily change) that the module-level `cacheStore`, `inflightStore` and `rateLimitStore` are per-lambda-instance on Vercel, so the 60 s cache and the optional rate limit are both best-effort there. If you change anything about them, say so explicitly.

---

## S6 — Sessions cannot be revoked

### The problem

`server/sessionManager.js` issues a stateless HMAC token with a **30-day** lifetime. There is no server-side session store, so:
- `handleLogout` only clears the client's cookie. A token captured beforehand stays valid for its full remaining life.
- The only way to invalidate everything is to rotate `SESSION_SECRET`, which logs out every device.
- There is no rotation or sliding refresh.

The cryptography itself is fine — `timingSafeEqual`, a random nonce, `HttpOnly`, `Secure` in production, `SameSite=Lax`, expiry checked on every validation.

Also worth confirming: `handleAuthStatus` grants a session to **any** visitor when `PWA_AUTO_LOGIN=true` and `MOBILE_DEV_TOKEN` + `SESSION_SECRET` are set. `.env.example` defaults it to `false` and documents the intent ("intentionally removes the login barrier"), so this is a deliberate feature — but verify it is `false` in the production Vercel environment.

### Steps

This is a design decision, not a bug. **Present options to the user before implementing:**

- **Option A (smallest):** shorten the lifetime to 7 days and add a sliding refresh — reissue the cookie on any authenticated request older than half its life. Reduces the exposure window with no new infrastructure.
- **Option B (proper):** add a `sid` (random id) to the payload and keep a revocation list (Vercel KV / Upstash) checked on validate. `handleLogout` adds the `sid`; expiry evicts entries. Enables real logout and per-device revocation, at the cost of a store lookup per request and a new dependency.
- **Option C:** add a `SESSION_EPOCH` env var mixed into the HMAC input. Bumping it invalidates all sessions instantly with no new infrastructure — a "log out everywhere" button, not per-device revocation.

Recommend A + C together as the best effort/benefit ratio for a family-scale app. Do not implement B without the user asking.

Also: verify `PWA_AUTO_LOGIN` in Vercel and report what you find; document in `docs/SECRETS_ROTATION.md` that rotating `SESSION_SECRET` is currently the only global revocation mechanism.

---

# Appendix A — Verified facts, for re-checking

Every number below came from reading the code and building at commit `c6d3046`. If any of these no longer hold, the corresponding task may be stale.

| # | Fact | How to re-verify |
|---|---|---|
| 1 | `index.css` has no `@config`/`@theme`/`@source`; `tailwind.config.js` is never loaded | `grep -n "@config\|@theme\|@source" index.css` → no output |
| 2 | `text-hig-caption2`: 178 uses, 0 CSS rules | `grep -rho "text-hig-caption2" --include=*.tsx . \| grep -v node_modules \| wc -l`; `grep -c text-hig-caption2 dist/assets/*.css` |
| 3 | `animate-slide-left/right/page-enter/stagger-*` used 0 times | `grep -rn "animate-slide-left\|animate-slide-right\|animate-page-enter\|animate-stagger" --include=*.tsx .` |
| 4 | Nothing hides `.ledger-tab-bar` at ≥1280px | `grep -n "ledger-tab-bar" index.css` → only the `body[data-modal-open]` rule at 3489 |
| 5 | `MobileTabBar` portals to `document.body` | `components/report/mobile/MobileTabBar.tsx`, last line |
| 6 | `MobileLedgerSheet` unmounts with no exit animation | `components/report/mobile/MobileLedgerSheet.tsx`, `if (!isOpen ...) return null` |
| 7 | Only `ShareWarningModal` (dead) has a focus trap | `grep -rn "key === 'Tab'" --include=*.tsx components` |
| 8 | No `--duration-*` / `--ease-*` tokens exist | `grep -n "\-\-duration\|--ease\|--motion" index.css` → no output |
| 9 | 23 files import `framer-motion`; none uses `LazyMotion` | `grep -rn "from 'framer-motion'" --include=*.tsx --include=*.ts . \| grep -v node_modules` |
| 10 | `ReportView` statically imports `LedgerMobileCustomDateSheet` (→ framer-motion) | `components/ReportView.tsx:4` |
| 11 | `DesktopLedgerLayout:29` statically imports `HeroTrendCard` (→ recharts) | that line |
| 12 | Both layouts mount at ≥1280px | `components/ReportView.tsx`, the `xl:hidden` wrapper is unconditional |
| 13 | `utils/uiSound.ts:1` statically imports `uisfx`; `MobileTabBar` imports it | those files |
| 14 | 26 components unreferenced | the loop in D9 step 1 |
| 15 | `.ledger-lite` is on a layout div, sheets portal to body | `MobileLedgerLayout.tsx` `className={isLiteMode ? 'ledger-lite' : undefined}`; `index.css:3438` |
| 16 | Lite mode triggers on `cores<=4 \|\| deviceMemory<=4` | `components/ReportView.tsx` ~line 104 |
| 17 | `VITE_GEMINI_API_KEY` read in 4 client files | `grep -rn "VITE_GEMINI_API_KEY" --include=*.ts --include=*.tsx .` |
| 18 | No rate limiter on `api/auth.js` | `grep -rn "applyRateLimit\|RateLimiter" api/` → no output |
| 19 | `handleLogin` uses `!==`, not `timingSafeEqual` | `server/authHandler.js:28` |
| 20 | `api/kisi.js` token compare is `value === token`, no limiter, no `Referrer-Policy`, POST lacks `requireMutationOrigin` | `api/kisi.js` |
| 21 | `vercel.json` sets only `Cache-Control` headers | `vercel.json` |
| 22 | `ynabProxy` sends `Cache-Control: public` | `server/ynabProxy.js` |
| 23 | Sessions: 30 days, stateless, no revocation | `server/sessionManager.js` |
| 24 | CSS budget ceiling 220 KB; current 219.41 KB | `scripts/check-bundle-budget.cjs`; `npm run build` |

# Appendix B — Explicitly out of scope

Raise these with the user rather than acting on them:

- Replacing recharts with a lighter charting library.
- Rewriting `hooks/useReportData.ts` (1405 lines) or splitting it up.
- Adding a component test framework or visual regression testing (the repo uses a bespoke runner, `scripts/run-tests.cjs`).
- Migrating `tailwind.config.js` wholesale to Tailwind v4 `@theme` syntax (D1 ports only what is used).
- Anything in `apps/ios-native/`.
- `docs/performance-roadmap.md` Phases 3–5 (baseline governance, trend visibility, threshold tuning) — process work, not code.

---

# Appendix C — Ready-to-paste session prompts

One prompt per branch, to be pasted as the opening message of a fresh session.
Run them **in order**, and only after the previous branch has merged — each assumes
the earlier ones have landed.

Each prompt deliberately front-loads the same three things: re-verify before
changing, respect the hard gates in §0, and tick the §0.6 tracker in the same
commit. Do not trim those; they are what keeps a session from drifting.

---

## C.1 — Branch 1: design (`claude/design-pass`)

```
Read docs/WEB_APP_IMPROVEMENT_PLAN.md in this repo in full before doing anything.
It is a detailed audit of this repo's web app with 21 tasks grouped into three
branches: D1–D9 design, P1–P6 performance, S1–S6 security.

Work only on BRANCH 1 (`claude/design-pass`, tasks D1–D9) in this session. Do not
start the performance or security branches — I'll open separate sessions for
those. Branch off main.

Before you begin:
1. Read the plan's section 0 completely. The gates there are hard requirements,
   especially the CSS budget (only ~0.6 KB of headroom) and the literal-source
   assertions in tests/reliability/viteChunkingContract.test.ts.
2. Re-verify each task's claim using the commands in Appendix A before you change
   the corresponding code. The audit was done at commit c6d3046 — if a finding no
   longer holds, stop and tell me instead of inventing a substitute.

Then work through D1 to D9 in order. D1 (the Tailwind config fix) is the big one
and needs a genuine visual pass, not just a build — walk every surface the task
lists, in light and dark, in at least two themes, and report which components you
had to resize and why.

Rules:
- Commit after each task with a clear message naming the task ID (e.g. "D2: hide
  mobile tab bar on desktop layouts"), and tick that task in the §0.6 tracker in
  the same commit, filling in the commit SHA.
- Run `npm run build && npm test && npm run perf:budget` before every commit.
  Build and budget must pass. Note: `npm test` has ONE known pre-existing failure
  on main — the service worker contract test expects CACHE_VERSION 'v10' while
  public/sw.js has 'v11'. That one is not yours; every other test must pass, and
  do not "fix" it by editing the assertion.
- Make the smallest change that fixes the stated problem. No refactors, no
  renames, no touching files the task didn't send you to.
- Turkish UI strings stay Turkish. Colours come from --ledger-* / --theme-* tokens
  only, never hardcoded hex.
- If a task turns out to be wrong, already fixed, or riskier than the plan
  suggests, stop and ask me rather than improvising.
- In D9, if a component looks like unfinished-but-intended work rather than
  abandoned code, leave it and list it for me instead of deleting.

When the branch is done, push it and open a PR. In the PR body include the
before/after bundle table from section 0.4, before/after screenshots of the mobile
Ana tab and the desktop ledger in both light and dark, and a list of anything you
deferred.
```

---

## C.2 — Branch 2: performance (`claude/performance-pass`)

Run this only after the design branch has merged. P1 and P5 both depend on what
that branch actually shipped.

```
Read docs/WEB_APP_IMPROVEMENT_PLAN.md in this repo in full before doing anything.
It is a detailed audit of this repo's web app with 21 tasks grouped into three
branches: D1–D9 design, P1–P6 performance, S1–S6 security. The design branch
(D1–D9) has already merged.

Work only on BRANCH 2 (`claude/performance-pass`, tasks P1–P6) in this session.
Do not start the security branch, and do not revisit design tasks. Branch off main.

Before you begin:
1. Read the plan's section 0 completely. The gates there are hard requirements,
   especially the CSS budget and the literal-source assertions in
   tests/reliability/viteChunkingContract.test.ts — if you edit vite.config.ts,
   every substring listed in §0.3 must survive verbatim or that test fails.
2. Re-verify each task's claim using the commands in Appendix A. The audit was
   done at commit c6d3046 and the design branch has landed since, so some numbers
   will have moved. If a finding no longer holds, stop and tell me.
3. Run `npm run build` and record the current chunk sizes. Section 0.4 has the
   audit-time baseline; capture a fresh one, because that is what you will be
   measured against, not the old table.

Two things to settle before you touch P1:
- P1 says to adopt LazyMotion with the `domAnimation` feature bundle. That bundle
  does NOT include drag or layout animations. The design branch's D3 and D4 may
  have introduced `drag` on the tab track and the bottom sheets. CHECK THE ACTUAL
  CODE FIRST. If drag is in use you need `domMax` instead, which roughly halves
  the saving — or split it: `domAnimation` globally with a nested
  `LazyMotion features={domMax}` around only the draggable components. Tell me
  which you chose and what it cost.
- P5 (dead CSS deletion) is the riskiest task here, because deleting a rule that
  something still uses is an invisible regression. D9 removed unused components,
  so re-run the prefix survey in P5 step 1 against the CURRENT tree rather than
  trusting the counts in the plan. Delete in small commits, one prefix at a time,
  with a visual pass per commit.

Then work through P1 to P6 in order.

Special note on P6: it explicitly says to MEASURE FIRST. Instrument
`report:generate` with a realistic dataset and profile a filter change before
moving anything to a worker. If the cost is consistently under ~50 ms, close the
task as not-worth-doing and say so in the PR — that is a valid, expected outcome,
not a failure.

Rules:
- Commit after each task with a clear message naming the task ID (e.g. "P2: lazy
  the desktop hero chart"), and tick that task in the §0.6 tracker in the same
  commit, filling in the commit SHA.
- Run `npm run build && npm test && npm run perf:budget` before every commit.
  Build and budget must pass. Note: `npm test` may still have the known
  pre-existing service worker contract failure (test expects CACHE_VERSION 'v10',
  public/sw.js has 'v11') unless it was fixed separately. That one is not yours;
  every other test must pass, and do not "fix" it by editing the assertion.
- A performance change that breaks a feature is a net loss. After each task, walk
  the surface it touched and confirm it still works — P1 in particular should be
  validated with `LazyMotion strict` mode on, which throws if any `motion.*`
  component was missed during the migration to `m.*`.
- Make the smallest change that fixes the stated problem. Do not swap libraries,
  do not restructure chunking beyond what a task asks, and do not widen scope into
  Appendix B items.
- If a task turns out to be wrong, already fixed, or riskier than the plan
  suggests, stop and ask me rather than improvising.

When the branch is done, push it and open a PR. In the PR body include a
before/after bundle table (fresh baseline vs. final, gzip figures), the measured
outcome for P6 including the decision if you closed it, and a list of anything you
deferred.
```

---

## C.3 — Branch 3: security (`claude/security-pass`)

Run this last. Two of its tasks are decisions rather than instructions — the
session must bring them back rather than pick for you.

```
Read docs/WEB_APP_IMPROVEMENT_PLAN.md in this repo in full before doing anything.
It is a detailed audit of this repo's web app with 21 tasks grouped into three
branches: D1–D9 design, P1–P6 performance, S1–S6 security. The design and
performance branches have already merged.

Work only on BRANCH 3 (`claude/security-pass`, tasks S1–S6) in this session.
Branch off main.

Before you begin:
1. Read the plan's section 0 completely, and re-verify each task's claim using the
   commands in Appendix A. The audit was done at commit c6d3046 and two branches
   have landed since. If a finding no longer holds, stop and tell me.
2. These are server and API changes. There is no automated coverage for most of
   them beyond the existing tests in server/ and api/, so be correspondingly
   careful and extend those tests where a task says to.

THREE THINGS YOU MUST ASK ME ABOUT RATHER THAN DECIDE:

- S2 and S3 both need rate limiting. Doing it correctly on Vercel requires a
  durable store (Vercel KV / Upstash Redis), because the existing in-memory
  limiter in server/rateLimiter.js is per-lambda-instance and effectively useless
  in serverless. That means a new dependency and possibly a cost. Do NOT add it
  unilaterally. Ask me first, and present the alternative honestly: shipping the
  in-memory version and documenting it as best-effort. If I choose the in-memory
  route, describe it as best-effort in code comments and in the PR, never as a fix.

- S6 (sessions cannot be revoked) offers three options: (A) shorten the lifetime
  to 7 days with a sliding refresh, (B) a real revocation list in a durable store,
  (C) a SESSION_EPOCH env var mixed into the HMAC so bumping it logs everyone out.
  The plan recommends A+C together. Ask me before implementing; do not pick.

- S1 requires the Gemini API key to be ROTATED, because any key ever shipped in a
  build is public. You cannot do that for me. Implement the code change (route
  everything through the existing /api/ai/generate proxy, drop the VITE_ key), then
  tell me clearly in the PR body: rotate the key, set it as server-side
  GEMINI_API_KEY in Vercel, and delete the VITE_GEMINI_API_KEY environment
  variable from the Vercel project. Add the procedure to docs/SECRETS_ROTATION.md.

Then work through S1 to S6 in order, doing S1, S4 and S5 first (they are
self-contained), and bringing me the S2/S3/S6 decisions as you reach them.

Rules:
- Commit after each task with a clear message naming the task ID (e.g. "S5: mark
  YNAB proxy responses private"), and tick that task in the §0.6 tracker in the
  same commit, filling in the commit SHA.
- Run `npm run build && npm test` before every commit. Note: `npm test` may still
  have the known pre-existing service worker contract failure (test expects
  CACHE_VERSION 'v10', public/sw.js has 'v11') unless it was fixed separately.
  That one is not yours; every other test must pass.
- After S4, verify the deployed headers with `curl -I` against the preview URL and
  walk the app watching the console for CSP violations — a too-strict CSP breaks
  the app silently. Check the AI tab and any inline styles specifically.
- Never weaken a check to make something pass. If a security fix breaks a feature,
  the fix is to make the feature comply, not to loosen the policy.
- Take the safer option when a task offers a choice within its own scope.
- Do not put secrets, tokens, or environment variable VALUES in commit messages,
  the PR body, or code comments. Name them, never quote them.

When the branch is done, push it and open a PR. In the PR body list each task with
what changed, call out the manual follow-ups I have to do myself (key rotation,
Vercel environment variables, confirming PWA_AUTO_LOGIN is false in production),
and list anything you deferred.
```
