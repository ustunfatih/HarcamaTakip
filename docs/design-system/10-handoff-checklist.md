# HarcamaTakip design-system handoff

Status: approved mobile and desktop foundation; maintenance checklist active
Last updated: 2026-09-04

This is the maintenance contract for future UI work. Read it with the viewport-specific foundations:

- [08-mobile-foundation.md](./08-mobile-foundation.md) — mobile Ledger shell, controls, sheets, tabs, themes, and Apple-informed behavior.
- [09-desktop-foundation.md](./09-desktop-foundation.md) — responsive Option A workspace, desktop typography, density, and accessibility contract.
- [00-index.md](./00-index.md) — complete document map.

## Approved decisions

| Area | Decision |
|---|---|
| Product language | Opaque warm Ledger surfaces; Apple guidance is advisory, not a replacement for the project identity. |
| Mobile topology | Option A: pinned header → filters → five report sections → fixed tab bar. |
| Desktop topology | Option A: topbar → left navigation → KPI/filter context → flexible center → optional right rail. |
| Palette | All nine runtime families remain selectable; Kağıt is the default/template theme. |
| Typography | Pairings 01, 03, 07, 09, and 10 remain selectable; 01 Geist Signal is the default. |
| Financial values | Always use `--font-financial` / `--ledger-font-mono` with tabular figures. |
| Desktop density | Compact navigation, responsive gaps, capped content width, and table overflow protection. |

## Source hierarchy

When guidance conflicts, resolve it in this order:

1. Active runtime behavior and component code.
2. `utils/themes.ts`, `index.css`, and bundled assets in `public/fonts/`.
3. The mobile and desktop foundation documents linked above.
4. Historical design notes and mockups.
5. `/Volumes/Mini/vibecoded/ios26-design-bible` as a consulting reference only.

## Future-change checklist

Before merging a UI change, confirm:

- [ ] The change belongs to Ledger, and does not introduce an accidental second visual language.
- [ ] Existing semantic tokens are reused; add a named token before adding repeated geometry literals.
- [ ] `--font-title`, `--font-body`, and `--font-financial` remain the only runtime font hooks for report UI.
- [ ] Monetary values keep mono/tabular treatment; positive, negative, warning, and category colors retain their meanings.
- [ ] Mobile behavior is checked at 375px, 390px, and 430px, including safe-area and bottom-tab clearance.
- [ ] Desktop behavior is checked at 1280px, 1440px, and 1728px; center content remains flexible and readable.
- [ ] Tables, drawers, sheets, tabs, and assistant controls have real semantics, visible focus, and keyboard equivalents.
- [ ] Large text, high contrast, dark/AMOLED where supported, reduced motion, and reduced transparency are considered.
- [ ] Empty, loading, error, shared-view, and populated states preserve the same hierarchy.
- [ ] The relevant foundation document, decision log, and mockup are updated when a visual rule changes.

## Apple-informed boundary

Use the local Design Bible to polish behavior: real controls, clear focus, predictable sheets/dialogs, system-first accessibility, and restrained materials. Keep the project’s intentional exceptions: opaque Ledger cards, the dense desktop workspace, semantic category colors, and web-appropriate responsive behavior. Do not add Material-style elevation ladders, outlined-field-heavy forms, snackbars/toasts, or decorative floating action buttons without a new explicit decision.

## Review references

- [mobile-option-a-foundation-lock.html](./mockups/mobile-option-a-foundation-lock.html)
- [mobile-font-pairing-options-10.html](./mockups/mobile-font-pairing-options-10.html)
- [mobile-color-theme-options.html](./mockups/mobile-color-theme-options.html)
- [mobile-option-a-component-rules.html](./mockups/mobile-option-a-component-rules.html)
- [mobile-validation-matrix.html](./mockups/mobile-validation-matrix.html)
- [desktop-option-a-responsive.html](./mockups/desktop-option-a-responsive.html)
- [desktop-font-pairing-options.html](./mockups/desktop-font-pairing-options.html)
- [desktop-density-token-pass.html](./mockups/desktop-density-token-pass.html)
- [desktop-validation-matrix.html](./mockups/desktop-validation-matrix.html)

## Validation boundary

The checked-in static and targeted validation passes include mobile bootstrap checks, desktop/mobile TSX syntax checks, and whitespace/diff checks. A live populated-data browser capture and device-level VoiceOver pass remain environment-dependent: the local Vite listener is blocked in the current execution environment, and the local report path requires the project’s external data credentials.
