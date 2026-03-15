# HarcamaTakip v2 — Revamp Plan (15 March 2026)

> **Purpose:** Full reference document for the v2 overhaul. If implementation is interrupted, use this document to resume from exactly where you left off. All tasks are listed with enough detail to hand off to a fresh context.

---

## App Context

- **App name:** HarcamaTakip (Turkish personal expense tracker)
- **YNAB integration:** fetches budgets, accounts, transactions, categories via proxy
- **Tech stack:** React 19, TypeScript 5.9, Vite 7, Tailwind CSS 4, Framer Motion 11, Recharts 3, Lucide React, Google Generative AI (Gemini), LZ-String, Pino
- **Design system:** iOS 26 "Liquid Glass" custom design system
- **State management:** Custom hooks (no Redux/Zustand). Core hook: `hooks/useReportData.ts` (39KB)
- **PWA:** Service Worker at `public/sw.js` with 6-version cache strategy
- **Navigation:** Step-based (Step 2 = ReportConfig, Step 3 = ReportView with 3 lazy-loaded tabs)
- **Deployment:** Netlify primary, Vercel secondary, Node.js self-hosted

## Branch

All changes on: `claude/app-v2-overhaul-2RLvx`

---

## Implementation Phases

### ✅ Phase 1 — Quick Wins (~3 days, Week 1)
*High impact, low effort. No new dependencies.*

- [ ] **A1** — `useTransition` for tab switching
- [ ] **A2** — Prefetch lazy chunks on ReportConfig screen
- [ ] **A6** — CSS transitions for CategoryCard expand/collapse (remove Framer Motion dependency from critical path)
- [ ] **A8** — Parallel data fetching audit
- [ ] **B7** — Icon + text tab labels
- [ ] **B8** — AnimatedCounter on all stat displays
- [ ] **B13** — Haptic feedback consistency
- [ ] **A12** — Bundle size audit with rollup-plugin-visualizer

### ⏳ Phase 2 — High-Impact Features (~5 days, Week 2–3)
*Core UX improvements that change how users interact with data.*

- [ ] **A3** — Show cached snapshot on app boot (instant first paint)
- [ ] **A9** — Optimistic UI for filter changes (flag, date preset)
- [ ] **A10** — Service Worker cache-first for hashed assets
- [ ] **B1** — Per-section skeleton loading (progressive reveal)
- [ ] **B2** — Financial Health Summary Card
- [ ] **B3** — Spending trend badges on Category Cards

### ⏳ Phase 3 — Design Enhancements (~4 days, Week 3–4)
*Visual polish and ergonomic improvements.*

- [ ] **B4** — Swipe gesture tab navigation (mobile)
- [ ] **B5** — Sticky mini-summary bar
- [ ] **B9** — Budget status color coding on category cards
- [ ] **B11** — Enhanced empty/error states (branded loading screen)
- [ ] **B12** — Bottom sheet for mobile date/filter controls

### ⏳ Phase 4 — Advanced Features (~5 days, Week 4–5)
*Technically complex or requiring architecture changes.*

- [ ] **A4** — Web Worker for report computation
- [ ] **A5** — React Compiler (automatic memoization)
- [ ] **A7** — Virtual scrolling for transaction lists
- [ ] **A11** — Stale-while-revalidate Service Worker strategy
- [ ] **B6** — Transaction quick peek (long press)
- [ ] **B10** — Insight ticker in report header

---

## AREA A: PERFORMANCE — Detailed Tasks

### A1. `useTransition` for Tab Switching
**Problem:** Switching to DeneyselTab (10+ heavy components) freezes the main thread. The tab header doesn't respond until content renders.

**Solution:** Wrap `setActiveTab()` in `startTransition()`. Tab header updates instantly; content renders in background.

**Files:**
- `components/ReportView.tsx` — add `const [isPending, startTransition] = useTransition()`, wrap tab change calls
- `components/ui/StackAwareTabs.tsx` — accept `isPending` prop, show pulse overlay on tab content

**Implementation:**
```tsx
// In ReportView.tsx
const [isPending, startTransition] = useTransition();

// Wrap tab change:
const handleTabChange = (tab: 'ana' | 'deneysel' | 'gelecek') => {
  startTransition(() => setActiveTab(tab));
};

// Show pending state on tab content:
{isPending && <div className="absolute inset-0 animate-pulse bg-white/10 pointer-events-none rounded-2xl" />}
```

