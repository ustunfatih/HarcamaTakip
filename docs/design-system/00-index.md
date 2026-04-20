# HarcamaTakip Design System

This folder documents the complete design system for the HarcamaTakip PWA.

## Files

| File | Contents |
|------|----------|
| [01-colors.md](./01-colors.md) | All color tokens — Ledger, Vault, Neo-Glass, and semantic palettes |
| [02-typography.md](./02-typography.md) | Font families, scale, and usage rules |
| [03-spacing-radius.md](./03-spacing-radius.md) | Spacing scale, border radii, layout grid |
| [04-themes.md](./04-themes.md) | The 6 user-selectable accent themes (Dusk, Void, Midnight Rose, Sakura, Glacier, Serenity) |
| [05-components.md](./05-components.md) | Core UI component patterns — cards, buttons, chips, tab bars |
| [06-motion.md](./06-motion.md) | Animation durations, easing, keyframes |
| [07-glass.md](./07-glass.md) | iOS 26 Liquid Glass system — blur levels, opacity, specular highlights |

## Two Visual Languages

The app ships two distinct visual languages that share the same token foundation:

### Ledger
A warm-paper, editorial fintech aesthetic used for the **desktop layout**. Cream backgrounds, warm near-blacks, and a 12-color muted category palette. High information density with a data-table feel.

### Vault
A Revolut-inspired, rounded-card mobile layout. Same tokens as Ledger but expressed through 24/20/16 px radius cards, pill filter chips, monospaced hero numbers, and a fixed bottom tab bar. Used for the **mobile layout**.

Both sit on top of the **Neo-Glass Bold** macro design language: iOS 26 Liquid Glass surfaces, Plus Jakarta Sans display type, JetBrains Mono for all financial figures, and six dynamic accent themes the user can switch at runtime.
