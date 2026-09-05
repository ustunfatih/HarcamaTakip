# Spacing & Border Radius

> Runtime note (2026-09-04): the mobile contract is implemented through the shared `--ledger-mobile-*` tokens documented in [08-mobile-foundation.md](./08-mobile-foundation.md). The finalized responsive desktop measurements use the `--ledger-desktop-*` tokens documented in [09-desktop-foundation.md](./09-desktop-foundation.md).

## Spacing Scale (4pt grid)

| Token | rem | px | Use |
|-------|-----|----|-----|
| `--ledger-space-1` | 0.25rem | 4px | Icon internal padding, micro gaps |
| `--ledger-space-2` | 0.5rem | 8px | Tight row gaps, badge padding |
| `--ledger-space-3` | 0.75rem | 12px | Chip padding horizontal |
| `--ledger-space-4` | 1rem | 16px | Card padding (mobile compact) |
| `--ledger-space-5` | 1.25rem | 20px | Card padding (standard) |
| `--ledger-space-6` | 1.5rem | 24px | Section-internal gap |
| `--ledger-space-8` | 2rem | 32px | Between cards |
| `--ledger-space-10` | 2.5rem | 40px | Section-to-section gap |

Also available as `--spacing-1` through `--spacing-10` in `glass.css` (same values).

### Tailwind Utilities

Standard Tailwind `p-*`, `gap-*`, `m-*` utilities map to the same 4pt scale.

---

## Border Radius

| Token | Value | Use |
|-------|-------|-----|
| `--ledger-radius-xs` | 8px (0.5rem) | Small chips, icon bg circles, day counters |
| `--ledger-radius-sm` | 12px (0.75rem) | Standard chips, small buttons, icon circles |
| `--ledger-radius-md` | 16px (1rem) | Category row cards (mobile Vault) |
| `--ledger-radius-lg` | 20px (1.25rem) | Standard content cards (mobile Vault) |
| Hero / primary card | 24px | Hero card, primary modal panels |
| `--ledger-radius-pill` | 9999px | Filter chips, trend pills, tags |

### Radius by Element

| Element | Radius | Notes |
|---------|--------|-------|
| Hero card | 24px | Mobile Vault hero |
| Analytics / Analiz cards | 20px | Mobile Vault analytics cards |
| Category row cards | 16px | Mobile Vault category list |
| Desktop card panels | 24px | `--card-radius` token |
| Small chips / icon bg | 12px | |
| Icon circle (40×40) | 12px | Category icon background |
| Day counter (42×42) | 12px | Gelecek tab calendar |
| Filter / pill chips | 9999px | Fully rounded |
| Trend / badge pills | 9999px | |
| Buttons (primary) | 12px | Standard button corner |

### Concentric Radius Rule

When a smaller element sits inside a larger one, subtract the parent's padding from the parent radius to get the child radius:

```
child_radius = parent_radius - parent_padding
Example: card radius 20px, padding 16px → inner element 4–8px
```

---

## Layout Grid

| Token | Value | Use |
|-------|-------|-----|
| `--page-x` | 1rem (→1.5rem ≥640px) | Page horizontal gutter |
| `--page-max` | 36rem → 74rem → 92rem | Max content width (mobile → tablet → desktop) |
| `--section-gap` | 1.75rem → 2rem → 2.35rem | Vertical gap between sections |
| `--shell-gap` | 1.5rem → 1.75rem → 2rem | Shell / panel gap |
| `--shell-rail-width` | 17rem | Left sidebar width (desktop) |
| `--shell-aside-width` | 22rem | Right rail width (desktop) |

### Mobile Layout

- Content padding: `16px` horizontal gutter
- Card stack gap: `8px` (mobile Vault cards)
- Bottom tab bar height: `~64px` + `env(safe-area-inset-bottom)`
- Content bottom padding: `96px` (clears tab bar + safe area)