**Criticality:** 🔴 HIGH | **Ease:** ✅ EASY (2–3 line change)

---

### A2. Prefetch Lazy Chunks on ReportConfig Screen
**Problem:** First report generation shows a Suspense spinner while ReportView/DeneyselTab/GelecekTab chunks download (~120KB motion + ~50KB tabs).

**Solution:** When user is on Step 2 (ReportConfig), proactively call `import()` on all lazy chunks.

**Files:**
- `components/ReportConfig.tsx` — add `useEffect` to prefetch

**Implementation:**
```tsx
// In ReportConfig.tsx
useEffect(() => {
  void import('./ReportView');
  void import('./DeneyselTab');
  void import('./GelecekTab');
}, []);
```

**Criticality:** 🔴 HIGH | **Ease:** ✅ EASY (5 lines)

---

### A3. Show Cached Snapshot on App Boot
**Problem:** Returning users see "Veriler yükleniyor..." spinner. The app already saves report snapshots to localStorage (`harcama-takip:last-report-snapshot`) but doesn't auto-display them on startup.

**Solution:** On boot, call `refreshFromLocalSnapshot()` immediately if a valid snapshot exists. Show data instantly, then refresh in background.

**Files:**
- `hooks/useReportData.ts` — auto-call `refreshFromLocalSnapshot()` on mount if snapshot exists and budgetId matches
- `App.tsx` — show "Veri yenileniyor..." indicator while background refresh is happening
- Add `snapshotAge` display: "Son güncelleme: 3 dakika önce"

**Implementation:**
```tsx
// In useReportData.ts, inside initialization useEffect:
const snapshot = loadLocalSnapshot();
if (snapshot && snapshot.signature.startsWith(selectedBudget)) {
  refreshFromLocalSnapshot(); // show immediately
  generateReport(); // refresh in background
}
```

**Criticality:** 🔴 HIGH | **Ease:** 🟡 MEDIUM (need careful staleness handling)

---

### A4. Web Worker for Report Computation
**Problem:** `buildReport()` in `useReportData.ts` runs synchronously on the main thread, including anomaly detection, subscription detection, forecast calculation, recommendation generation, and merchant rule application. Can freeze UI for 200–800ms.

**Solution:** Move heavy computation to a Web Worker using Vite's built-in worker syntax + `Comlink`.

**New file:** `workers/reportWorker.ts`

**Dependencies to install:** `npm i comlink` + `npm i -D @types/comlink` (if needed)

**Files:**
- NEW `workers/reportWorker.ts` — expose `buildReport(transactions, categories, budgets)` via Comlink
- `hooks/useReportData.ts` — use worker instead of direct function calls

**Implementation:**
```ts
// workers/reportWorker.ts
import { expose } from 'comlink';
import { buildReport } from '../utils/reportBuilder';
expose({ buildReport });

// In useReportData.ts:
const worker = new Worker(new URL('../workers/reportWorker.ts', import.meta.url), { type: 'module' });
const reportApi = Comlink.wrap<{ buildReport: typeof buildReport }>(worker);
const data = await reportApi.buildReport(transactions, categories, budgets);
```

**Criticality:** 🟡 MEDIUM | **Ease:** 🔴 HARD (requires serialization design)

---

### A5. React Compiler (Automatic Memoization)
**Problem:** Many components have manual `useMemo`/`useCallback` that may be incomplete or missed entirely.

**Solution:** Enable the React 19 Compiler in Vite to automatically optimize re-renders.

**Files:**
- `vite.config.ts` — add babel plugin
- `package.json` — add dev dependency

**Implementation:**
```bash
npm i -D babel-plugin-react-compiler
```
```ts
// vite.config.ts
plugins: [react({ babel: { plugins: ['babel-plugin-react-compiler'] } })]
```

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM (may need code fixes for violations)

---

### A6. CSS Transitions for CategoryCard Expand/Collapse
**Problem:** `CategoryCard` uses Framer Motion's `AnimatePresence` + `motion.div` for expand/collapse. This waits for the motion chunk to load, which is lazy.

**Solution:** Replace with CSS `max-height` transition.

**Files:**
- `components/CategoryCard.tsx` — replace Framer Motion with CSS transitions

