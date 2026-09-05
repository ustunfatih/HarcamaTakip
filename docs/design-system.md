# HarcamaTakip design system (Friendly ledger)

> Current implementation sources of truth: [mobile foundation](./design-system/08-mobile-foundation.md), [desktop foundation](./design-system/09-desktop-foundation.md), and the [handoff checklist](./design-system/10-handoff-checklist.md). The summary below contains the earlier macro direction and is retained for context where it does not conflict with the active runtime.

> Desktop audit: [docs/design-system/09-desktop-foundation.md](./design-system/09-desktop-foundation.md). The Neo/Glass color, depth, and component notes below are historical experiments; the active report baseline is the opaque Ledger language and the approved responsive mobile/desktop contract.

## 1) Direction
- **Style**: warm editorial household ledger
- **Tone**: trustworthy, friendly, colorful through meaning rather than decoration
- **Principles**: conclusions before charts, progressive disclosure, readable type, stable financial colors, motion for feedback

## 2) Typography
- **Display and body**: bundled Geist variable
- **Financial figures**: bundled Geist Mono variable with tabular figures

The font files live in `public/fonts/`; report components must use the shared font tokens rather than naming unbundled families.

### Suggested sizes
- Hero number: 48–72px, weight 700–800
- Section title: 20–28px, weight 600–700
- UI labels: 10–13px, weight 600–800 (uppercase for micro‑labels)
- Body text: 14–17px, weight 400–500

## 3) Color System (Neo)
### Core
- **Ink**: `#0B0D12`
- **Surface**: `#F4F7FF`
- **Glass**: `rgba(255,255,255,0.65)`

### Accents
- **Brand teal**: `#176B5B`
- **Cyan**: `#20D9FF`
- **Lime**: `#7CFF6B`
- **Coral**: `#FF6B6B`
- **Amber**: `#FFB547`
- **Magenta**: `#FF5AB6`

### Usage
- The user accent controls selection and actions only.
- Green, amber, and red have stable positive, warning, and negative meanings.
- Muted category colors are reserved for categorical differentiation.

## 4) Layout & Spacing
- Use `content-wrap` for page containers.
- Use `section-stack` / `section-stack-tight` for vertical rhythm.
- Avoid nested padding stacks; let tokens control spacing.

## 5) Glass + Depth
- Prefer a **single glass layer** per surface to avoid blur stacking.
- Use bold shadows only for primary cards or hero stats.
- Subtle borders (`1px` at 5–10% opacity) to define edges.

## 6) Motion
- Motion must signal hierarchy or feedback.
- Default durations: 180–260ms
- Respect `prefers-reduced-motion` (disable non‑essential animations).

## 7) Data & Insight UI Patterns
- **Insight Cards**: title + one‑line diagnosis + suggestion
- **Trend Delta**: show `+/- %` and absolute delta
- **Forecast**: always show “today” marker
- **Charts**: strong axis contrast, minimal gridlines

## 8) Component Guidelines
- **Buttons**: bold gradient for primary, glass for secondary
- **Cards**: `24px` radius, emphasize headings with display font
- **Tabs**: use `role=tablist` + `tabpanel` semantics
- **Modals**: glass overlay, single focus path

## 9) Analytics Events (Phase 2)
- `report_generate_start`, `report_generate_success`, `report_generate_error`
- `tab_switch`, `filter_change`, `search_query`
- `share_open`, `share_copy`, `share_mode_toggle`
- `offline_seen`, `offline_retry`, `error_retry`

## 10) Accessibility
- Minimum contrast 4.5:1 for text
- Focus states: `:focus-visible` only, bold outline
- Keyboard navigation for segmented controls and tab bars

## Implementation Notes
- Fonts require assets (see Section 2).
- Avoid purple‑dominant gradients.
- Keep high‑impact CTAs in Electric Blue or Magenta.
