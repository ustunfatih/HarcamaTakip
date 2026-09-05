# HarcamaTakip Design System

The approved source of truth is split by viewport: [08-mobile-foundation.md](./08-mobile-foundation.md) governs the mobile Ledger and [09-desktop-foundation.md](./09-desktop-foundation.md) governs the responsive desktop Ledger. The final maintenance rules live in [10-handoff-checklist.md](./10-handoff-checklist.md).

This folder documents the complete design system for the HarcamaTakip PWA.

## Files

| File | Contents |
|------|----------|
| [01-colors.md](./01-colors.md) | All color tokens — Ledger, Vault, Neo-Glass, and semantic palettes |
| [02-typography.md](./02-typography.md) | Font families, scale, and usage rules (historical notes plus runtime pointer) |
| [03-spacing-radius.md](./03-spacing-radius.md) | Spacing scale, border radii, layout grid |
| [04-themes.md](./04-themes.md) | Historical accent-theme notes; current nine runtime families are recorded in 08 |
| [05-components.md](./05-components.md) | Core UI component patterns — cards, buttons, chips, tab bars |
| [06-motion.md](./06-motion.md) | Motion principles and legacy/general utilities; active rules are in 08 and 09 |
| [07-glass.md](./07-glass.md) | Historical Liquid Glass exploration; not the active Ledger baseline |
| [08-mobile-foundation.md](./08-mobile-foundation.md) | Current mobile audit, tokens, component contracts, Apple-informed rules, and decision log |
| [09-desktop-foundation.md](./09-desktop-foundation.md) | Desktop audit, responsive Option A foundation, typography parity, density tokens, and validation record |
| [10-handoff-checklist.md](./10-handoff-checklist.md) | Approved decisions, source hierarchy, future-change checklist, and validation boundary |

## Two Visual Languages

The app ships two distinct visual languages that share the same token foundation:

### Ledger
A warm-paper, editorial fintech aesthetic used across the current report shell. Cream backgrounds, warm near-blacks, and a 12-color muted category palette. The approved mobile and desktop foundations are recorded in [08-mobile-foundation.md](./08-mobile-foundation.md) and [09-desktop-foundation.md](./09-desktop-foundation.md).

### Mobile Ledger
The active mobile layout expresses the Ledger language through 20/18/16px cards, pill filters, monospaced financial values, progressive disclosure, bottom sheets, and a fixed bottom tab bar. “Vault” is historical naming in older notes, not a separate current mobile shell.

The project still contains generic Neo-Glass/Liquid Glass utilities and theme alternatives, but the active report uses the opaque Ledger baseline, nine runtime theme families, and five approved independent font pairings. Apple’s local design-bible material is advisory; see the mobile and desktop foundation documents for the adopted boundary.