**Implementation:**
```tsx
// Replace:
<AnimatePresence>
  {isExpanded && <motion.div initial={{height: 0}} animate={{height: 'auto'}}>...</motion.div>}
</AnimatePresence>

// With:
<div style={{
  maxHeight: isExpanded ? '2000px' : '0',
  overflow: 'hidden',
  transition: 'max-height 0.3s cubic-bezier(0.4,0,0.2,1)'
}}>
  {/* always rendered, just hidden */}
  ...
</div>
```

**Criticality:** 🟡 MEDIUM | **Ease:** ✅ EASY (10–15 line change)

---

### A7. Virtual Scrolling for Transaction Lists
**Problem:** Expanded CategoryCards render ALL transactions. High-volume categories (50–200 items) create heavy DOM.

**Solution:** Use `@tanstack/react-virtual` for payee lists > 30 items.

**Files:**
- `components/CategoryCard.tsx` — virtualize payee list
- `components/TransactionSearch.tsx` — virtualize search results

**Dependencies:** `npm i @tanstack/react-virtual`

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM (fixed item heights required)

---

### A8. Parallel Data Fetching Audit
**Problem:** Some `await` chains in `generateReport()` may be inadvertently sequential.

**Solution:** Audit `useReportData.ts` and wrap independent calls in `Promise.all()`.

**Files:**
- `hooks/useReportData.ts` — find sequential awaits, group into `Promise.all()`

**Expected improvement:** 40–60% reduction in total fetch time (from sum of latencies to max latency).

**Criticality:** 🟡 MEDIUM | **Ease:** ✅ EASY (audit + Promise.all wrapping)

---

### A9. Optimistic UI for Filter Changes
**Problem:** Changing flag filter (Barış/Şengül/Fatih/Tümü) triggers a full API refresh with 1200ms minimum debounce. Users wait over a second for visual feedback.

**Solution:** Extract `computeReport(transactions, filters)` as a pure function. Call it immediately with cached data on filter change, then refresh in background.

**Files:**
- `hooks/useReportData.ts` — extract pure `computeReport()`, call on filter change with cached transactions

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM (requires refactor of report computation)

---

### A10. Service Worker Cache-First for Hashed Assets
**Problem:** Current service worker uses network-first for ALL JS/CSS, including immutable hashed bundles like `framework.abc123.js`. These are always fetched from network on each load.

**Solution:** Detect hashed filenames (regex `/\.[a-f0-9]{8,}\.(js|css)$/`) and apply cache-first strategy.

**Files:**
- `public/sw.js` — add URL pattern matching, apply cache-first for hashed assets

**Implementation:**
```js
// In sw.js fetch handler:
const isHashedAsset = /\.[a-f0-9]{8,}\.(js|css)$/.test(url.pathname);
if (isHashedAsset) {
  // cache-first: return cache immediately if available
  const cached = await caches.match(request);
  if (cached) return cached;
  // else fetch and cache
}
```

**Criticality:** 🟡 MEDIUM | **Ease:** ✅ EASY (20 lines in sw.js)

---

### A11. Stale-While-Revalidate for API
**Problem:** API cache strategy is network-first (wait for fresh data). Users always wait for the network.

**Solution:** Return cached data immediately, fetch fresh in background, notify client when done.

**Files:**
- `public/sw.js` — implement stale-while-revalidate for `/api/ynab` patterns
- `hooks/useApiCacheStatus.ts` — listen for SW update message

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM

---

### A12. Bundle Size Audit
**Problem:** Potential unused imports (lucide-react has 563 icons).

**Solution:** Install `rollup-plugin-visualizer`, run build, analyze largest modules.

**Dependencies:** `npm i -D rollup-plugin-visualizer`

**Files:**
- `vite.config.ts` — add visualizer plugin (dev only)

**Criticality:** 🟢 LOW | **Ease:** ✅ EASY

---

## AREA B: VISUAL DESIGN & ERGONOMICS — Detailed Tasks

### B1. Per-Section Skeleton Loading
**Problem:** The entire report area shows a single `<SkeletonReport>` until all data is ready. Users see nothing useful while loading.

**Solution:** Per-section skeletons with progressive reveal. Sections reveal as data becomes available.

