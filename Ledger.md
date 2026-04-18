# Ledger Mobile Redesign — Implementation Guide

This document specifies exactly how to implement the "Vault" (Revolut-inspired) mobile redesign for the HarcamaTakip PWA. It is based on the design bundle at `/tmp/design/harcamatakip/` (variant-B). The desktop redesign already shipped in PR #216 — this covers the **mobile-only** redesign that replaces the `xl:hidden` section of `components/ReportView.tsx`.

## Goal

Make the mobile app **visually identical** to the 4 design screenshots (Özet, Analiz, Gelecek, Zeka) provided by the user. The functionality must stay the same — only the visual layer changes.

## Design source files (read these first)

- `/tmp/design/harcamatakip/project/variant-b-shell.jsx` — palette, header, hero, filter chips
- `/tmp/design/harcamatakip/project/variant-b-content.jsx` — category list, Analiz tab, Gelecek tab, Zeka tab, tab bar
- `/tmp/design/harcamatakip/project/icons.jsx` — minimal stroke SVG icon set (Lucide-style, 1.75 stroke)
- `/tmp/design/harcamatakip/project/data.jsx` — example data shapes

If the `/tmp/design` bundle is gone, re-fetch with:
```
curl -sL "https://api.anthropic.com/v1/design/h/yQA2jEtxB82MSfxh80mUwA" -o /tmp/bundle.bin
gunzip -c /tmp/bundle.bin > /tmp/bundle.dat
mkdir -p /tmp/design && tar -xf /tmp/bundle.dat -C /tmp/design
```

---

## 1. Design Tokens

### 1.1 Color palette

The project already has the right CSS variables in `/home/user/HarcamaTakip/index.css` lines 150-161 (light) and 218-229 (dark). **Do not redefine them.** Use them directly:

| Variable | Light | Dark | Purpose |
|---|---|---|---|
| `--ledger-bg` | `#F6F5F2` | `#0E0E10` | Page background |
| `--ledger-surface` | `#FFFFFF` | `#17171A` | Card surface |
| `--ledger-sunken` | `#EFEDE7` | `#0A0A0C` | Inset/nested chips |
| `--ledger-hairline` | `rgba(17,17,17,0.08)` | `rgba(255,255,255,0.08)` | Dividers |
| `--ledger-ink` | `#111111` | `#F3F1EC` | Primary text |
| `--ledger-ink2` | `#3D3D3D` | `#C9C7C1` | Secondary text |
| `--ledger-ink3` | `#6E6E6E` | `#8A8884` | Tertiary text |
| `--ledger-ink4` | `#9A9A9A` | `#5C5A55` | Disabled/eyebrow |
| `--ledger-bar` | `#D4D1C8` | `#2A2A2F` | Progress bar track |
| `--ledger-pos` | `#1B5E4A` | `#7FD4B4` | Positive/decrease |
| `--ledger-neg` | `#B23A2C` | `#E88B7D` | Negative/increase |
| `--ledger-warn` | `#B7842A` | `#E8BA6D` | Warning |
| `--theme-accent` | (theme) | (theme) | User's chosen accent |

### 1.2 Typography

All three font families are already loaded in `index.css`. Use them with `font-family` inline or via Tailwind (`font-display` for Plus Jakarta Sans, `font-mono` for JetBrains Mono).

| Use | Family | Weight | Size | Tracking |
|---|---|---|---|---|
| App title ("Harcama") | Plus Jakarta Sans | 800 | 20px | `-0.3px` |
| Eyebrow labels (uppercase) | Plus Jakarta Sans | 600-700 | 10px | `0.4-0.5px` |
| Card headings | Plus Jakarta Sans | 700-800 | 15-18px | `-0.2px` |
| Body | Plus Jakarta Sans | 500-600 | 12-14px | normal |
| Numbers / amounts | JetBrains Mono | 700 | 11-44px | `tabular-nums` |
| Tags / badges | Plus Jakarta Sans or JetBrains Mono | 700-800 | 9-11px | `0.3-0.6px` |

Always use `font-variant-numeric: tabular-nums` on monetary figures.

### 1.3 Spacing & radius

| Element | Radius | Padding |
|---|---|---|
| Hero card | `24px` | `20px` (compact `16px`) |
| Standard content card | `20px` | `18px` |
| Category row card | `16px` | `14-16px` |
| Small chip/icon bg | `12px` | `10px` |
| Pill / filter chip | `999px` | `7px 12px` |
| Icon circle (40x40) | `12px` | — |
| Day counter (42x42) | `12px` | — |

All cards have a subtle shadow: `0 1px 2px rgba(0,0,0,0.03)` in light, `inset 0 0 0 0.5px var(--ledger-hairline)` in dark.

### 1.4 Muted category palette

Twelve-color muted palette for category icons (cycle by index):

```ts
const MUTED_PALETTE = [
  '#7C8C74', '#B07A6B', '#8C7A9A', '#C8A36F',
  '#6B8C94', '#9A8476', '#7689A8', '#A8856B',
  '#748C84', '#9A7A7A', '#8C9474', '#6B7A8C',
];
```

Icon background uses the color with alpha: `${color}22` in light, `${color}33` in dark.

---

## 2. File Structure

### 2.1 Files to create

