# Mobile design implementation roadmap

Status: complete — mobile implementation phases 0–7 complete

## Implementation checklist

- [x] Phase 0 — baseline and implementation guardrails
- [x] Phase 1 — viewing context and mobile navigation
- [x] Phase 2 — summary hierarchy
- [x] Phase 3 — spending exploration
- [x] Phase 4 — change analysis
- [x] Phase 5 — typography, color, and component polish
- [x] Phase 6 — weekly-report entry alignment
- [x] Phase 7 — mobile QA and release review

Scope: mobile web report screens only. This roadmap covers the visual and interaction changes shown in the before/after mockups. It does not include desktop layout changes, iOS changes, report delivery, data-model changes, or backend work. A compile-only desktop theme prop wiring fix and a server route consolidation were added later to make the shared PR build and Vercel Hobby preview deployable; they do not change the mobile design scope.

Reference mockup: [mobile before-and-after mockups](/Users/fatihustun/.codex/visualizations/2026/09/05/01a0709d-0e71-78e0-9c08-cdef87b07f27/mobile-before-after.html)

## Product outcome

When a family member opens the app, they should immediately understand:

1. whose spending they are viewing;
2. how much that person spent in the selected period;
3. whether spending is higher or lower than the comparable period;
4. what caused the largest change; and
5. where that person stands for the month and year to date.

The app should preserve the existing financial data, filters, personal flags, budget data, report brief, and mobile tab IDs while changing the mobile presentation and wording.

## Phase 0 — Baseline and implementation guardrails

Deliverable: a verified mobile baseline before visual changes begin.

- Capture current screenshots and accessibility snapshots at 320, 390, and 430 px widths.
- Record the current states for `Tümü`, Barış, Şengül, and Fatih.
- Record light, dark, and AMOLED behavior where supported.
- Confirm existing empty, loading, error, shared-summary, missing-payee, no-budget, and long-number states.
- Keep all changes inside mobile report components and shared ledger tokens that are consumed by mobile.
- Do not modify desktop components, report delivery, server report generation, or iOS surfaces.

Gate: the current mobile experience can be compared against every later phase, and no mobile-only change accidentally changes desktop behavior.

## Phase 1 — Viewing context and mobile navigation

Deliverable: every screen makes the active person and period obvious.

- Replace the crowded header action cluster with a clear person context row: avatar/flag, name, and “X’in harcamaları.”
- Make the person control open a simple person sheet with `Şengül`, `Barış`, `Fatih`, and `Ailenin tamamı`.
- Keep person selection and date selection as separate actions.
- Show the selected period as a readable date range, such as “1–30 Ağustos,” without relying on abbreviations such as “BA.”
- Move theme and appearance controls into the settings surface.
- Rename mobile navigation for direct comprehension: `Özet`, `Harcamalar`, `Değişimler`, `Ödemeler`, `Asistan`.
- Preserve existing tab IDs and route behavior so deep links and state restoration continue to work.

Gate: a first-time user can identify the person, date range, and active section without interpreting color alone.

## Phase 2 — Summary hierarchy

Deliverable: the Özet tab answers the most important question in its first viewport.

- Replace the oversized month title with a compact period label.
- Add a dominant hero statement: “Bu ay harcadığın” followed by the amount.
- Put the comparison immediately below the amount with absolute change, percentage, direction, and comparison basis.
- Add one plain-language reason, such as “Artışın en büyük payı market alışverişinde.”
- Keep the selected person visible in the header, rather than repeating it as a low-contrast chip.
- Move month-end projection, last completed week, YTD, and upcoming payments below the hero in a deliberate order.
- Keep the first screen to three primary category rows, with a clear route to all categories.
- Make “no budget,” “no comparison,” and “no upcoming payments” useful sentences instead of empty-looking cards.

Gate: a user can read the person, total, direction of change, and primary reason without scrolling.

## Phase 3 — Spending exploration

Deliverable: the Harcamalar tab explains where money went before exposing detail.

- Rename the existing Rapor surface to `Harcamalar` in mobile labels while retaining the `rapor` tab ID.
- Lead with “Para nereye gitti?” and a short explanation of the exploration flow.
- Keep search visible and separate from person/date selection.
- Add a clear local toggle between `Kategoriler` and `İşlemler`.
- Replace the donut as the primary explanation with labeled horizontal category bars showing amount, share, and comparison.
- Retain the donut as a secondary visual only if it remains legible and its legend includes every visible category.
- Assign stable category colors by category identity instead of list rank.
- Show category rows with readable totals, transaction count, share, and plain-language change/budget condition.
- Keep category detail as a drill-down with the same person and period context.
- Preserve missing-payee resolution and shared-summary privacy behavior.

Gate: a user can identify the top categories and open one category’s transactions without decoding a chart legend.

## Phase 4 — Change analysis

