# Components

> Runtime note (2026-09-04): the current mobile component contract is authoritative in [08-mobile-foundation.md](./08-mobile-foundation.md), while the responsive desktop surface is finalized in [09-desktop-foundation.md](./09-desktop-foundation.md). This file retains the earlier Ledger/Vault component notes as historical context.

## Ledger Theme — Desktop Components

### Hero Row (`LedgerHeroRow`)

A full-width summary bar at the top of the desktop report.

- Total spent: JetBrains Mono, 44px, weight 700, `--ledger-ink`
- Trend pill: JetBrains Mono, 11px, weight 600; `▲` in `--ledger-neg`, `▼` in `--ledger-pos`
- Budget progress bar: track `--ledger-bar`, fill `--theme-accent`, height 4px, radius 2px
- Period label: Plus Jakarta Sans, 10px, weight 600, uppercase, `letter-spacing: 0.5px`, `--ledger-ink3`

### Category Table (`LedgerCategoryTable`)

Dense data-table row, no card border, hairline separator between rows.

- Icon circle: 40×40, radius 12px, background `color+"22"`, icon 19px Lucide stroke 1.75
- Name: Plus Jakarta Sans, 15px, weight 700, `--ledger-ink`
- Amount: JetBrains Mono, 15px, weight 700, `--ledger-ink`, `tabular-nums`
- Trend: JetBrains Mono, 10px, weight 700; always 1 decimal place (e.g. `▲ 8.3%`)
- AŞTI badge: radius 999px, background `--ledger-neg+"22"`, color `--ledger-neg`; 9px, weight 700, uppercase

### Filter Bar (`LedgerFilterBar`)

Horizontal row of pill chips for flag / period filtering.

- Active chip: background `--ledger-ink`, color `--ledger-bg`
- Inactive chip: background `--ledger-sunken`, color `--ledger-ink2`
- Padding: `7px 12px`, radius `9999px`
- Font: Plus Jakarta Sans, 13px, weight 600

### Sidebar (`LedgerSidebar`)

Left rail, width `--shell-rail-width` (17rem).

- Background: `--ledger-surface`
- Section heading: Plus Jakarta Sans, 10px, weight 700, uppercase, `letter-spacing: 0.4px`, `--ledger-ink3`
- Active nav item: gradient fill with `--theme-accent`, white text, radius 12px

---

## Vault Theme — Mobile Components

### Mobile Header

Sticky top bar. Three zones in a flex row, padding `6px 16px 12px`.

```
[ 36×36 back btn ]  [ eyebrow / title block ]  [ 36×36 accent ]  [ 36×36 theme toggle ]
```

- All buttons: 36×36, radius 12px, background `--ledger-surface`
- Eyebrow: Plus Jakarta Sans, 10px, weight 600, uppercase, `letter-spacing: 0.5px`, `--ledger-ink3`
- Title "Harcama": Plus Jakarta Sans, 20px, weight 800, `letter-spacing: -0.3px`, `--ledger-ink`

### Hero Card

Rendered on Özet tab only. Container padding `6px 16px 14px`.

Card: radius 24px, padding 20px, `--ledger-surface`.
Shadow (light): `0 2px 14px rgba(0,0,0,0.04), 0 0 0 0.5px rgba(0,0,0,0.04)`
Shadow (dark): `0 0 0 0.5px var(--ledger-hairline)`

- Eyebrow "Bu Ay Harcanan": Plus Jakarta Sans, 12px, weight 600, `--ledger-ink3`
- Hero amount: JetBrains Mono, 44px, weight 700, `--ledger-ink`, `tabular-nums`
- Trend pill: radius 999px, background `color+"22"`, JetBrains Mono 11px weight 700
- 30-day segment bar: flex row of `daysInPeriod` bars, each `height 22px, radius 3px`. Elapsed bars: `--theme-accent`, opacity gradient `0.4→1.0`. Future bars: `--ledger-sunken`.
- Footer: JetBrains Mono, 11px, `--ledger-ink3`; left: `{elapsed}/{total} gün`, right: daily avg

### Category Row Card

