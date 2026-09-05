# HarcamaTakip mobile design foundation

Status: Step 7 complete — approved mobile foundation, validation record, and handoff; desktop companion finalized in 09
Last audited: 2026-09-04
Scope: report experience below the desktop breakpoint; desktop companion rules live in [09-desktop-foundation.md](./09-desktop-foundation.md).

This document is the current implementation-facing source of truth for the mobile review. It records the runtime baseline, the approved Option A direction, and the remaining controlled explorations. Values marked “proposed” are future explorations or implementation details, not changes to the foundation.

## 1. Executive direction

The strongest existing identity is a warm, editorial Ledger: paper-toned canvas, near-black ink, restrained teal accent, monospaced money, compact labels, and rounded opaque cards. The mobile shell already has a coherent information model:

`pinned header → filters → one of five report sections → fixed tab bar`

Recommended direction: preserve that identity and apply Apple-informed behavior selectively:

- Keep the Kağıt palette, Geist pairing, data hierarchy, and category color language.
- Standardize touch targets, focus, VoiceOver labels, sheets, state transitions, contrast, and reduced-motion/reduced-transparency fallbacks.
- Use translucency only where it improves context or hierarchy; do not make every card glass.
- Treat Apple conventions as a consulting layer. Product personality and the existing visual language remain the authority where they intentionally differ.

The visual decision is represented in [mobile-direction-options.html](./mockups/mobile-direction-options.html). The approved reference frame is [mobile-option-a-foundation-lock.html](./mockups/mobile-option-a-foundation-lock.html). Option A is approved. Option B is explicitly excluded from the product direction; Option C is retained only as a possible secondary exploration after the Ledger foundation is established.

## 2. Authority and evidence

### Project authority

1. Rendered runtime behavior and active component code.
2. `utils/themes.ts` and the CSS variables written by `applyTheme()`.
3. `index.css`, `styles/glass.css`, and bundled font assets.
4. Existing design-system notes and Theme Revamp screenshots, used as historical context only when they disagree with runtime code.

The current mobile implementation is `MobileLedgerLayout` and `MobileTabBar`. `LedgerMobileTabBar` is a second, older implementation and should not be used as the mobile baseline without an explicit decision.

### Apple consulting reference

The local reference package is `/Volumes/Mini/vibecoded/ios26-design-bible`. The relevant guidance consulted was:

- `README_CONSTITUTION.md` — Apple runtime and HIG outrank the reference package; accessibility and real controls are non-negotiable.
- `GUIDELINES.md` — system-first shells, native behavior, and avoiding decorative custom chrome.
- `material-to-ios-anti-mapping.md` — avoid Material-style elevation, outlined fields, snackbars/toasts, FABs, and custom app bars; prefer system surfaces, inline feedback, and sheets.
- `ALLOWED_COMPONENTS_DECISION_MATRIX.md` — use List/Form/Detail/Search patterns according to the job of the screen.
- `ai-prompt-pack/Navigation.prompt.md`, `Buttons.prompt.md`, `TextFields_Forms.prompt.md`, `Lists.prompt.md`, and `Sheets_Alerts_Menus.prompt.md` — behavior and accessibility checks.
- `COMPLIANCE.md` — final compliance expectations.

The reference package is advisory for this web PWA. It does not replace the project’s runtime tokens or intentionally branded patterns.

### Verification limitation

The local server and authentication path were verified. The report screen could not complete a live data load because the local environment does not expose `YNAB_ACCESS_TOKEN`; it stops at the existing “Bağlantı Hatası” state. The visual audit therefore combines active source code with the checked-in Theme Revamp screens and a controlled content mockup. A fresh live capture with representative data should be performed before implementation changes.

## 3. Mobile shell and information architecture

The mobile shell is used below the desktop `xl` breakpoint. At larger tablet-sized widths, the content column is capped at Tailwind `max-w-2xl` (42rem / 672px). On phones, content is full width with 16–20px horizontal gutters.