**New components to create in `components/Skeleton.tsx`:**
- `SkeletonQuickStats` — 3 placeholder stat cards
- `SkeletonPieChart` — circular placeholder + legend rows
- `SkeletonCategoryList` — 5 placeholder category cards
- `SkeletonChart` — rectangular placeholder with shimmer

**Files:**
- `components/Skeleton.tsx` — add per-section skeleton components
- `components/QuickStatsCards.tsx` — add `isLoading` prop
- `components/PieChartSection.tsx` — add `isLoading` prop
- `components/ReportView.tsx` — use granular skeletons instead of single `<SkeletonReport>`

**Reveal order:** QuickStats → Charts → Categories (staggered by 150ms each)

**Criticality:** 🔴 HIGH | **Ease:** 🟡 MEDIUM

---

### B2. Financial Health Summary Card
**Problem:** Users must mentally compute whether they're on budget. QuickStats show raw numbers with no "health" context.

**Solution:** New card at top of Ana tab showing budget utilization %, trend vs last month, days left, and traffic-light color.

**New file:** `components/FinancialHealthCard.tsx`

**Data sources from `reportData`:**
- `reportData.totalSpent` — current spending
- `reportData.budgets` — budget categories with amounts
- `reportData.comparisonData` — vs previous period
- Period dates → days remaining

**Design:**
- Background: green (< 75% budget used), amber (75–100%), red (> 100%)
- Shows: budget bar, trend badge (▲▼ %), days remaining pill
- Uses existing `AnimatedCounter` for numbers

**Criticality:** 🔴 HIGH | **Ease:** 🟡 MEDIUM

---

### B3. Spending Trend Badges on Category Cards
**Problem:** Users can't tell if a category's spending is normal without going to DeneyselTab.

**Solution:** Small trend badge (e.g., "▲ %23") next to category amount in `CategoryCard`.

**Files:**
- `types/index.ts` — add `previousAmount?: number`, `trendPct?: number` to `CategorySpending`
- `hooks/useReportData.ts` — compute per-category trend from `prevTransactions`
- `components/CategoryCard.tsx` — render `<TrendBadge pct={trendPct} />`

**Badge design:**
- Green pill + ▼ = decrease (good)
- Amber pill + ▲ = increase 15–30%
- Red pill + ▲ = increase > 30%
- No badge if < 5% change or no previous data

**Criticality:** 🔴 HIGH | **Ease:** 🟡 MEDIUM

---

### B4. Swipe Gesture Tab Navigation
**Problem:** Mobile users must tap tab labels to navigate. No swipe support.

**Solution:** Detect horizontal swipe on the tab content area. Left swipe = next tab, right swipe = previous tab.

**Files:**
- `components/ReportView.tsx` — add swipe detection using Framer Motion `PanInfo`

**Implementation:**
```tsx
<motion.div
  onPanEnd={(e, info) => {
    if (Math.abs(info.velocity.x) > 300) {
      if (info.velocity.x < 0) goToNextTab();
      else goToPrevTab();
    }
  }}
>
  {/* tab content */}
</motion.div>
```

**Note:** Disable when touch starts inside a Recharts `<ResponsiveContainer>` (check target element).

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM

---

### B5. Sticky Mini-Summary Bar
**Problem:** Users lose total amount context when scrolling through 15+ category cards.

**Solution:** A minimal bar that sticks to the top of the viewport showing total spent + trend + active filter.

**New file:** `components/StickyBar.tsx`

**Files:**
- `components/ReportView.tsx` — render `<StickyBar>` conditionally based on `isScrolled`
- The `isScrolled` state already exists and is accurate

**Design:**
- Height: 44px (compact mode when scrolled)
- Shows: "₺4,200 • ▼%12 • Bu Ay • Tümü"
- Glassmorphic background with `backdrop-blur-xl`

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM

---

### B6. Transaction Quick Peek (Long Press)
**Problem:** Full card expansion disrupts visual scanning flow.

**Solution:** Long-press (500ms) shows popover with top 3 transactions. Tap away dismisses.

**New file:** `components/QuickPeek.tsx`

**Files:**
- `components/CategoryCard.tsx` — add `useLongPress` hook, render `<QuickPeek>`

**Design:**
- Glass popover card, scale-in animation (0.8→1) + fade
- Shows: category name, top 3 payee+amount rows, total row
- Auto-dismiss after 3s

**Criticality:** 🟢 LOW | **Ease:** 🟡 MEDIUM