- Container: radius 16px, `--ledger-surface`, overflow hidden
- Icon circle: 40×40, radius 12px, MUTED_PALETTE color with `"22"` / `"33"` alpha
- Name: Plus Jakarta Sans, 15px, weight 700, `--ledger-ink`
- Amount: JetBrains Mono, 15px, weight 700, `--ledger-ink`, `tabular-nums`
- Transaction count: JetBrains Mono, 10px, weight 500, `--ledger-ink3`
- Budget bar: height 3px, radius 2px, track `--ledger-sunken`, fill `color` or `--ledger-neg` if over
- Expand chevron: 14px, always rendered, rotates 180° when open
- Expanded merchants: left-indented 68px, border-top `0.5px solid --ledger-hairline`

### Filter Row

Wrapper: `padding: 0 16px 14px`, two lines stacked with `gap: 10`.

**Line 1 — Flag chips:** Horizontally scrollable, `gap: 6`.
Active: bg `--ledger-ink`, color `--ledger-bg`.
Inactive: bg `--ledger-surface`, color `--ledger-ink2`.
Initial badge inside chip: 18×18 circle, radius 9.

**Line 2 — Date + search:** Small pill buttons, bg `--ledger-surface`, radius 999px, `padding: 7px 12px`.

### Bottom Tab Bar

```
position: fixed; bottom: 0; left: 0; right: 0;
padding-bottom: max(22px, env(safe-area-inset-bottom));
padding-top: 6px;
background: --ledger-bg;
box-shadow: 0 -1px 0 var(--ledger-hairline);
```

Four tabs in order: **Özet** → **Analiz** → **Gelecek** → **Zeka**

- Active: color `--theme-accent`, icon strokeWidth 2.25, label weight 700
- Inactive: color `--ledger-ink3`, icon strokeWidth 1.75, label weight 500
- Label: Plus Jakarta Sans, 10px, `letter-spacing: 0.3px`

---

## Shared Component Patterns

### Buttons

| Variant | Background | Text | Radius |
|---------|-----------|------|--------|
| Primary | `linear-gradient(135deg, --theme-accent, color-mix(...accent 70%, white 12%))` | white | 12px |
| Secondary | `--ledger-surface` | `--ledger-ink` | 12px |
| Destructive | `--ledger-neg+"22"` | `--ledger-neg` | 12px |
| Glass | `rgba(255,255,255,0.65)` + blur | `--neo-ink` | 12px |

Primary button shadow: `0 12px 28px color-mix(in srgb, --theme-accent 30%, transparent)`

### Badges / Tags

```
padding: 1px 6px (or 3px 8px for larger)
border-radius: 9999px
font: JetBrains Mono, 9–11px, weight 700–800
letter-spacing: 0.3–0.6px
text-transform: uppercase
```

| Tag type | Background | Color |
|----------|-----------|-------|
| AŞTI (over-budget) | `--ledger-neg+"22"` | `--ledger-neg` |
| SABİT (recurring) | `--theme-accent+"22"` | `--theme-accent` |
| KAZANÇ (win insight) | `--ledger-pos+"22"` | `--ledger-pos` |
| DİKKAT (watch) | `--ledger-warn+"22"` | `--ledger-warn` |

### Insight Cards (Zeka tab)

Card: radius 16px, padding 16px, `--ledger-surface`, flex row, gap 12.

Icon circle: 36×36, radius 12px, `flex-shrink: 0`.

| Kind | Tag | Color | Icon |
|------|-----|-------|------|
| win | KAZANÇ | `--ledger-pos` | Check |
| watch | DİKKAT | `--ledger-warn` | Bell |
| trend | DESEN | `--theme-accent` | TrendingUp |
| forecast | TAHMİN | `--ledger-ink2` | Target |

### Gradient Hero (Zeka tab)

```css
background: linear-gradient(135deg, var(--theme-accent),
  color-mix(in srgb, var(--theme-accent) 80%, black));
border-radius: 24px;
padding: 22px;
color: white;
```

### Donut Chart

SVG 120×120, `r=48`, `stroke-width: 16`. Top 6 categories, colors from MUTED_PALETTE.
Center label: JetBrains Mono 14px weight 700 + "TOPLAM" 9px Plus Jakarta Sans ink3.

### Progress Segment Bar (Hero)

30 equal-width bars in a flex row, `gap: 6`, each `height: 22px, radius: 3px`.
Elapsed: `--theme-accent`, opacity `0.4 + (i / daysElapsed) * 0.6`.
Future: `--ledger-sunken`.