### Global frame

| Area | Current behavior | Standardization note |
|---|---|---|
| Canvas | `var(--ledger-bg)`; default Kağıt light is warm paper | One canvas token per theme; no page-level gradients in the mobile report |
| Header | Sticky at top, bottom hairline, month + “Harcama” title | Keep pinned; compact after scroll for context retention |
| Filter row | Sticky with header; person segmented control, date pill, search button | Keep one horizontal control group; preserve 44px date/search targets |
| Body | `main` with vertical pan; tab content resets scroll on tab change | Keep direct manipulation and predictable reset |
| Bottom navigation | Portalled fixed nav; five tabs; active accent wash slides between tabs | Keep five destinations for now; validate labels and accessibility before altering IA |
| Safe areas | Header and tab bar account for safe-area insets where relevant | Keep for standalone PWA mode |
| Modal sheets | Scrim + bottom panel, max-height 86dvh, Escape to close | Prefer sheet behavior for date/theme/detail tasks |

### Five mobile destinations

| ID | Label | Current job | Primary content |
|---|---|---|---|
| `ana` | Özet | “Durumumuz nasıl?” | Month identity, narrative, budget pace, comparison, movers, upcoming/risk |
| `rapor` | Rapor | “Para nereye gitti?” | Brief, search, cumulative chart, donut, category rows, payees, recap |
| `analiz` | Nabız | “Ne değişti?” | Drivers, pulse cards, week rhythm, person split, intelligence panel |
| `plan` | Gelecek | “Sırada ne var?” | Upcoming fortnight, future months, payment schedule |
| `zeka` | Asistan | “Bana açıkla” | Assistant headline, tagged insights, Q&A transcript, composer |

The distinction between `Özet` and `Rapor` is intentional: `Özet` is conclusion-first; `Rapor` is inspectable detail. Do not collapse them into one overloaded feed without a new visual decision.

## 4. Current visual language

### Composition

- Editorial narrative leads with a large month title (`34px`) and a compact sentence (`21px`), before analytical cards.
- Cards are stacked with 8–10px gaps and 16–20px gutters.
- Money is visually aligned with a monospaced face; labels and explanations use the theme’s body face.
- Category differentiation is muted and categorical, not used as a decorative rainbow.
- Progressive disclosure is used for category merchants, category detail, date ranges, theme selection, and assistant answers.
- Charts use a quiet grid, current-period accent, previous-period dashed line, and a textual legend.

### Current card families

| Family | Geometry | Current use |
|---|---:|---|
| Insight/status card | 20px radius, 18px horizontal padding, 16px vertical padding | Budget status, comparison, movers, small status tiles |
| Narrative/assistant card | 18–24px radius, 16–22px padding | Pulse and assistant lead cards |
| Category row | 16px radius, 40px icon well, 14px vertical row padding | Expandable category summary |
| Sunken tile | 10–12px radius | Stats inside cards, progress wells, selected detail blocks |
| Pill | 9999px radius | Filters, status badges, suggestion chips, compact filter summary |
| Sheet | 22px top radius, 16px side padding | Date, theme, and detail workflows |
| Tab target | 12px radius, minimum 52px height | Fixed bottom navigation |

Cards are mostly opaque `var(--ledger-surface)` surfaces in the active mobile report. The generic `.glass`, `.liquid-glass`, and `.neo-glass` classes remain in the wider codebase, but they are not the dominant surface treatment of `MobileLedgerLayout`.

### Depth

The current mobile shell uses restraint:

- Most report cards have no heavy shadow.
- Category rows use `0 1px 2px rgba(0,0,0,0.03)` in light mode.
- The assistant composer uses `0 4px 16px rgba(0,0,0,0.08)`.
- The tab bar uses a one-pixel top separation.
- Theme `contra` intentionally changes the card shadow language to a tactile offset shadow.

Proposed rule: one depth cue per component family. Avoid stacking backdrop blur, specular overlays, and multiple shadows on small screens.

