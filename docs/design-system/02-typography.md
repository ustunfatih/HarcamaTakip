# Typography

> Runtime note (2026-09-04): the active default is pairing 01, Geist Signal. The five approved pairings are independent of color themes and are available from both mobile and desktop controls; the current runtime contract is documented in [08-mobile-foundation.md](./08-mobile-foundation.md) and [09-desktop-foundation.md](./09-desktop-foundation.md). The family names and examples below are retained as migration history.

## Font Families

| Role | Family | Fallback Stack | CSS Token |
|------|--------|---------------|-----------|
| Display / UI | Plus Jakarta Sans | `-apple-system, BlinkMacSystemFont, sans-serif` | `--font-title`, `--font-body` |
| Financial / Mono | JetBrains Mono | `IBM Plex Mono, ui-monospace, SFMono-Regular, Menlo, monospace` | `--font-financial` |
| Serif (editorial) | Instrument Serif | `Georgia, Times New Roman, serif` | `--font-serif` |

**Rule:** Every monetary figure must use `--font-financial` with `font-variant-numeric: tabular-nums` to prevent layout shift as values animate.

---

## Type Scale (iOS HIG)

### CSS Variables (glass.css)

| Token | Size | Line Height | Weight | Use |
|-------|------|------------|--------|-----|
| `--text-largeTitle` | 34px | 41px | 700 | Hero page titles |
| `--text-title1` | 28px | 34px | 700 | Section titles |
| `--text-title2` | 22px | 28px | 700 | Card headings |
| `--text-title3` | 20px | 25px | 600 | Sub-section headings |
| `--text-headline` | 17px | 22px | 600 | Emphasized body |
| `--text-body` | 17px | 22px | 400 | Body copy |
| `--text-callout` | 16px | 21px | 400 | Secondary body |
| `--text-subheadline` | 15px | 20px | 400 | Subheadings |
| `--text-footnote` | 13px | 18px | 400 | Fine print |
| `--text-caption1` | 12px | 16px | 400 | Captions |
| `--text-caption2` | 11px | 13px | 400 | Micro labels |

### Tailwind Utilities

These map to the same scale via `text-hig-*` classes:

```
text-hig-largeTitle   text-hig-title1    text-hig-title2
text-hig-title3       text-hig-headline  text-hig-body
text-hig-callout      text-hig-subheadline  text-hig-footnote
text-hig-caption1     text-hig-caption2
```

---

## Ledger / Vault Type Usage

| Element | Family | Weight | Size | Tracking |
|---------|--------|--------|------|----------|
| App title "Harcama" | Plus Jakarta Sans | 800 | 20px | `-0.3px` |
| Eyebrow labels (uppercase) | Plus Jakarta Sans | 600–700 | 10px | `+0.4–0.5px` |
| Section headings "Kategoriler" | Plus Jakarta Sans | 800 | 18px | `-0.2px` |
| Card headings | Plus Jakarta Sans | 700–800 | 15–18px | `-0.2px` |
| Body / row labels | Plus Jakarta Sans | 500–600 | 12–14px | normal |
| Hero amount | JetBrains Mono | 700 | 44px | `tabular-nums` |
| Standard amounts | JetBrains Mono | 700 | 13–15px | `tabular-nums` |
| Trend percentages | JetBrains Mono | 700 | 10–11px | `tabular-nums` |
| Tags / badges | Plus Jakarta Sans or JetBrains Mono | 700–800 | 9–11px | `+0.3–0.6px` |
| Eyebrow meta (e.g. "NİSAN 2026") | Plus Jakarta Sans | 600 | 10px | `+0.5px`, uppercase |

---

## Weight Reference

| Token | Value |
|-------|-------|
| `--weight-regular` | 400 |
| `--weight-medium` | 500 |
| `--weight-semibold` | 600 |
| `--weight-bold` | 700 |
| Extra Bold | 800 |

---

## Rules

1. All monetary / numeric outputs → `font-family: var(--font-financial); font-variant-numeric: tabular-nums`
2. Uppercase micro-labels always use `letter-spacing: 0.4–0.6px`
3. Hero headlines use negative tracking (`letter-spacing: -0.2px` to `-0.4px`)
4. Never mix font families within a single label or badge
5. Line height for dense financial rows: `1.1–1.25`; body copy: `1.45–1.5`
