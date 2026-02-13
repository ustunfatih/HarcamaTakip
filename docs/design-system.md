# HarcamaTakip Design System (Neo-Glass Bold)

## 1) Direction
- **Style**: Neo-Glass Bold
- **Tone**: high-contrast, confident, editorial‑meets‑fintech
- **Principles**: clarity over decoration, bold color for emphasis, glass for depth, motion for meaning

## 2) Typography
- **Display**: Clash Display (headlines, hero, top KPIs)
- **Body**: Inter (content, labels, UI)

### Loading Fonts (required)
- Add font files to `public/fonts/`:
  - `ClashDisplay-Variable.woff2` (or weights 400/500/600/700)
  - `Inter-Variable.woff2` (or weights 400/500/600/700)
- Ensure licensing covers web embedding.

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
- **Electric Blue**: `#2F6BFF`
- **Cyan**: `#20D9FF`
- **Lime**: `#7CFF6B`
- **Coral**: `#FF6B6B`
- **Amber**: `#FFB547`
- **Magenta**: `#FF5AB6`

### Usage
- Use **one primary accent per section**.
- Secondary accents only for secondary actions or chart differentiation.
- Avoid multi‑accent overload in a single card.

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