## 5. Color tokens

### Active default: Kağıt / light

These values are written at runtime by `applyTheme('kagit', 'light')`.

| Token | Value | Role |
|---|---|---|
| `--ledger-bg` | `#F4F1EA` | Mobile canvas |
| `--ledger-surface` | `#FFFFFF` | Raised cards and controls |
| `--ledger-sunken` | `#ECE8DD` | Recessed wells, progress tracks, secondary tiles |
| `--ledger-hairline` | `rgba(20,20,20,0.10)` | Dividers and quiet outlines |
| `--ledger-ink-1` | `#141414` | Primary text and financial values |
| `--ledger-ink-2` | `#5F5B50` | Secondary text and explanations |
| `--ledger-ink-3` | `#98937F` | Meta text, labels, chart axes |
| `--theme-accent` | `#176B5B` | Current chart, actions, selection, identity accent |
| `--ledger-pos` | `#167458` | Lower spend, savings, positive state |
| `--ledger-neg` | `#C23E2E` | Higher spend, negative state, alerts |
| `--ledger-warn` | `#A56A08` | Budget pressure and watch state |
| `--ink-narrative` | `#8A8578` | Low-emphasis connective narrative text |

The separate global HIG variables (`--hig-blue`, `--hig-green`, etc.) are available for system-like or legacy components. The active Ledger mobile report primarily uses semantic theme tokens, not system blue for every action.

### Semantic rules

- Accent means “selected, active, or product-owned action.”
- Positive, negative, and warning colors retain their meanings across theme changes.
- Do not use positive green for a generic decoration or negative red for a category.
- Every trend should include a direction marker or text, not color alone.
- Muted category colors are for categorical differentiation; they should not carry status meaning.
- Long-form narrative connective text may be muted, but labels, amounts, and controls must remain readable at the chosen theme contrast.

### Category palette

The active mobile category and donut components use this fixed muted sequence:

| Index | Value | Typical role |
|---:|---|---|
| 0 | `#7C8C74` | Category 1 |
| 1 | `#B07A6B` | Category 2 |
| 2 | `#8C7A9A` | Category 3 |
| 3 | `#C8A36F` | Category 4 |
| 4 | `#6B8C94` | Category 5 |
| 5 | `#9A8476` | Category 6 |
| 6 | `#7689A8` | Category 7 |
| 7 | `#A8856B` | Category 8 |
| 8 | `#748C84` | Category 9 |
| 9 | `#9A7A7A` | Category 10 |
| 10 | `#8C9474` | Category 11 |
| 11 | `#6B7A8C` | Category 12 |
| remainder | `#D8D4CF` | Donut “Diğer” slice |

The same palette is also exposed as `--cat-0` through `--cat-11` in `index.css`. Any future palette change must update both the component constants and the CSS aliases, or the chart/list relationship will drift.

### All selectable theme families

The runtime currently exposes nine theme families, not six. Each family has a light and dark face; `Contra` also has a true-black AMOLED face.