- **`components/mobile/MobileLedgerLayout.tsx`** — top-level mobile layout (header + hero + filters + tab content + tab bar)
- **`components/mobile/MobileHeader.tsx`** — sticky top header (36x36 buttons + eyebrow + title)
- **`components/mobile/MobileHeroCard.tsx`** — rounded-24 hero card with 30-day bar
- **`components/mobile/MobileFilterRow.tsx`** — flag chip row + date/search buttons
- **`components/mobile/MobileCategoryRow.tsx`** — single rounded-16 category card with expand
- **`components/mobile/MobileOzetTab.tsx`** — Özet tab body (categories list + WeeklyRecapCard)
- **`components/mobile/MobileAnalizTab.tsx`** — Analiz tab body (cumulative chart + donut + DOW + who split)
- **`components/mobile/MobileGelecekTab.tsx`** — Gelecek tab body (30-day summary + calendar list)
- **`components/mobile/MobileZekaTab.tsx`** — Zeka tab body (gradient hero + insight cards + ask bar)
- **`components/mobile/MobileTabBar.tsx`** — fixed bottom tab bar

### 2.2 Files to modify

- **`components/ReportView.tsx`** — replace lines 440-1304 (the `xl:hidden` section) with `<MobileLedgerLayout .../>`, fix `TAB_ORDER` on line 149

### 2.3 Files to leave alone

- Everything under `components/ui/`, existing desktop `Ledger*` components, the service worker, hooks, etc.

---

## 3. MobileLedgerLayout — Top-Level Component

**Path:** `components/mobile/MobileLedgerLayout.tsx`

This component replaces the entire `xl:hidden` JSX block (currently `components/ReportView.tsx` lines 440-1304). It receives the same props as `ReportView` and orchestrates all sub-components.

### 3.1 Props interface

```ts
interface MobileLedgerLayoutProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  isBackgroundRefreshing?: boolean;
  isSharedView: boolean;
  isRefreshing: boolean;
  handleRefresh: () => void;
  setStep: (n: number) => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: 'ana' | 'deneysel' | 'gelecek' | 'yapayzeka';
  setActiveTab: (tab: 'ana' | 'deneysel' | 'gelecek' | 'yapayzeka') => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string) => void;
  showCustomDateInput: boolean;
  startDate: string;
  endDate: string;
  setStartDate: (d: string) => void;
  setEndDate: (d: string) => void;
  onGenerateReport: () => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  selectedBudget: string;
  selectedAccount: string;
  FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
  onRulesChanged?: () => void;
}
```

### 3.2 Structure

```tsx
<div style={{ background: 'var(--ledger-bg)', minHeight: '100vh', paddingBottom: 96 }}>
  <MobileHeader ... />
  {activeTab === 'ana' && <MobileHeroCard ... />}
  <MobileFilterRow ... />
  <main style={{ paddingBottom: 24 }}>
    {activeTab === 'ana'       && <MobileOzetTab ... />}
    {activeTab === 'deneysel'  && <MobileAnalizTab ... />}
    {activeTab === 'gelecek'   && <MobileGelecekTab ... />}
    {activeTab === 'yapayzeka' && <MobileZekaTab ... />}
  </main>
  <MobileTabBar activeTab={activeTab} setActiveTab={setActiveTab} />
  <CustomDateSheet ... />
  <ReportBriefSheet ... />
</div>
```

**Important:** Keep the existing `CustomDateSheet` (lines 444-529 of ReportView.tsx) and `ReportBriefSheet` usage — those are not in the redesign brief.

Also preserve the tab swipe gesture (`handleTabSwipe` from ReportView.tsx) — wrap the `<main>` content in a `<motion.div drag="x" ...>` the same way the existing mobile layout does (line 967-974).

---

## 4. MobileHeader — Sticky Top Header

**Path:** `components/mobile/MobileHeader.tsx`
**Design source:** `variant-b-shell.jsx` lines 42-74 (`B_Header`)

### 4.1 Visual spec

A sticky header at top of viewport. Three elements in a flex row, gap 8px, padding `6px 16px 12px`, background `var(--ledger-bg)`.

```
[ 36x36 back ]  [ eyebrow / title ]  [ 36x36 accent ]  [ 36x36 theme ]
```

### 4.2 Elements

1. **Back button**: `width 36, height 36, borderRadius 12`, background `var(--ledger-surface)`, flex-centered. Icon: `<ArrowLeft size={16} />` from `lucide-react`. `color: var(--ledger-ink2)`. `onClick={() => setStep(2)}`.

2. **Title block** (flex: 1):
   - **Eyebrow** (line 1): Current period label in Turkish, e.g. "NİSAN 2026". Use `toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase()` on `reportData.startDate`. Style: Plus Jakarta Sans, 10px, weight 600, `letterSpacing: 0.5px`, `color: var(--ledger-ink3)`, uppercase.
   - **Title** (line 2): Static "Harcama". Plus Jakarta Sans, 20px, weight 800, `letterSpacing: -0.3px`, `lineHeight: 1.1`, `color: var(--ledger-ink)`.

3. **Accent picker button**: `36x36 borderRadius 12`, background `var(--ledger-surface)`. Contains a `16x16 borderRadius 8` circle filled with `var(--theme-accent)`. Opens the existing `ThemePicker` on click — either render the whole ThemePicker inline or pop an action sheet with theme options.

4. **Theme toggle button**: `36x36 borderRadius 12`, background `var(--ledger-surface)`. Shows a crescent moon (☾) in light mode, sun (☀) in dark mode. `onClick` toggles between `light` and `dark` themes via `toggleTheme()`.

### 4.3 Scroll behavior

Use `position: sticky; top: 0; z-index: 10`. On scroll, optionally show a thin 2px progress bar (the existing `progressScale` motion value) at the top, `background: linear-gradient(90deg, ...)`.

### 4.4 Hide the old floating buttons

