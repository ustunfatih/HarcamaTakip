# Colors

> Runtime note (2026-09-04): this file contains the original Ledger token record. The active nine-theme values and current `--ledger-ink-1/2/3` aliases are maintained in [08-mobile-foundation.md](./08-mobile-foundation.md) and consumed by the responsive desktop contract in [09-desktop-foundation.md](./09-desktop-foundation.md).

## 1. Ledger Theme — Warm Paper Palette

Used by both the desktop Ledger layout and the mobile Ledger layout via CSS custom properties. “Vault” is historical naming.

### Light Mode

| Token | Value | Purpose |
|-------|-------|---------|
| `--ledger-bg` | `#F6F5F2` | Page background (warm off-white) |
| `--ledger-surface` | `#FFFFFF` | Card / panel surface |
| `--ledger-sunken` | `#EFEDE7` | Inset areas, filter chips (inactive) |
| `--ledger-hairline` | `rgba(17,17,17,0.08)` | Dividers, inner borders |
| `--ledger-ink` | `#111111` | Primary text |
| `--ledger-ink2` | `#3D3D3D` | Secondary text |
| `--ledger-ink3` | `#6E6E6E` | Tertiary / label text |
| `--ledger-ink4` | `#9A9A9A` | Disabled / eyebrow text |
| `--ledger-bar` | `#D4D1C8` | Progress bar track |
| `--ledger-pos` | `#1B5E4A` | Positive delta / under-budget |
| `--ledger-neg` | `#B23A2C` | Negative delta / over-budget |
| `--ledger-warn` | `#B7842A` | Warning state |

### Dark Mode

| Token | Value | Purpose |
|-------|-------|---------|
| `--ledger-bg` | `#0E0E10` | Page background |
| `--ledger-surface` | `#17171A` | Card surface |
| `--ledger-sunken` | `#0A0A0C` | Inset areas |
| `--ledger-hairline` | `rgba(255,255,255,0.08)` | Dividers |
| `--ledger-ink` | `#F3F1EC` | Primary text (warm white) |
| `--ledger-ink2` | `#C9C7C1` | Secondary text |
| `--ledger-ink3` | `#8A8884` | Tertiary text |
| `--ledger-ink4` | `#5C5A55` | Disabled text |
| `--ledger-bar` | `#2A2A2F` | Progress bar track |
| `--ledger-pos` | `#7FD4B4` | Positive delta |
| `--ledger-neg` | `#E88B7D` | Negative delta |
| `--ledger-warn` | `#E8BA6D` | Warning state |

### Card Shadows

```
Light: 0 1px 2px rgba(0,0,0,0.03)
Dark:  inset 0 0 0 0.5px var(--ledger-hairline)
```

---

## 2. Muted Category Palette

Twelve earth-tone colors for category icon backgrounds. Cycle by category index.

| Index | Token | Value | Swatch |
|-------|-------|-------|--------|
| 0 | `--cat-0` | `#7C8C74` | Sage green |
| 1 | `--cat-1` | `#B07A6B` | Terracotta |
| 2 | `--cat-2` | `#8C7A9A` | Dusty purple |
| 3 | `--cat-3` | `#C8A36F` | Warm amber |
| 4 | `--cat-4` | `#6B8C94` | Slate teal |
| 5 | `--cat-5` | `#9A8476` | Warm taupe |
| 6 | `--cat-6` | `#7689A8` | Steel blue |
| 7 | `--cat-7` | `#A8856B` | Caramel |
| 8 | `--cat-8` | `#748C84` | Muted jade |
| 9 | `--cat-9` | `#9A7A7A` | Dusty rose |
| 10 | `--cat-10` | `#8C9474` | Olive |
| 11 | `--cat-11` | `#6B7A8C` | Cool slate |

**Icon background usage:**
```
Light: background = color + "22"  (≈13% opacity)
Dark:  background = color + "33"  (≈20% opacity)
```

---

## 3. Neo-Glass Bold Palette

The macro design language tokens, used for the glass layer and Neo-style accents.

| Token | Value | Purpose |
|-------|-------|---------|
| `--neo-ink` | `#0B0D12` | Dark mode inverse, deep black |
| `--neo-surface` | `#F4F7FF` | Base page background |
| `--neo-glass` | `rgba(255,255,255,0.65)` | Glass panel fill |
| `--neo-blue` | `#2F6BFF` | Electric blue accent |
| `--neo-cyan` | `#20D9FF` | Cyan accent |
| `--neo-lime` | `#7CFF6B` | Lime accent |
| `--neo-coral` | `#FF6B6B` | Coral accent |
| `--neo-amber` | `#FFB547` | Amber accent |
| `--neo-magenta` | `#FF5AB6` | Magenta accent |

---

## 4. iOS HIG System Colors

Used for interactive elements and semantic feedback.

| Token | Light | Dark |
|-------|-------|------|
| `--hig-blue` | `#007AFF` | `#0A84FF` |
| `--hig-green` | `#00C853` | `#00E676` |
| `--hig-red` | `#FF3B30` | `#FF453A` |
| `--hig-orange` | `#FF9500` | `#FF9F0A` |
| `--hig-yellow` | `#FFCC00` | `#FFD60A` |
| `--hig-purple` | `#AF52DE` | `#BF5AF2` |
| `--hig-teal` | `#5AC8FA` | `#64D2FF` |
| `--hig-indigo` | `#5856D6` | `#5E5CE6` |
| `--hig-pink` | `#FF2D55` | `#FF375F` |

---

## 5. Semantic Color Usage Rules

- **Positive delta / under budget** → `--ledger-pos`
- **Negative delta / over budget** → `--ledger-neg`
- **Warning / approaching limit** → `--ledger-warn`
- **Primary interactive accent** → `--theme-accent` (runtime, user-selected)
- **Text hierarchy** → `--ledger-ink` → `--ledger-ink2` → `--ledger-ink3` → `--ledger-ink4`
- **Page depth** → `--ledger-bg` (deepest) → `--ledger-surface` → above surface (no token, use white)
- **Inset / recessed** → `--ledger-sunken`
- Never use a raw hex for interactive or semantic states; always use a token.