| ID | Label | Title / body / money fonts | Light canvas / surface / accent | Dark canvas / surface / accent |
|---|---|---|---|---|
| `kagit` | Kağıt | Geist / Geist / Geist Mono | `#F4F1EA` / `#FFFFFF` / `#176B5B` | `#0B0B0C` / `#151517` / `#3FA88E` |
| `murekkep` | Mürekkep | Newsreader / Albert Sans / IBM Plex Mono | `#F7F3E8` / `#FFFDF6` / `#8E2F22` | `#14100C` / `#1E1913` / `#D96C52` |
| `lacivert` | Lacivert | Space Grotesk / Space Grotesk / JetBrains Mono | `#F2F4F8` / `#FFFFFF` / `#3B66D4` | `#080B12` / `#11151F` / `#7FA4FF` |
| `bahce` | Bahçe | Bricolage Grotesque / Hanken Grotesk / Red Hat Mono | `#F1F6EF` / `#FFFFFF` / `#3E7C4F` | `#0A0F0A` / `#131A13` / `#6DBB7F` |
| `kehribar` | Kehribar | Sora / Sora / Spline Sans Mono | `#FAF5EC` / `#FFFDF8` / `#B87F1E` | `#100C05` / `#1A150B` / `#E8B45A` |
| `gul` | Gül | Gantari / Gantari / Space Mono | `#FAF2F4` / `#FFFDFD` / `#C25B7C` | `#120A0E` / `#1C1216` / `#E4849F` |
| `elektrik` | Elektrik | Archivo / Archivo / Fragment Mono | `#F3F4F1` / `#FFFFFF` / `#5F8F12` | `#0A0C08` / `#13160F` / `#9BE334` |
| `deniz` | Deniz | Hanken Grotesk / Hanken Grotesk / DM Mono | `#EFF6F6` / `#FFFFFF` / `#1E8E9E` | `#06100F` / `#0F1A19` / `#4FC6D4` |
| `contra` | Contra | Bricolage Grotesque / Albert Sans / IBM Plex Mono | `#F7F7F4` / `#FFFFFF` / `#267C70` | `#17181D` / `#23252C` / `#3FA88E` |

Contra AMOLED: canvas `#000000`, surface `#0D0E10`, sunken `#090A0C`, accent/bar/positive `#B8FF31`.

## 6. Typography

### Runtime font truth

The default runtime is:

```css
--font-title: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
--font-body: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
--font-financial: 'Geist Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace;
```

The project bundles the active font files in `public/fonts/`. Turkish extended glyphs are available for the theme alternatives. Older notes that name Plus Jakarta Sans and JetBrains Mono describe an earlier direction and are not the current Kağıt runtime.

### Mobile scale in use

| Role | Size / leading | Weight | Face | Use |
|---|---:|---:|---|---|
| Display XL | `34px / 1.05` | 800 | title | Month identity, e.g. “Nisan.” |
| Display L | `21px / 1.35` | 700 | title | Narrative lead and insight sentences |
| Screen title | `20px / 1.10` | 800 | title | Sticky header “Harcama” |
| Section title | `18px` | 800 | title | “Kategoriler” and comparable sections |
| Primary amount | `22–32px` | 700–800 | money | Totals, forecasts, upcoming payments |
| Category amount | `15px` | 700 | money | Right-aligned row total |
| Body/readable | `13–14px / 1.5–1.7` | 400–600 | body | Explanations, recaps, empty states |
| Control label | `12–13px` | 600–700 | body | Filters, buttons, tab labels |
| Meta | `9–12px` | 500–800 | body/money | Caps, counts, chart axes, badges |

Money values must use tabular and lining figures through `.font-ledger-mono` / `.font-financial`. Do not mix proportional body numerals into an aligned amount column.

### Proposed font decision

Keep Geist + Geist Mono as the mobile default; the approved alternatives remain available through the independent pairing selector. The fonts are bundled, support the current identity, and avoid making the product feel like an unbranded system utility. Apple’s typography guidance should influence hierarchy, scaling, and legibility—not force SF Pro into a web PWA.

## 7. Spacing and geometry tokens

The existing Ledger token family is a 4px base scale expressed in rem:

| Token | Value |
|---|---:|
| `--ledger-space-1` | 4px |
| `--ledger-space-2` | 8px |
| `--ledger-space-3` | 12px |
| `--ledger-space-4` | 16px |
| `--ledger-space-5` | 20px |
| `--ledger-space-6` | 24px |
| `--ledger-space-8` | 32px |
| `--ledger-space-10` | 40px |

| Token | Value |
|---|---:|
| `--ledger-radius-xs` | 8px |
| `--ledger-radius-sm` | 12px |
| `--ledger-radius-md` | 16px |
| `--ledger-radius-lg` | 20px |
| `--ledger-radius-pill` | 9999px |