---

### B7. Icon + Text Tab Labels
**Problem:** "ANA", "DENEYSEL", "GELECEK" text labels require reading. Icons add glanceability.

**Solution:** Add Lucide icon to each tab label.

**Files:**
- `components/ReportView.tsx` — update tab definitions with `icon` property
- `components/ui/StackAwareTabs.tsx` — accept and render `icon` prop

**Icons (already imported in ReportView.tsx):**
- Ana → `LayoutGrid`
- Deneysel → `Beaker`
- Gelecek → `Calendar`

**Labels:** Keep Turkish text, add icon before it.

**Criticality:** 🟢 LOW | **Ease:** ✅ EASY

---

### B8. AnimatedCounter on All Stat Displays
**Problem:** Numbers snap instantly when report data changes. `AnimatedCounter` component exists but isn't used consistently.

**Solution:** Apply `AnimatedCounter` to all currency and percentage displays in QuickStats and CategoryCards.

**Files:**
- `components/QuickStatsCards.tsx` — wrap all currency values
- `components/CategoryCard.tsx` — wrap category total amount

**Note:** Must respect `prefers-reduced-motion` (show final value immediately).

**Criticality:** 🟢 LOW | **Ease:** ✅ EASY

---

### B9. Budget Status Color Coding on Category Cards
**Problem:** Budget adherence not visible at category level without going to DeneyselTab.

**Solution:** Left border color on CategoryCard based on budget utilization.

