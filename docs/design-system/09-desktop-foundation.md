# HarcamaTakip desktop design foundation

Status: Option A selected — responsive, typography, and density foundations complete; live capture pending
Last audited: 2026-09-04
Scope: report experience at the `xl` desktop breakpoint and above. Mobile remains the approved reference system.

## 1. Executive read

The current desktop report is a dense Ledger workspace rather than a mobile layout stretched across a screen. It has a strong information architecture:

`topbar → left navigation → KPI strip + contextual filters → scrollable content → optional right rail`

The strongest continuity choice is to keep this topology, the warm Kağıt surface language, shared semantic colors, and monospaced financial values. The main desktop decision is how much context should remain permanently visible: the current three-region workspace is useful, but it can become visually busy at the lower edge of the desktop breakpoint.

The visual choice is represented in [desktop-direction-options.html](./mockups/desktop-direction-options.html). The selected responsive contract is visualized in [desktop-option-a-responsive.html](./mockups/desktop-option-a-responsive.html); remaining live-data and device checks are recorded below as environment-dependent validation.

## 2. Current runtime anatomy

### Shell

| Area | Current implementation | Audit note |
|---|---|---|
| Activation | `hidden xl:flex`; desktop begins at Tailwind `xl` | The transition is abrupt at 1280px; validate the breakpoint with real content width. |
| Outer shell | Fixed viewport, centered, maximum 1560px | Good for wide monitors; the side gutters should remain quiet and intentional. |
| Topbar | 48px high, 20px horizontal padding, bottom hairline | Efficient but very compact for the number of actions it contains. |
| Left rail | 216px, sunken background, scrollable | Carries five report destinations, people, date presets, and sync status. |
| Main region | Flexible center column with KPI strip and independent scroll | Clear ownership of the content scroll; preserves persistent context. |
| Right rail | 300px, contextual upcoming payments and intelligence | Valuable when populated; empty state currently collapses its visual purpose. |
| Content column | 1020px maximum, 22px outer content padding | Gives charts and tables room while avoiding very long lines. |

### Navigation and filtering

- Topbar actions: global command/search button, refresh, budget settings, theme menu, alerts, and profile marker.
- Left navigation: `Özet`, `Rapor`, `Nabız`, `Gelecek`, and `Asistan`, followed by person filters and date presets.
- Non-summary tabs add a 38px contextual date filter bar below the KPI strip.
- Desktop category interaction uses a dense table row plus a 400px right-side detail drawer.
- Assistant uses a persistent right-hand chat column on its own tab; it is not a transient toast or snackbar.

### Content by destination

| Destination | Current desktop composition |
|---|---|
| Özet | 7/5 narrative + budget/movers split, comparison, trend card, brief, intelligence, weekday chart |
| Rapor | Search, 5/7 donut + top payees split, sortable/groupable category table |
| Nabız | Two-column pulse cards, 7/5 weekday/person split |
| Gelecek | 5/7 upcoming-payment and future-month split beside payment schedule |
| Asistan | 7/5 insights beside a sticky assistant transcript/composer |

## 3. Current visual language

### Surfaces and depth

- Canvas and rails use `var(--ledger-bg)` / `var(--ledger-sunken)`.
- Primary panels use `var(--ledger-surface)` with hairline borders.
- The desktop report is predominantly opaque; generic glass utilities are present elsewhere but are not the current desktop report baseline.
- KPI cards use subtle 12px rounding and a light 1px/4px active-state cue.
- Major narrative and chart surfaces use 20px rounding; the category table is intentionally flatter and separated by hairlines.
- The category drawer uses a left border plus a restrained shadow to signal a temporary layer.

### Typography

- `DNum`, `DLabel`, table amounts, trend values, and chart values use the runtime `--font-financial` / `--font-body` tokens.
- The topbar brand and section headings use the runtime `--font-title` token, so all five approved pairings apply consistently across the desktop shell.
- The desktop theme menu now exposes the same five approved independent font pairings as mobile, with `Geist Signal` as the default.
- Desktop body sizes are intentionally compact: 10–13px labels/copy, 24–44px KPI/display values, and 11–13px table amounts.