Current mobile components also use explicit 18px, 22px, and 24px radii for intentional family differences. Future changes should promote repeated values to named tokens instead of adding another one-off radius.

### Touch targets

- Header back, refresh, and settings controls: 44 × 44px.
- Header search, alerts, and theme controls: 36 × 36px; proposed follow-up: verify whether the visual hit area can remain 44px while the painted icon button stays 36px.
- Date and search filters: 44px minimum height.
- Person filter chips: 38px minimum height inside a larger track.
- Bottom tab buttons: 52px minimum height.
- Sheet option rows: 56px minimum height.

Apple consulting rule: target size and painted shape are separate decisions. Preserve compact visual density only when the full hit area remains comfortable and discoverable.

## 8. Component contracts

### Header

Current contract: month eyebrow + “Harcama” title, back navigation, optional refresh/settings/search/alerts/theme actions. Header compacts after the page scrolls beyond 60px and expands again below 20px.

Rules:

- Keep icon-only actions labelled for assistive technology.
- Keep the back action first in the visual and accessibility order.
- Use the same 12px control radius and surface token for sibling actions.
- Do not turn the header into a custom app bar with a large gradient or floating shadow.

### Filters

Current contract: one horizontally scrollable person segment, date pill, and circular search action. The compact state replaces the row with a summary pill after scrolling.

Rules:

- The active person state uses primary ink and the canvas as foreground/background inversion.
- The date control opens a sheet, not an inline expanding toolbar.
- The search action scrolls to the transaction search panel.
- Keep the compact filter summary reachable while browsing the feed.

### Status and insight cards

Use `label → primary number or diagnosis → supporting context → optional status/delta`. Keep one primary conclusion per card. If a card has multiple metrics, group them in a sunken sub-region rather than creating competing borders.

### Category rows

Use `category icon → name → transaction count / progress → total → chevron`. Expansion reveals merchant roll-up and an optional detail CTA. Preserve the row as a real button with `aria-expanded`; do not create a clickable div.

### Charts

- Current series: theme accent or theme bar.
- Previous series: muted dashed line or sunken comparison bars.
- Grid: hairline only; no heavy chart frame.
- Interaction: pointer/touch selection may reveal an inline detail block; do not rely on hover.
- Every chart needs a text label/legend and an accessible description.
- The current “today”/period endpoint must be understandable without color alone.

### Bottom tabs

The active implementation is a full-width fixed nav with a sliding accent wash. It is not the older floating `.glass` nav. Keep the five labels, role semantics, `aria-selected`, and `aria-controls` until an information-architecture review says otherwise.

Proposed Apple touch: make the active state feel more like a system selection state through restrained tint and motion, not a larger raised button. Validate the current 11px labels at increased text sizes.

### Sheets and dialogs

Use bottom sheets for date range, theme, and category detail. Current sheet geometry: scrim, 36 × 4px grabber, 22px top corners, 16px side padding, 86dvh maximum height, safe-area bottom padding.

Rules:

- Sheet owns focus and Escape dismissal.
- Scrim closes only when the action is reversible and no unsaved input is at risk.
- Keep form fields and primary actions at comfortable target sizes.
- For reduced transparency, replace translucent scrims/surfaces with solid theme surfaces.

### Assistant composer

The composer is portalled above the tab bar and uses a gradient fade, suggestion chips, a pill input, and a circular send control. It should remain visually distinct from a system alert or snackbar. Keep the transcript inline and bounded; do not hide assistant answers behind a toast.

## 9. Apple-informed decisions: adopt, adapt, avoid