**Colors:**
- `--neo-lime` (#7CFF6B) — < 75% used (on budget)
- `--neo-amber` (#FFB547) — 75–100% (nearing limit)
- `--neo-coral` (#FF6B6B) — > 100% (over budget)
- Neutral — no budget set

**Files:**
- `types/index.ts` — add `budgetedAmount?: number`, `budgetUsedPct?: number` to `CategorySpending`
- `hooks/useReportData.ts` — join spending with budget data, compute `budgetUsedPct`
- `components/CategoryCard.tsx` — add left border + 8% opacity background tint

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM

---

### B10. Insight Ticker in Report Header
**Problem:** Header is static. Key insights (top category, trend, next payment) are buried in DeneyselTab.

**Solution:** Rotating single-line insight display that cycles every 4s.

**New file:** `components/InsightTicker.tsx`

**Example insights:**
- "En yüksek harcama: Market (₺2,400)"
- "Bu ay geçen aya göre %12 daha az harcadınız"
- "Sonraki büyük ödeme: Kira (5 gün içinde)"

**Files:**
- `components/ReportView.tsx` — render `<InsightTicker insights={computedInsights} />`

**Note:** Pause on hover/focus. Respect `prefers-reduced-motion`.

**Criticality:** 🟢 LOW | **Ease:** ✅ EASY

---

### B11. Enhanced Empty/Error States
**Problem:** Bootstrapping loader is stark (spinner + plain text). First impression is poor.

**Solution:** Branded loading screen with gradient background, animated dots, and app name.

**Files:**
- `App.tsx` — replace `isBootstrapping` loader with branded version

**Design:**
- Full-screen gradient (use `--theme-blob-1/2/3` colors)
- App name "Harcama Takip" in large text
- Animated 3-dot progress indicator (not spinner)
- "Bütçeniz yükleniyor..." subtitle

**Criticality:** 🟡 MEDIUM | **Ease:** ✅ EASY

---

### B12. Bottom Sheet for Mobile Filter Controls
**Problem:** The report header is dense on mobile (date presets + flag filter + theme toggle + action buttons all competing).

**Solution:** Move date presets and flag filter to a bottom sheet on mobile. Show a compact trigger button in header with current state.

**New file:** `components/FilterBottomSheet.tsx`

**Files:**
- `components/ReportView.tsx` — render `<FilterBottomSheet>` on mobile, inline filters on desktop (`md:` breakpoint)

**Design:**
- Drag to dismiss (Framer Motion `drag="y"` with snap points at 0 and screen height)
- Shows current filter state in trigger: "Filtrele • Bu Ay • Tümü"
- Desktop (≥768px): show existing inline filter row in header

**Criticality:** 🟡 MEDIUM | **Ease:** 🟡 MEDIUM

---

### B13. Haptic Feedback Consistency
**Problem:** `HapticButton` exists but isn't used on all interactive elements.

**Solution:** Apply haptic feedback to tab switches, flag changes, date presets, report generation.

**Files:**
- `components/ui/StackAwareTabs.tsx` — use `HapticButton` for tab buttons
- `components/ReportView.tsx` — haptic on flag change, date preset, report generate
- `App.tsx` — haptic on pull-to-refresh trigger (`pullDistance > 60`)

**Haptic patterns:**
- Light (10ms): navigation, tab switches
- Medium (20ms): filter changes
- Success (10-50-10ms): report generated, data refreshed

**Note:** `navigator.vibrate()` not supported on iOS Safari — always check before calling.

**Criticality:** 🟢 LOW | **Ease:** ✅ EASY

---

## Critical Files Summary

| File | What Changes |
|------|-------------|
| `App.tsx` | Cached snapshot boot (A3), chunk prefetch trigger (A2), branded loader (B11), haptic on pull-to-refresh (B13) |
| `components/ReportView.tsx` | useTransition tabs (A1), swipe gestures (B4), sticky bar (B5), insight ticker (B10), bottom sheet trigger (B12), icon tabs (B7) |
| `components/ui/StackAwareTabs.tsx` | isPending prop (A1), icon+text labels (B7), haptic buttons (B13) |
| `components/CategoryCard.tsx` | CSS transitions (A6), trend badges (B3), budget color (B9), virtual scroll (A7), quick peek (B6), AnimatedCounter (B8) |
| `components/QuickStatsCards.tsx` | Skeleton loading prop (B1), AnimatedCounter (B8) |
| `components/PieChartSection.tsx` | Skeleton loading prop (B1) |
| `components/Skeleton.tsx` | Per-section skeleton components (B1) |
| `hooks/useReportData.ts` | Snapshot boot (A3), parallel fetching (A8), optimistic filter (A9), trend computation (B3), budget data join (B9) |
| `public/sw.js` | Cache-first for hashed assets (A10), stale-while-revalidate (A11) |
| `vite.config.ts` | React Compiler (A5), bundle visualizer (A12) |
| `types/index.ts` | Add `trendPct`, `budgetUsedPct` to `CategorySpending` |
| NEW `components/FinancialHealthCard.tsx` | Financial health summary (B2) |
| NEW `components/StickyBar.tsx` | Sticky summary bar (B5) |
| NEW `components/InsightTicker.tsx` | Rotating insights (B10) |
| NEW `components/FilterBottomSheet.tsx` | Mobile filter drawer (B12) |
| NEW `components/QuickPeek.tsx` | Long-press transaction preview (B6) |
| NEW `workers/reportWorker.ts` | Web Worker for heavy computation (A4) |

---

## Verification Checklist

After completing each phase:

1. **Performance:** `npm run perf:ci` — target LCP < 2.5s, TTI < 3.5s
2. **Bundle size:** `npm run build:budget` — no regressions
3. **Tab switching (A1):** Chrome DevTools → Performance → verify no long tasks (>50ms) on tab click
4. **Snapshot boot (A3):** Throttle to Slow 3G, reload → last report shows instantly
5. **Mobile gestures:** Test swipe navigation and bottom sheet on actual iOS/Android device
6. **Accessibility:** `npm run a11y:contrast-audit` + keyboard navigation test
7. **Tests:** `npm test` + `npm run smoke:deploy`
8. **Visual regression:** Compare before/after screenshots of main tab, category cards, loading states

---

## Research Sources

- [G&Co Finance UX Best Practices 2025](https://www.g-co.agency/insights/the-best-ux-design-practices-for-finance-apps-in-2025)
- [Eleken Fintech UX Best Practices 2026](https://www.eleken.co/blog-posts/fintech-ux-best-practices)
- [React Performance Optimization 2025](https://dev.to/amaresh_adak/react-performance-optimization-from-slow-to-lightning-fast-complete-guide-2025-19hl)
- [React useTransition docs](https://react.dev/reference/react/useTransition)
- [LogRocket Skeleton Screen UX Guide](https://blog.logrocket.com/ux-design/skeleton-loading-screen-design/)
- [Copilot Money](https://www.copilot.money/)
- [TanStack Virtual docs](https://tanstack.com/virtual/latest)
- [Framer Motion Pan Events](https://www.framer.com/motion/pan-gesture/)