### Geometry inventory

| Family | Current geometry | Approved desktop contract |
|---|---:|---|
| Topbar | 48px high; 30px circular controls | Keep the compact visual language, but verify 44px effective hit areas or provide a keyboard-equivalent path. |
| Sidebar item | 5–6px responsive vertical padding; 2px active edge | Keep the slightly denser rhythm without removing the two-line label hierarchy; add explicit selected semantics and a comfortable focus state. |
| KPI card | 12px radius; 16px × 18px padding; 12px gap | Promote to a named desktop KPI token; keep the active metric treatment restrained. |
| Main card | 20px radius; 12–16px gaps | Align with the mobile 20px insight-card family where the content is conceptually shared. |
| Table | Flat surface; 0.5px separators; 11px row padding | Preserve density; make row and expansion controls keyboard-operable. |
| Drawer | Responsive `clamp(22rem, 27vw, 25rem)`; right-side slide; 20px internal cards | Keep as the desktop counterpart to the mobile detail sheet. |
| Assistant panel | 20px radius; minimum 520px height; sticky | Keep persistent context, but validate scroll ownership and large-text behavior. |

## 4. Strengths to preserve

1. The five-destination information architecture matches the approved mobile system.
2. The desktop table gives the report a genuinely inspectable, finance-oriented surface.
3. Shared semantic colors make trend meaning consistent across desktop and mobile.
4. `MotionConfig reducedMotion="user"` and `useReducedMotion()` are already present in the desktop shell.
5. The right rail and category drawer provide progressive disclosure without forcing every detail into the main table.
6. The desktop shell remains visually distinct from a generic glass dashboard while retaining the Ledger identity.

## 5. Risks and inconsistencies to resolve during implementation

### Interaction and accessibility

- Topbar controls are 30px, the theme trigger is 30px, table expansion is 22px, and the assistant send action is 30px. These are visually compact but require device/keyboard validation against the same comfort rule used on mobile.
- Sidebar navigation buttons expose the active destination with `aria-current`; people and date filters expose pressed state.
- Category rows are clickable `<tr>` elements; the table’s expand action is a separate small button. The row navigation path needs a keyboard-equivalent contract.
- The detail drawer has a dialog role and Escape handling, but focus return/trapping and `aria-modal` behavior should be confirmed.
- Hover-only row tinting should have a focus-visible equivalent.

### Responsive behavior

- `xl` remains the desktop/mobile switch; at 1280px the approved responsive rail, search, KPI, and table bounds protect the center region.
- The topbar search uses a bounded fluid width; live capture should confirm truncation and action density at 1280px and 1440px.
- Wide charts and the category table are protected by the 1560px shell cap, capped content column, and table overflow wrapper.

### Token drift

- Desktop components now use named responsive tokens for shell geometry, grid/stack gaps, card radii, table density, and drawer width; shadows remain component-specific because they express layer hierarchy.
- `DL` provides the semantic color facade, and the desktop contract now has a named responsive geometry token layer.
- The desktop shell imports several mobile cards directly. This is good for semantic parity where intentional, but their mobile padding/geometry should be explicitly classified as shared or desktop-adapted before more reuse.
- Older design-system files mention six themes, Plus Jakarta Sans, and JetBrains Mono. The current runtime truth is nine theme families plus the five approved independent font pairings.

## 6. Apple-informed desktop boundary

Use the local iOS 26 Design Bible as consultation only, with the project runtime and web platform taking precedence.

- Keep real buttons, inputs, table semantics, focus states, and keyboard navigation.
- Treat the left rail and right rail as product-specific workspace navigation/context, not imitation native chrome.
- Use a drawer/dialog for category detail and keep Escape/focus return predictable.
- Prefer opaque Ledger surfaces and hairlines for the dense report; reserve translucency for contextual overlays where it adds useful continuity.
- Do not introduce a Material-style shadow ladder, outlined-field-heavy styling, snackbar/toast feedback, or a decorative floating action button.
- Keep reduced motion, larger text, contrast, and reduced-transparency fallbacks in the desktop acceptance pass.