| Apple reference principle | Mobile decision |
|---|---|
| System-first controls | Adopt for buttons, inputs, focus, sheets, and accessibility behavior |
| HIG text hierarchy | Adopt hierarchy and scaling; keep the bundled theme fonts |
| Materials are contextual | Adapt: reserve translucency for navigation/sheets where background context matters |
| Grouped content | Adopt in `Rapor`, `Nabız`, and `Gelecek` cards; preserve the Ledger card identity |
| Custom navigation chrome is discouraged | Adapt: the five-tab report IA is product-specific; keep it only with clear labels and tab semantics |
| No decorative custom shapes | Adopt: use the existing radius families; do not add ornamental blobs or ornamental notches |
| No Material elevation language | Adopt: use borders, surfaces, and limited shadows rather than a shadow ladder |
| Inline feedback over toast/snackbar | Adopt for sync, validation, missing payees, and AI errors |
| VoiceOver / largest text / Reduce Motion / Reduce Transparency | Adopt as acceptance criteria for every mobile change |

The project should not become a literal native iOS clone. The desired result is a recognizable HarcamaTakip product with Apple-quality interaction discipline.

## 10. Known inconsistencies to resolve in a later implementation pass

These are documentation and system risks, not permission to change them in this audit:

1. Existing documents describe Plus Jakarta Sans, JetBrains Mono, and six themes; runtime uses Geist, Geist Mono, and nine theme families.
2. `index.css` contains multiple generations of Ledger aliases (`--ledger-ink-*` and `--ledger-ink*`) with different values. Runtime `applyTheme()` currently overwrites the active aliases; future work should consolidate only after a dependency map.
3. Generic glass classes and the active mobile Ledger surface language coexist. A component-level rule is needed before introducing more glass.
4. `MobileTabBar` and `LedgerMobileTabBar` are parallel implementations. The active layout imports `MobileTabBar`; the older file should remain clearly marked as legacy until removed or intentionally revived.
5. Category colors are duplicated in CSS and TypeScript. A single source should eventually generate both.
6. Some controls paint at 36px while Apple-style comfort guidance points to 44px hit areas. Verify actual hit area and behavior before changing geometry.
7. `MobileHeroCard` is a legacy-looking component and is not part of the current `ana` composition; do not document it as an active pattern.
8. The current runtime cannot be fully screenshot-validated locally without YNAB data. Use a safe fixture or representative read-only environment for the next visual QA pass.

## 11. Approved direction and controlled explorations

### Decision A — mobile foundation: approved

- **A — Ledger + Apple behaviors:** preserve warm surfaces, the editorial hierarchy, and restrained depth; improve behavior and accessibility. This is the approved mobile foundation.
- **B — Material-first glass:** explicitly excluded. Do not use this as a candidate direction or apply translucency as a default card/navigation treatment.
- **C — System-forward grouping:** a possible secondary exploration only after Option A is implemented and evaluated; it does not replace the Ledger foundation.

### Decision B — font policy

Baseline: keep `Geist + Geist Mono` for Kağıt. Future font-pairing explorations are welcome within the Option A contract: they may change tone, but not hierarchy, sizing, financial alignment, accessibility, or Turkish glyph support. Theme-specific pairings remain intentional theme identities, not accidental fallbacks. The expanded controlled comparison is [mobile-font-pairing-options-10.html](./mockups/mobile-font-pairing-options-10.html); it keeps Kağıt colors and geometry fixed while testing ten distinct voices.

The mobile theme sheet now exposes the selected approved set as independent font options: 1 (Geist Signal), 3 (Editorial Ledger), 7 (Confident Utility), 9 (Magazine + App), and 10 (Modern Balance). Option 1 is the default and is persisted separately from the color palette in `localStorage` under `fontPairing`.

The Step 3 color comparison is [mobile-color-theme-options.html](./mockups/mobile-color-theme-options.html). It holds the default font and Option A geometry constant while comparing all nine runtime palette families.

### Decision C — glass boundary

Recommended: cards remain opaque by default; translucency is allowed for sheets, transient navigation, and context-dependent overlays with solid fallbacks. Do not apply `.glass` to every report card.

### Decision D — color theme set: approved

Retain all nine runtime palette families as selectable options: Kağıt, Mürekkep, Lacivert, Bahçe, Kehribar, Gül, Elektrik, Deniz, and Contra. Kağıt remains the template theme and default starting point (`DEFAULT_THEME_ID = 'kagit'`), including its warm light face and restrained teal accent. Future palette refinements should update token values within these stable families rather than remove or silently rename options.