**Remove** the existing back/refresh floating buttons in `ReportView.tsx` lines 544-558. The new header replaces them. Keep the `handleRefresh` logic — wire it to a pull-to-refresh or omit entirely (per user's request to "remove floating back/refresh/theme buttons in favor of unified header").

---

## 5. MobileHeroCard — Hero Card (Özet tab only)

**Path:** `components/mobile/MobileHeroCard.tsx`
**Design source:** `variant-b-shell.jsx` lines 77-110 (`B_HeroCard`)

Only rendered on the **Özet** tab. Other tabs use their own headers.

### 5.1 Container

Wrapper: `padding: 6px 16px 14px`.

Card: `borderRadius: 24, padding: 20, background: var(--ledger-surface)`. Shadow: `0 2px 14px rgba(0,0,0,0.04), 0 0 0 0.5px rgba(0,0,0,0.04)` in light, `0 0 0 0.5px var(--ledger-hairline)` in dark. Background in dark can be a subtle gradient `linear-gradient(150deg,#1a1a1f,#0e0e10)` — optional.

### 5.2 Top row

Flex row, `justify-content: space-between`, `margin-bottom: 8`.

- **Eyebrow (left):** "Bu Ay Harcanan" — Plus Jakarta Sans, 12px, weight 600, `color: var(--ledger-ink3)`.
- **Trend pill (right):** Only if `reportData.comparisonData` has previous data. Calculate `pct = ((curr - prev) / prev) * 100`. Pill: `padding: 3px 8px; border-radius: 999px; background: var(--ledger-pos)22` (if down) or `var(--ledger-neg)22` (if up), `color: var(--ledger-pos)` or `var(--ledger-neg)`, JetBrains Mono, 11px, weight 700. Content: `▼ 8%` or `▲ 12%` (use `.toFixed(0)` or `.toFixed(1)`).

### 5.3 Main amount

Big number: `reportData.totalSpent`. Use `<AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />`. Style: JetBrains Mono, 44px, weight 700, `color: var(--ledger-ink)`, `tabular-nums`, `line-height: 1`.

### 5.4 30-day segment bar

Compute `daysInPeriod` from `reportData.startDate` and `reportData.endDate` (use `new Date(...)` math). Compute `daysElapsed` as `min(daysInPeriod, daysBetween(startDate, today))`.

Render `Array.from({ length: daysInPeriod })`.`.map((_, i) => <div ... />)` in a flex row, `gap: 6, margin-top: 14`.

Each bar: `flex: 1, height: 22, border-radius: 3`. If `i < daysElapsed`: `background: var(--theme-accent), opacity: 0.4 + (i / daysElapsed) * 0.6`. Otherwise: `background: var(--ledger-sunken), opacity: 1`.

### 5.5 Footer row

Flex row, `justify-content: space-between, margin-top: 10`. JetBrains Mono, 11px, `color: var(--ledger-ink3)`, `tabular-nums`.

- **Left:** `{daysElapsed} / {daysInPeriod} gün`
- **Right:** `₺{dailyAvg} /gün ort.` — where `dailyAvg = reportData.totalSpent / daysElapsed` formatted with `toLocaleString('tr-TR', { maximumFractionDigits: 0 })`.

---

## 6. MobileFilterRow — Filter Chip Row

**Path:** `components/mobile/MobileFilterRow.tsx`
**Design source:** `variant-b-shell.jsx` lines 157-204 (`B_Filters`)

Wrapper: `padding: 0 16px 14px, display: flex, flex-direction: column, gap: 10`.

### 6.1 Flag chip row (line 1)

Horizontal scrollable, `overflow-x: auto; display: flex; gap: 6`. Render one button per `FLAGS` entry (from props).

Each chip:
- `display: flex; align-items: center; gap: 6`
- `padding: 7px 12px`
- `border-radius: 999px`
- **Active state:** `background: var(--ledger-ink); color: var(--ledger-bg)`
- **Inactive state:** `background: var(--ledger-surface); color: var(--ledger-ink2)`
- `font: Plus Jakarta Sans, 13px, weight 600`
- `whitespace: nowrap`

Inside each chip, render an **initial badge** circle:
- `width: 18, height: 18, border-radius: 9`
- Active: `background: var(--ledger-bg); color: var(--ledger-ink)`
- Inactive: `background: var(--ledger-sunken); color: var(--ledger-ink3)`
- Content: first letter of `flag.label` (e.g. "F" for Fatih)
- After badge: the full label text

`onClick`: call `handleFlagChange(flag.value)`.

### 6.2 Date + search row (line 2)

Flex row, `gap: 8`.

**Date button:**
- `padding: 7px 12px, border-radius: 999, background: var(--ledger-surface)`
- Content: `[Calendar icon 13px] {label} {compactCode}`
- Label: Plus Jakarta Sans 12 weight 600
- Compact code: JetBrains Mono 10 weight 500, color `var(--ledger-ink3)`
- `onClick`: cycle to next preset in `dateOptions` array (see ReportView.tsx line 295)

Use existing `dateOptions = [{id:'thisMonth', label:'Bu Ay', compact:'BA'}, ...]`.

**Search button:**
- Same style, content: `[Search icon 12px] Ara`
- Opens the existing `TransactionSearch` component in a modal or expands inline

**Spacer:** `<div style={{ flex: 1 }} />` after to left-align buttons.

---

## 7. MobileOzetTab — Özet Tab Body

**Path:** `components/mobile/MobileOzetTab.tsx`
**Design source:** `variant-b-content.jsx` lines 4-95 (`B_CategoriesList`)

### 7.1 Section header

Padding `4px 16px 0`. Flex row, `align-items: baseline, justify-content: space-between, padding: 8px 2px 12px`:
- **Left:** "Kategoriler" — Plus Jakarta Sans, 18px, weight 800, `color: var(--ledger-ink)`, `letterSpacing: -0.2px`
- **Right:** `{categories.length} · harcama ⇅` — JetBrains Mono, 11px, weight 600, `color: var(--ledger-ink3)`

### 7.2 Category list

`padding: 0 16px 24px`. Vertical stack of `<MobileCategoryRow />`, `gap: 8`.

Iterate `reportData.categories.slice(0, visibleCount)`. Implement "load more" pagination (batch of 20) the same way the current mobile layout does (see ReportView.tsx `visibleCategoryCount` logic).

### 7.3 Weekly recap (preserved)

**At the bottom of the Özet tab only**, render `<WeeklyRecapCard reportData={reportData} />`. Wrap in `padding: 16px` to match design spacing. This is an **explicit user requirement**: "Retain the weekly summary report card and keep it at the bottom of the 'Özet' tab."

### 7.4 Category search & report brief

Above the categories list, render:
- `<ReportSearchPanel reportData={reportData} ... />` (existing component from `ReportView.tsx` line 70)
- `<ReportBriefEntryCard brief={reportBrief} onOpen={...} />` (existing)

Both already use compatible styling — wrap each in `padding: 0 16px 10px` to align with the new gutter.

---

## 8. MobileCategoryRow — Single Category Card

**Path:** `components/mobile/MobileCategoryRow.tsx`
**Design source:** `variant-b-content.jsx` lines 27-91

### 8.1 Container

Outer: `background: var(--ledger-surface); border-radius: 16; overflow: hidden`.
Shadow: `inset 0 0 0 0.5px var(--ledger-hairline)` (dark) or `0 1px 2px rgba(0,0,0,0.03)` (light).

State: `const [isOpen, setOpen] = useState(false)`.

### 8.2 Header row

Flex row, `padding: 14px 16px, gap: 12, align-items: center, cursor: pointer`.

**Icon circle (left):**
- `width: 40, height: 40, border-radius: 12`
- `background: ${color}22` light, `${color}33` dark (where color is from MUTED_PALETTE by index)
- `color: ${color}`
- Contains a 19px Lucide icon chosen by `getIcon(category.categoryName)` — see existing `components/CategoryCard.tsx` lines 14-38 for the icon map. Reuse that helper.

**Middle (flex: 1, minWidth: 0):**
- **Line 1:** Flex row, `gap: 6, align-items: baseline`
  - Category name: Plus Jakarta Sans, 15px, weight 700, `color: var(--ledger-ink)`
  - If `budgetUsedPct > 100`, append **AŞTI badge**: `padding: 1px 6px; border-radius: 999px; background: var(--ledger-neg)22; color: var(--ledger-neg); font: JetBrains Mono 9 weight 700; letterSpacing: 0.3; text: "AŞTI"`
- **Line 2:** Flex row, `gap: 8, margin-top: 3, align-items: center`
  - `{count} işlem` — JetBrains Mono 10 weight 500, `color: var(--ledger-ink3)`
  - Bullet `•` — `color: var(--ledger-ink4)`, 9px
  - **Budget progress bar** (only if `budgetedAmount` exists): `flex: 1, maxWidth: 80, height: 3, background: var(--ledger-sunken), border-radius: 2, position: relative`. Inside, `<div style={{ position:'absolute', inset:0, width: ${pct}%, background: over ? var(--ledger-neg) : color, border-radius: 2 }} />`
  - `%{pct}` — JetBrains Mono 10 weight 600

**Right (text-align: right):**
- **Amount:** JetBrains Mono, 15px, weight 700, `color: var(--ledger-ink)`. Format: `₺{totalAmount.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`
- **Trend badge** (below, if `trendPct !== 0 && |trendPct| >= 5`): JetBrains Mono 10 weight 700. Up: `color: var(--ledger-neg)`, prefix `▲`. Down: `color: var(--ledger-pos)`, prefix `▼`. Format: `{prefix} {Math.abs(trendPct).toFixed(1)}%`. **Always use 1 decimal** (user feedback from earlier session).

### 8.3 Expand arrow

Show a `<ChevronDown />` (14px) at the far right that rotates 180° when open. **Always render the arrow on every category card** regardless of whether merchants exist (user feedback from earlier session — arrow was previously only shown when merchants existed).

### 8.4 Expanded merchants section

When `isOpen`: render `padding: 0 16px 12px 68px` (68px left aligns with name).

Compute merchants from `category.transactions` using **net-aware** math:

```ts
const merchantMap = new Map<string, { amount: number; count: number }>();
category.transactions.forEach(tx => {
  const payee = tx.payee_name || 'Bilinmeyen';
  const amt = -(tx.amount / 1000); // expense positive, refund negative
  const existing = merchantMap.get(payee) ?? { amount: 0, count: 0 };
  merchantMap.set(payee, { amount: existing.amount + amt, count: existing.count + 1 });
});
const merchants = Array.from(merchantMap.entries())
  .map(([name, v]) => ({ name, ...v }))
  .filter(m => m.amount > 0) // hide merchants that net to zero
  .sort((a, b) => b.amount - a.amount)
  .slice(0, 8);
```

Render each merchant:
- Flex row, `padding: 8px 0, border-top: 0.5px solid var(--ledger-hairline), justify-content: space-between`
- **Left:** name (Plus Jakarta Sans 13 weight 600 color ink2) + count (JetBrains Mono 10 color ink3)
- **Right:** amount (JetBrains Mono 13 weight 700 color ink2)

**Empty state:** If `merchants.length === 0`, render a single row: `<div>Bu dönemde net harcama yok</div>` — same styling, italic, color ink3.

---

## 9. MobileAnalizTab — Analiz Tab Body

**Path:** `components/mobile/MobileAnalizTab.tsx`
**Design source:** `variant-b-content.jsx` lines 97-240 (`B_Analiz`)

Wrapper: `padding: 0 16px 100px`. Four cards stacked with `margin-bottom: 10` between:

### 9.1 Cumulative chart card ("Kümülatif")

Card: `background: var(--ledger-surface); border-radius: 20; padding: 18`.

**Header** (flex between, margin-bottom: 4):
- Left: eyebrow "KÜMÜLATİF" + total amount underneath (AnimatedCounter, JetBrains Mono 24 weight 700)
- Right: trend pill `▼ ₺8.364` (from comparisonData) + caption "vs geçen ay" beneath

**Chart (SVG)**, dims `W=320, H=170, PAD={l:30, r:12, t:10, b:20}`:
- Gridlines at `y = 0, 60k, 120k, 180k` (max `y = 180000`). Stroke: `var(--ledger-hairline)`. Labels on left: JetBrains Mono 8 `var(--ledger-ink3)`.
- X-axis labels: days 1, 10, 20, 30. JetBrains Mono 8.
- **Previous line**: dashed `3 3`, stroke `var(--ledger-ink3)`, `opacity: 0.5`, `stroke-width: 1.2`
- **Current area fill**: `linearGradient id="bGrad"` from `var(--theme-accent)` at 0.28 opacity to 0 opacity
- **Current line**: `stroke: var(--theme-accent), stroke-width: 2.25, fill: none, stroke-linecap: round`
- **End dot**: two concentric circles at last point — r=5 accent 0.22 opacity, r=3 accent solid

Data source: compute cumulative sums from `reportData.comparisonData`. Each point has `{current, previous, index}`. Build paths by mapping index→x and cumulative value→y.

You can **reuse the existing `<MonthComparisonChart />` component** inside this card if its visual is close enough. If it doesn't match, re-implement the SVG inline per above.

### 9.2 Donut + breakdown card ("Dağılım")

Card styling same. Eyebrow "DAĞILIM" (margin-bottom: 14).

Flex row, `align-items: center, gap: 18`:

**Donut (SVG 120x120), r=48**:
- Top 6 categories by amount
- Each arc: `stroke-width: 16, stroke-dasharray: len-2 / C-len+2`, `stroke-dashoffset` accumulated
- Color per slice from MUTED_PALETTE[i]
- Center text: `₺{(TOTAL/1000).toFixed(1)}k` (JetBrains Mono 14 weight 700) + "TOPLAM" beneath (Plus Jakarta Sans 9 ink3)

**Legend (right, flex: 1):** Top 4 categories
- Each row: `padding: 5px 0, flex align gap 8`
- 8x8 color chip (`border-radius: 2`)
- Name (flex: 1, Plus Jakarta Sans 12 weight 600 color ink2)
- Percentage right-aligned (JetBrains Mono 11 weight 700 color ink) — format `%{pct.toFixed(1)}`

**Alternative:** Reuse the existing `<PieChartSection />` if its visual matches closely.

### 9.3 Day-of-week card ("Hafta Ritmi")

Card styling same.

**Header** (flex between, margin-bottom: 14):
- Eyebrow "HAFTA RİTMİ"
- Average caption: `ort. ₺{avg}` (JetBrains Mono 10 ink3)

**Bar chart:**
- Flex row, `align-items: flex-end, gap: 8, height: 90`
- For each day Mon-Sun (`DOW` data from `reportData.dayOfWeekStats`):
  - Column `flex: 1, flex-direction: column, align-items: center, gap: 6`
  - Bar: `width: 100%, height: (amount/max)*80, border-radius: 6`. If weekend (Cmt, Paz — index ≥ 5): `background: var(--theme-accent)`. Else: `background: var(--ledger-sunken)`.
  - Day label beneath: Plus Jakarta Sans 10. Weekend: weight 700 `color: var(--ledger-ink)`. Weekday: weight 500 `color: var(--ledger-ink3)`.

Turkish day labels (short): `['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']`.

**Alternative:** Reuse existing `<DayOfWeekChart />` if its visual matches.

### 9.4 Who split card ("Kim Harcadı")

Card styling same. Eyebrow "KİM HARCADI" (margin-bottom: 14).

**Stacked bar** (margin-bottom: 14): `height: 8, border-radius: 4, overflow: hidden, display: flex`. Inside: one `<div style={{ width: pct%, background: color }} />` per flag, colors cycling through `[var(--theme-accent), var(--ledger-ink2), var(--ledger-ink3)]`.

**Legend list**, one row per flag:
- Flex row, `padding: 8px 0, border-top: 0.5px solid hairline` (not on first)
- 28x28 initial circle: `border-radius: 14, background: color + (dark ? '44' : '22'), color: color`, initial text Plus Jakarta Sans 11 weight 700
- Full label (flex: 1, 14 weight 600 ink)
- `%{pct}` JetBrains Mono 11 weight 600 ink3 (margin-right: 12)
- Amount (JetBrains Mono 13 weight 700 ink)

Calculate splits by grouping `reportData.categories[*].transactions` by `flag_name` and summing `(-tx.amount/1000)`.

---

## 10. MobileGelecekTab — Gelecek Tab Body

**Path:** `components/mobile/MobileGelecekTab.tsx`
**Design source:** `variant-b-content.jsx` lines 242-298 (`B_Gelecek`)

Wrapper: `padding: 0 16px 100px`. Two cards stacked with `margin-bottom: 10`.

Data source: `reportData.upcomingScheduled: ExpandedScheduledTransaction[]` (see `types.ts` line 376). Filter to next 30 days by computing `daysUntil = Math.floor((new Date(u.date) - new Date()) / 86400000)`.

### 10.1 30-day summary card

Card: `background: var(--ledger-surface); border-radius: 20; padding: 18`.

**Eyebrow:** "ÖNÜMÜZDEKI 30 GÜN" — Plus Jakarta Sans, 11px, weight 700, uppercase, letter-spacing 0.4, `color: var(--ledger-ink3)`.

**Main amount row** (flex baseline gap 8, margin-top: 4):
- Big total: `by30 = upcoming30Days.reduce((s, u) => s + |u.amount|/1000, 0)`. Use `<AnimatedCounter>` at 32px weight 700 ink.
- Count caption: `/ {upcomingScheduled.length} ödeme` — JetBrains Mono 11 weight 600 ink3.

**3 pills row** (margin-top: 14, flex gap 8, each `flex: 1`):

Each pill: `background: var(--ledger-sunken); border-radius: 12; padding: 10px 12px`.

- **"SABİT"**: sum of `u` where `u.isRecurring === true`
- **"DEĞİŞKEN"**: `by30 - fixed`
- **"TAHMİN"**: next-month projection (use historical average from `reportData.historicalMonthlyAverage` if available, else `by30`)

Pill content:
- Eyebrow label (Plus Jakarta Sans 10 weight 700 uppercase letter-spacing 0.3 ink3)
- Amount (margin-top 3, JetBrains Mono 14 weight 700 ink, format `₺{n.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`)

### 10.2 Calendar list card ("Takvim")

Card: `background: var(--ledger-surface); border-radius: 20; padding: 6px 0`.

**Header:** `padding: 10px 18px 8px`. Eyebrow "TAKVİM" (same style as above).

**Rows** (one per upcoming transaction, sorted by date ascending):

Each row: `display: flex; align-items: center; gap: 12; padding: 10px 18px; border-top: 0.5px solid var(--ledger-hairline)`.

- **Day counter (left):** `width: 42, height: 42, border-radius: 12, background: var(--ledger-sunken), flex-direction: column, align-items: center, justify-content: center`. Content: days count (JetBrains Mono 16 weight 800 ink line-height 1) + "GÜN" (Plus Jakarta Sans 8 weight 700 uppercase letter-spacing 0.4 ink3 margin-top 1).
- **Middle (flex: 1):**
  - Payee name: Plus Jakarta Sans 14 weight 700 ink
  - Below (margin-top 3, flex gap 6 align center):
    - If `u.isRecurring`: "SABİT" badge — `padding: 1px 6px; border-radius: 999; background: var(--theme-accent)22; color: var(--theme-accent); font: Plus Jakarta Sans 9 weight 700 letter-spacing 0.3 uppercase`
    - Confidence: `%{confidence} güven` (JetBrains Mono 10 weight 600 ink3). Compute confidence as 100 if recurring, else 75.
- **Right:** amount JetBrains Mono 14 weight 700 ink, no decimals.

### 10.3 Fallback for empty data

If `reportData.upcomingScheduled` is empty/undefined, render: `<Loader />` inside the card, or an empty-state message "Yaklaşan ödeme yok".

### 10.4 Preserving existing GelecekTab

The existing `<GelecekTab />` component (lazy-loaded) also has flag-filtering and extra features. **Option A (simpler):** wrap and restyle the existing component. **Option B (cleaner match):** rebuild the Gelecek view inline as specified above, using `reportData.upcomingScheduled` directly. The design strongly favors Option B.

---

## 11. MobileZekaTab — Zeka Tab Body

**Path:** `components/mobile/MobileZekaTab.tsx`
**Design source:** `variant-b-content.jsx` lines 300-378 (`B_AI`)

Wrapper: `padding: 0 16px 100px`.

### 11.1 Gradient hero insight card

Card: `background: linear-gradient(135deg, var(--theme-accent), color-mix(in srgb, var(--theme-accent) 80%, black))`. `border-radius: 24; padding: 22; margin-bottom: 10; color: #fff`.

**Top row** (flex gap 6 align-center margin-bottom 12 opacity 0.9):
- `<Sparkles size={14} color="white" />`
- "BU AY NASIL GİDİYOR" — Plus Jakarta Sans 10 weight 800 uppercase letter-spacing 0.5

**Headline** (Plus Jakarta Sans 22 weight 700 line-height 1.25 letter-spacing -0.3):

Dynamic message, e.g. "Geçen aya göre ₺8.364 daha az harcadın. [Kategori X] bütçesi aşıldı." — where `₺8.364 daha az` is underlined (`textDecoration: underline; textDecorationThickness: 2px; textUnderlineOffset: 3px`). Compute from `reportData.comparisonData` and `budgetOverview`.

**Stats row** (margin-top: 18, padding-top: 14, border-top: 1px solid rgba(255,255,255,0.2), flex gap 16):

Three columns, each: eyebrow (JetBrains Mono 9 opacity 0.8 uppercase letter-spacing 0.5) + amount (JetBrains Mono 15 weight 700 margin-top 2).

- **KAZANÇ**: amount saved vs previous period
- **AŞIM**: amount over budget (from `budgetOverview`)
- **TAHMİN**: end-of-month projection

### 11.2 Insight cards

For each AI insight (generate these or pull from existing `YapayZekaTab`), render a card:

Card: `background: var(--ledger-surface); border-radius: 16; padding: 16; margin-bottom: 8; display: flex; gap: 12`.

**Icon circle (left):** `width: 36, height: 36, border-radius: 12, flex-shrink: 0`.

Four kinds with associated colors/icons:

| Kind | Tag | Color | Icon |
|---|---|---|---|
| win | KAZANÇ | `var(--ledger-pos)` | Check |
| watch | DİKKAT | `var(--ledger-warn)` | Bell |
| trend | DESEN | `var(--theme-accent)` | TrendingUp |
| forecast | TAHMİN | `var(--ledger-ink2)` | Target |

Background: `${color}22` light, `${color}33` dark. Icon: 16px at `color`, stroke 2.25.

**Body (flex: 1, minWidth: 0):**
- Top row (flex gap 8 align center margin-bottom 4): tag (Plus Jakarta Sans 9 weight 800 letter-spacing 0.6 color `color`) + number `0{i+1}` (JetBrains Mono 9 color `var(--ledger-ink4)`)
- Title: Plus Jakarta Sans 14 weight 700 ink margin-bottom 3
- Body: Plus Jakarta Sans 12 ink3 line-height 1.5

### 11.3 Ask-AI pill bar

Fixed at end. `margin-top: 10, background: var(--ledger-surface), border-radius: 999, padding: 12px 16px, flex align-center gap 10`.

- `<Sparkles size={14} color={accent} />`
- Placeholder text (flex: 1): "Harcamalarınız hakkında sorun…" Plus Jakarta Sans 13 ink3
- Send button: `width: 30, height: 30, border-radius: 999, background: var(--theme-accent)`, contains `<ArrowRight size={14} color="white" strokeWidth={2.25} />`

Wire onClick to open the existing AI chat modal/flow (keep functionality — only restyle).

---

## 12. MobileTabBar — Fixed Bottom Tab Bar

**Path:** `components/mobile/MobileTabBar.tsx`
**Design source:** `variant-b-content.jsx` lines 381-438 (`B_TabBar`)

Two variants exist; we use the **bar variant** (not the floating pill) because it matches the design screenshots.

### 12.1 Container

```
position: fixed;
bottom: 0; left: 0; right: 0;
z-index: 50;
background: var(--ledger-bg);
padding-bottom: max(22px, env(safe-area-inset-bottom));
padding-top: 6px;
display: flex;
box-shadow: 0 -1px 0 var(--ledger-hairline);
```

### 12.2 Tabs

Exactly 4 tabs in this order (user's explicit requirement):

```ts
const tabs = [
  { id: 'ana',        label: 'Özet',    icon: PieChart },
  { id: 'deneysel',   label: 'Analiz',  icon: BarChart2 },
  { id: 'gelecek',    label: 'Gelecek', icon: Clock },
  { id: 'yapayzeka',  label: 'Zeka',    icon: Sparkles },
];
```

### 12.3 Each tab button

```
flex: 1;
display: flex;
flex-direction: column;
align-items: center;
gap: 3px;
padding: 8px 0;
border: none;
background: transparent;
cursor: pointer;
color: ${active ? 'var(--theme-accent)' : 'var(--ledger-ink3)'};
```

- Icon: 20px, `strokeWidth: ${active ? 2.25 : 1.75}`, color matches button color
- Label: Plus Jakarta Sans 10 `fontWeight: ${active ? 700 : 500}` `letterSpacing: 0.3`

On click, call `setActiveTab(tab.id)` and `window.scrollTo({ top: 0, behavior: 'smooth' })`.

**Remove** the existing bottom tab bar in `ReportView.tsx` lines 1234-1297.

---

## 13. ReportView.tsx Changes

### 13.1 TAB_ORDER fix (line 149)

**Current** (wrong order for swipe navigation):
```ts
const TAB_ORDER = ['ana', 'gelecek', 'deneysel', 'yapayzeka'];
```

**Change to** (matches tab bar order Özet/Analiz/Gelecek/Zeka):
```ts
const TAB_ORDER = ['ana', 'deneysel', 'gelecek', 'yapayzeka'];
```

### 13.2 Replace mobile section (lines 440-1304)

Delete the entire `<div className="xl:hidden ...">` block (lines 443-1304) and replace with:

```tsx
{/* MOBILE / TABLET LAYOUT */}
<div className="xl:hidden">
  {reportData && (
    <MobileLedgerLayout
      reportData={reportData}
      reportBrief={reportBrief}
      isBackgroundRefreshing={isBackgroundRefreshing}
      isSharedView={isSharedView}
      isRefreshing={isRefreshing}
      handleRefresh={handleRefresh}
      setStep={setStep}
      selectedFlag={selectedFlag}
      handleFlagChange={handleFlagChange}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      selectedDatePreset={selectedDatePreset}
      handleDatePreset={handleDatePreset}
      showCustomDateInput={showCustomDateInput}
      startDate={startDate}
      endDate={endDate}
      setStartDate={setStartDate}
      setEndDate={setEndDate}
      onGenerateReport={onGenerateReport}
      toggleTheme={toggleTheme}
      theme={theme}
      selectedBudget={selectedBudget}
      selectedAccount={selectedAccount}
      FLAGS={FLAGS}
      onRulesChanged={onRulesChanged}
    />
  )}
</div>
```

Add import at top:
```ts
import { MobileLedgerLayout } from './mobile/MobileLedgerLayout';
```

### 13.3 Loading skeleton

Keep the existing loading skeleton (ReportView.tsx lines 273-293) but wrap it in a check that only shows on mobile. Or move it inside `MobileLedgerLayout` when `!reportData`.

### 13.4 Custom date sheet

The existing custom-date modal (lines 444-529) should move into `MobileLedgerLayout.tsx` (it's the same design — just paste as-is and wire props through).

---

## 14. Utilities

### 14.1 Currency formatting

Use existing `formatCurrency(amount)` from `utils/index.ts`, or inline:
```ts
const fmt = (n: number, decimals = 0) =>
  `₺${n.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
```

For big numbers, use the existing `<AnimatedCounter value={...} format="currency" smallDecimals={true} />`.

### 14.2 Date helpers

```ts
const daysBetween = (a: string | Date, b: string | Date) =>
  Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

const turkishMonth = (d: string | Date) =>
  new Date(d).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase();
```

### 14.3 Icon mapping

Reuse the `getIcon(name)` helper from `components/CategoryCard.tsx` (lines 14-38) — already uses Lucide icons matched to Turkish category names. Extract it into `components/mobile/getCategoryIcon.ts` so both files can import it.

---

## 15. Accessibility

- All buttons need `aria-label` (back button: "Geri", theme toggle: "Temayı değiştir", accent picker: "Renk teması", tab bar: `aria-label="Ana sekmeler"` + each button `aria-selected={isActive} role="tab"`)
- Preserve existing focus states (don't remove outline)
- Support keyboard navigation: tabs should respond to arrow keys (see existing `ReportView.tsx` tab swipe logic)
- Respect `prefers-reduced-motion` — check the existing `isLiteMode` pattern and replicate

## 16. Performance

- Lazy-load tab contents: keep `MobileGelecekTab` and `MobileZekaTab` as dynamic imports (already the pattern)
- Virtualize the category list — reuse `VirtualCategoryCard` from ReportView.tsx if staying with lazy-mount, else use `IntersectionObserver` as in that file
- Wrap expensive render trees in `React.memo`
- Use `motion.div` with `layoutId` only where strictly needed (first time a card appears) to avoid layout thrash
- `tabular-nums` on all monetary figures to prevent reflow as values animate

## 17. Testing the implementation

After implementing, verify each of the 4 tabs against the design screenshots:

### Özet tab
- [ ] Header shows "NİSAN 2026" eyebrow + "Harcama" title
- [ ] Hero card: rounded 24px, total spent, ▼/▲ trend pill, 30 day-segments, `x/30 gün` + daily average
- [ ] Flag chips with circular initial badge (active = ink bg, inactive = surface bg)
- [ ] Date button shows current preset label
- [ ] Category cards (rounded-16) each with 40x40 colored icon, name, AŞTI badge if over budget, transaction count + budget bar, amount + trend
- [ ] **Every** category card has expand arrow (not just some)
- [ ] Expanded merchant rows show net-positive merchants only (THY should net to 0 if refunded)
- [ ] Trend shows 1 decimal (e.g. "8.3%", not "8.345678%")
- [ ] WeeklyRecapCard at bottom of tab

### Analiz tab
- [ ] Kümülatif card with SVG line chart (current solid accent, previous dashed gray, area gradient fill)
- [ ] Dağılım donut with 6 slices, center total, 4-row legend
- [ ] Hafta Ritmi bar chart — weekend bars in accent, weekdays in sunken
- [ ] Kim Harcadı stacked bar + flag rows with initial circle, %, amount

### Gelecek tab
- [ ] 30-day summary card with big total + 3 pills (Sabit/Değişken/Tahmin) in sunken bg
- [ ] Takvim list with 42x42 day counter, payee name, SABİT badge if recurring, confidence %, amount

### Zeka tab
- [ ] Gradient hero (accent→accent darker) with Sparkles icon, headline (with underlined delta), 3-stat row
- [ ] 4 insight cards (KAZANÇ/DİKKAT/DESEN/TAHMİN) with colored icon bg + title + body
- [ ] Ask AI pill bar at bottom

### Chrome
- [ ] No floating back/refresh/theme buttons anywhere (all unified into header)
- [ ] Bottom tab bar order: Özet → Analiz → Gelecek → Zeka
- [ ] Swiping right on Özet goes to Analiz; swiping left on Zeka goes to Gelecek
- [ ] Light/dark theme toggle works, accent picker opens ThemePicker

---

## 18. Known Prior Fixes

These were already fixed in the current branch and must be preserved:

1. **Service worker reload loop** (`public/sw.js` line ~220): delete `sw-recover` param before `window.location.replace(...)` so retry doesn't re-enter the loop. Cache version bumped to `v7` to force update on stuck clients.

2. **Trend decimals** in `LedgerCategoryTable.tsx`: `%{Math.abs(pct).toFixed(1)}` (not `toFixed(0)` or default).

3. **Net-aware merchant calc** in `LedgerCategoryTable.tsx` and `LedgerAnalytics.tsx`: use `-(tx.amount/1000)` (sign-aware) and `.filter(m => m.amount > 0)` so refunded transactions (e.g. THY booking + cancel) net to zero and drop out of the top-merchants list.

4. **Expand arrows on all categories**: removed the `{merchants && ...}` guard so the chevron renders for every category row; added empty-state row "Bu dönemde net harcama yok" for categories whose merchants all net to zero.

---

## 19. Commit & branch

All changes go to branch `claude/implement-harcama-takip-redesign-447Mq` (updates PR #216).

Commit message template:
```
Redesign mobile Ledger layout (variant-B Vault)

- New MobileLedgerLayout + 4 tab components
- Rounded 24/20/16 cards, pill chips, monospaced numbers
- 30-day hero segment bar, donut breakdown, gradient AI hero
- Remove old floating back/refresh/theme buttons
- Reorder tabs to Özet/Analiz/Gelecek/Zeka
- Keep WeeklyRecapCard at bottom of Özet
```

Push with `git push -u origin claude/implement-harcama-takip-redesign-447Mq` (no --force).

---

## 20. Quick reference: what to read first

1. `/tmp/design/harcamatakip/project/variant-b-shell.jsx` (207 lines) — header, hero, filters
2. `/tmp/design/harcamatakip/project/variant-b-content.jsx` (440 lines) — all four tab contents + tab bar
3. `/tmp/design/harcamatakip/project/icons.jsx` (53 lines) — icon shapes for reference
4. `components/ReportView.tsx` line 443-1304 — what you're replacing
5. `components/CategoryCard.tsx` — existing icon map to copy
6. `index.css` lines 150-229 — `--ledger-*` variables already defined

---

**End of document.** If anything here is ambiguous, compare directly with the JSX in `variant-b-shell.jsx` / `variant-b-content.jsx` — that is the source of truth.