## 7. Desktop direction choices

The decision mockup compares three layout treatments with the same Kağıt palette, data hierarchy, and five destinations:

| Option | Direction | Trade-off |
|---|---|---|
| A | Ledger Workspace — current three-region shell | Highest continuity and context; densest at 1280px. Selected and implemented. |
| B | Focus Canvas — persistent left rail, contextual right rail | More reading room and fewer competing surfaces; right-rail context becomes less immediate. |
| C | Command Center — KPI-first, chart/table workspace, assistant as a contextual tool | Strong analysis posture; risks weakening the conclusion-first narrative and five-destination continuity. |

That sequence is complete: topology, responsive geometry tokens, and approved desktop font-pairing controls are now documented below. Future refinements follow [10-handoff-checklist.md](./10-handoff-checklist.md).

### Decision G — Option A selected

Option A is approved as the desktop topology. Its implementation keeps the three-region workspace but replaces rigid viewport assumptions with responsive tokens:

- shell maximum: `97.5rem` / 1560px;
- sidebar: `clamp(11.5rem, 15vw, 13.5rem)`;
- right rail: `clamp(15rem, 20vw, 18.75rem)`;
- content column: `63.75rem` / 1020px maximum, full-width when the center region is narrower;
- outer content padding, KPI gaps, and command-search width use `clamp()` values;
- the category table is protected by an overflow container instead of forcing the entire shell wider.

The responsive implementation reference is [desktop-option-a-responsive.html](./mockups/desktop-option-a-responsive.html). At smaller desktop widths, the rails and controls compress within their readable bounds; at wider widths, the content column remains capped so charts and narrative copy do not become uncomfortably wide. No desktop region is replaced by a separate visual language.

### Decision H — Desktop font pairing parity

The five approved pairings are available from the desktop theme popover as well as the mobile theme sheet. The comparison reference is [desktop-font-pairing-options.html](./mockups/desktop-font-pairing-options.html). Pairing changes only the shared title, body, and financial font tokens; responsive geometry and semantic color roles remain unchanged.

### Decision I — Desktop density and token pass

The final desktop pass consolidates the repeated geometry into responsive tokens: grid gaps settle between 12–14px, stack gaps between 12–16px, KPI and feature-card radii come from the Ledger radius scale, table cells share a bounded vertical rhythm, and the category drawer contracts at the compact breakpoint. The title font token also replaces the remaining desktop serif fallback so the approved pairing is visible everywhere.

The visual reference is [desktop-density-token-pass.html](./mockups/desktop-density-token-pass.html). It compares the compact, balanced, and wide states while keeping the same Option A topology.

## 8. Desktop acceptance checklist

Outstanding live validation should cover at minimum:

- 1280px, 1440px, and 1728px viewport widths;
- Kağıt light/dark plus at least one high-contrast palette and Contra AMOLED where applicable;
- keyboard traversal and visible focus for every action;
- VoiceOver/browser accessibility tree for navigation, tables, drawers, and assistant controls;
- larger browser text / Dynamic Type equivalent without clipped KPI or table content;
- reduced motion and reduced transparency;
- empty, loading, error, shared-summary, and populated data states;
- no competing scroll containers that trap the user or obscure the drawer/composer;
- category table sorting, grouping, expansion, and detail opening without hover-only affordances.

The mobile foundation remains the authority for shared semantic roles, font pairing policy, category colors, and the Apple-informed interaction boundary.

## 9. QA pass record

The code-level pass now covers the compact navigation rhythm, responsive shell bounds, sortable table headers, keyboard activation for category rows, desktop category anchors used by search, and category-drawer dialog semantics with initial focus, focus return, and Tab containment.

The reviewable visual matrix is [desktop-validation-matrix.html](./mockups/desktop-validation-matrix.html), with representative populated states at 1280px, 1440px, and 1728px. A live browser/device pass remains required for VoiceOver announcements, large-text reflow, contrast variants, and pointer behavior; the local Vite listener is currently blocked by the execution environment.