### Controlled variant policy

- **Font variants:** compare candidates with the same content, geometry, type scale, and money formatting. Review legibility, Turkish extended glyphs, Dynamic Type behavior, and tabular financial alignment before adoption.
- **Color variants:** change theme token sets, not component-specific hard-coded colors. Preserve semantic roles (`positive`, `negative`, `warning`, `accent`) and verify contrast in light/dark modes, increased contrast, and reduced-transparency modes.
- **Exploration order:** evaluate font pairings and color themes independently so a type decision is not confused with a palette decision. Each candidate should have a visual mockup before implementation.

Option A is approved as the mobile foundation. Runtime refactoring remains a separate implementation step guided by this specification; future visual decisions should be documented as variants inside this foundation.

### Decision E — Step 5 implementation: complete

The approved mobile contract is now expressed in shared runtime tokens and applied to the active Ledger surface:

- safe-area-aware mobile gutters and bottom clearance;
- 44px core interaction targets, with 36px retained as a documented compact painted-control size;
- shared card, row, sheet, sheet-row, tab, and stack-gap geometry;
- opaque mobile cards with the existing Contra radius/depth override preserved;
- tokenized header, filters, bottom tabs, sheets, category rows, and active report cards.

The visual implementation reference is [mobile-option-a-component-rules.html](./mockups/mobile-option-a-component-rules.html). This is a component contract mockup, not a replacement for live data validation.

### Decision F — Step 6 validation: source and controlled-visual pass complete

The mobile foundation was checked against the available evidence:

- the dedicated mobile bootstrap suite passed all 23 checks;
- changed mobile TSX files passed a syntax transpilation check;
- `git diff --check` passed;
- the 375px, 390px, and 430px responsive references retain the same hierarchy, gutter, card rhythm, and bottom-tab contract;
- Kağıt light/dark and Contra AMOLED semantic roles are represented in the validation matrix;
- reduced-motion, reduced-transparency, safe-area, focus, labelled-state, chart, and non-color trend requirements remain represented in the implementation contract.

The visual validation reference is [mobile-validation-matrix.html](./mockups/mobile-validation-matrix.html). One device-level item remains intentionally open: the compact header icon controls paint at 36px to preserve the dense action row, so their effective 44px comfort bounds, larger-text behavior, VoiceOver order, and simultaneous-action overflow need confirmation in a real browser/device session.

Environment limitation: a live Vite capture could not be completed because the execution sandbox blocked the local listener, and the report’s local data path still requires the unavailable `YNAB_ACCESS_TOKEN`. The validation matrix therefore distinguishes source/controlled-visual checks from live-data/device QA rather than treating them as equivalent.

### Mobile handoff — Step 7 complete

The mobile foundation is ready for future changes: Option A is approved, Kağıt is the default template, all nine color families remain selectable, and font pairings 1, 3, 7, 9, and 10 remain available with 1 as the default. The active implementation and validation boundary are recorded here; desktop companion rules and maintenance guidance live in [09-desktop-foundation.md](./09-desktop-foundation.md) and [10-handoff-checklist.md](./10-handoff-checklist.md).

## 12. Mobile acceptance checklist

Every future mobile visual change should be checked at minimum at 375px, 390px, and 430px CSS widths, in Kağıt light/dark, and with:

- keyboard/focus navigation;
- VoiceOver-visible labels and selected/expanded states;
- increased browser text size / Dynamic Type equivalent;
- `prefers-reduced-motion: reduce`;
- `prefers-reduced-transparency: reduce`;
- offline/loading/error/empty states;
- safe-area bottom padding in standalone PWA mode;
- no horizontal overflow and no obscured composer/tab-bar content;
- chart descriptions and non-color trend cues;
- contrast for primary, secondary, and actionable text on each selected theme face.