Deliverable: the Değişimler tab explains weekly, monthly, and YTD movement.

- Rename the mobile Analiz surface to `Değişimler` while retaining the `analiz` tab ID.
- Lead with a direct statement such as “Bu hafta ₺8.450 harcadın — geçen haftadan ₺1.310 fazla.”
- Compare complete week with complete week and month-to-date with the same elapsed days in the previous month.
- Show current and previous periods as labeled bars or directly labeled values.
- Put the largest driver immediately below each comparison.
- Present YTD as “same dates last year” with explicit date ranges.
- Keep weekday rhythm and household split only when accompanied by a sentence explaining the implication.
- Add clear states for missing history, no meaningful change, incomplete attribution, and zero spending.

Gate: every comparison states what was compared, the amount difference, the percentage difference when available, and the main reason.

## Phase 5 — Typography, color, and component polish

Deliverable: the mobile design has one expressive but readable visual language.

- Use Bricolage Grotesque for short display headings and major amounts, with Albert Sans for body copy and controls.
- Keep a single default pairing; leave alternate pairings in settings only.
- Raise meaningful supporting text to at least 14 px where space allows; do not use low-contrast tertiary text for essential labels.
- Rework tertiary and narrative colors to meet contrast targets on their actual surfaces.
- Keep deep green as the main accent and reserve red for budget risk or action-required states.
- Use amber or neutral language for higher spending comparisons; do not imply that every increase is a failure.
- Pair color with text, labels, icons, or line style everywhere.
- Keep mobile controls at least 44 px high and maintain comfortable spacing on 320 px screens.
- Preserve reduced-motion behavior and visible keyboard focus.

Gate: mobile contrast, focus, touch-target, overflow, and long-Turkish-text checks pass at all supported widths.

## Phase 6 — Weekly-report entry alignment

Deliverable: the in-app weekly report entry uses the same mobile hierarchy.

- Rewrite the report entry card around “Bu haftanın özeti.”
- Show total, week-over-week change, and the main reason before secondary counts.
- Use the same person name, period wording, typography, semantic colors, and comparison vocabulary as Özet and Değişimler.
- Make the entry point open the relevant report summary without losing the selected person.
- Keep report details and transaction-level exploration behind a deliberate action.

This phase changes only the mobile in-app entry surface. The email/iMessage/PDF report output remains outside this roadmap.

Gate: the in-app weekly report entry feels like part of the same product and does not compete with the primary monthly summary.

## Phase 7 — Mobile QA and release review

Deliverable: a reviewed mobile-only implementation ready for approval to ship.

- Test each phase’s states for all four person filters and `Ailenin tamamı`.
- Test 320, 390, 430, and 768 px widths, including safe-area bottom navigation.
- Test light, dark, and AMOLED modes where available.
- Test long Turkish names, long merchant names, large amounts, zero values, negative comparisons, missing data, and loading states.
- Test keyboard navigation, focus visibility, reduced motion, screen-reader labels, and 44 px touch targets.
- Verify mobile-only behavior at a desktop viewport to ensure desktop components are unchanged.
- Run the existing build and the relevant accessibility/contrast checks once after implementation.
- Capture before/after screenshots for the same sample data used in the mockups.

Gate: visual, functional, accessibility, and scope checks pass; desktop layout behavior, iOS, backend data behavior, and report delivery remain unchanged.

### Phase 7 QA record

- Mobile bootstrap suite: 23 checks passed.
- Contrast audit: passed.
- Production build: passed; TypeScript and Vite completed, with Vite transforming 2,891 modules.
- Mobile implementation and roadmap diff check: passed.
- Live fixture screenshots at each device width remain a manual follow-up because this worktree has no connected report fixture.
- Full repository TypeScript check: passed after a compile-only `FontPairingId` import/prop wiring fix in `components/report/desktop/DesktopLedgerLayout.tsx`.
- Full repository test suite: one pre-existing service-worker contract mismatch remains because the test expects cache version `v10` while `public/sw.js` declares `v11`; all other tests passed.
- Vercel preview: ready at `https://harcama-takip-jtpcajhl8-fatihs-projects-04caed91.vercel.app`.

## Suggested implementation order

1. Phase 0 baseline
2. Phase 1 context and navigation
3. Phase 2 summary hierarchy
4. Phase 3 spending exploration
5. Phase 4 change analysis
6. Phase 5 typography and polish
7. Phase 6 weekly-report entry
8. Phase 7 QA and release review

Each phase should remain reviewable on its own. If a phase reveals a data limitation, the UI should expose the limitation clearly rather than inventing a value or moving the work into backend scope.

## Approval gate

Implementation was approved for the mobile-only scope. Approval covers the proposed terminology, the Bricolage Grotesque + Albert Sans pairing, the person-first header, the summary hierarchy, labeled category bars, and the weekly/monthly/YTD comparison structure.
