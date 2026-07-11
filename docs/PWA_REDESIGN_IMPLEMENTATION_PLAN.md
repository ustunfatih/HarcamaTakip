# PWA redesign implementation plan

Last updated: 2026-07-11

## Product direction

The PWA is the source of truth for a later iOS parity pass. The visual direction is a friendly household ledger: warm paper surfaces, a deep-teal default accent, stable financial-state colors, readable Geist typography, and plain-language conclusions before charts or tables. Existing tab names and IDs remain stable: Özet (`ana`), Rapor (`rapor`), Analiz (`analiz`), Plan (`plan`), and Zeka (`zeka`).

## Continuation protocol

Update this file before and after each phase. Record the status, material decisions, verification, blockers, and exact next task. Preserve unrelated worktree changes. Do not edit `apps/ios` or `apps/ios-native` during the PWA pass.

## Progress ledger

| Phase | Status | Deliverable | Verification / next action |
| --- | --- | --- | --- |
| 1. Design foundation | Complete | Deep-teal paper theme, semantic CSS, larger support type, consistent focus/press behavior | Build, contrast, and bundle checks pass |
| 2. Navigation and filters | Complete | Shared tab metadata, icon-led active mobile nav, normalized desktop “Tümü,” 44px mobile filters | Browser keyboard/touch QA remains in phase 9 |
| 3. Özet | Complete (existing model retained) | Plain-language narrative and paper-sheet hierarchy now inherit the readable shared system | Visual QA budget/no-budget and long values |
| 4. Rapor | Complete | Spending interpretation, top-eight category preview, one-step reveal-all | Visual QA empty categories, search, shared view, expansion |
| 5. Analiz | Complete | Period comparison, percentage change, top category drivers; duplicate donut removed | Visual QA missing comparison and attribution data |
| 6. Plan | Complete | 14-day headline, grouped calendar, readiness language and explanatory empty state | Visual QA recurring and incomplete items |
| 7. Zeka | Complete | Calm assistant surface, four guided questions, deterministic insights remain visible | Visual QA AI success/failure and long answers |
| 8. Desktop parity | Complete (structural) | Shared semantic palette/tab metadata, accent picker removed, Özet/Rapor ownership aligned | Visual QA at 1280/1440/large desktop widths |
| 9. Accessibility/resilience | In progress | Shared focus/press states, larger targets, accessible navigation/filter labels; automated checks pass | Run authenticated browser QA and add screenshot baselines |

## Detailed implementation specification

### 1. Design foundation

- Keep one semantic ledger token set for background, surfaces, text levels, borders, radii, spacing, shadows, focus, category colors, and positive/warning/negative states.
- Use deep teal (`#176B5B`) as the paper theme default. User accents affect selection and actions only; financial state colors stay stable.
- Use bundled Geist and Geist Mono throughout the report UI. Minimum supporting text is 12px, standard body/row text is 14–16px, and touch targets are at least 44px.
- Use sentence case for headings and labels. Reserve uppercase for compact status markers only.
- Shared interactive classes must cover hover, press, focus-visible, disabled, and reduced-motion behavior.

### 2. Navigation and filtering

- `REPORT_TABS` is the sole source for stable ID, label, description, and icon. Both layouts consume it.
- Mobile bottom navigation shows icons and labels with a tinted active surface and non-color active cue. Swipe remains optional.
- Person/date controls state the current viewing context; search stays separately discoverable.
- Normalize “Tümü” to the existing empty-string value. Move decorative accent controls to settings and disable unavailable controls.

### 3. Özet

- The opening statement answers whether this month is on track.
- Show spent, budget remaining/used, and next payment as the primary summaries, followed by no more than three prioritized highlights.
- Each insight states outcome, reason, and action when available. Missing budget becomes “Aylık bütçe belirle”; comparison and upcoming-payment absences get composed empty states.

### 4. Rapor

- Own search, category ranking, merchant/transaction exploration, and spending composition.
- Lead with a sentence naming the largest categories. Keep the donut secondary.
- Initially show 8 categories, then reveal all with one “Tüm kategorileri gör” action. Rows show amount, share, and plain-language budget condition.
- Preserve missing-payee resolution and shared-report privacy behavior with visible success/error feedback.

### 5. Analiz

- Own period-over-period change. Lead with absolute/percentage change and the categories driving it.
- Keep weekday rhythm and household distribution only with textual interpretations.
- Do not duplicate Rapor’s category donut. Provide states for missing comparison history, no meaningful change, and incomplete attribution.

### 6. Plan

- Lead with the amount due in 14 days and group items into “Bu hafta,” “Bu ayın devamı,” and “Daha sonra.”
- Rows show full localized amount, date/day distance, merchant, recurrence, and readiness: “Hazır,” “Bakiyeyi kontrol et,” or “Planlanmadı.”
- Provide composed loading, empty, overdue, and incomplete-data states.

### 7. Zeka

- Present Zeka as a calm guided assistant, without a separate gradient-heavy AI identity.
- Suggested questions cover increased spending, savings opportunities, staying within budget, and upcoming payments.
- Answers use conclusion, evidence, and action. AI failure leaves deterministic insights visible and offers retry.

### 8. Desktop parity

- Replace the desktop-only palette and tab metadata with shared tokens and constants.
- Keep persistent navigation and useful tables, but increase typography, simplify toolbars, and put the plain-language conclusion first.
- Match the purpose, terminology, semantic colors, and states of each mobile tab. Use progressive disclosure for dense transaction detail.

### 9. Accessibility and verification

- Add chart text summaries, accessible names for icon actions, keyboard tab behavior, visible focus, 44px touch targets, reduced motion, and color-independent status language.
- Test light/dark themes, alternate accents, shared summary mode, offline/background refresh, absent budgets/comparison data, empty transactions, large values, and long Turkish labels.
- Run `npm test`, `npm run a11y:contrast-audit`, `npm run build`, and bundle-budget verification. Capture mobile and desktop visuals for every tab before completion.

## Interfaces and compatibility

- Keep `ReportTabId`, report/API contracts, lazy chunk behavior, and persistence unchanged.
- Presentation models may introduce `FinancialStatus = 'positive' | 'neutral' | 'warning' | 'negative'` and `PaymentReadiness = 'ready' | 'check' | 'unplanned'`; derive them from existing `ReportData`.
- No backend, authentication, transaction-write, or financial-calculation behavior changes are part of this redesign.

## iOS handoff notes

- Map semantic tokens to SwiftUI colors rather than copying raw component colors.
- Preserve the PWA information order, tab meanings, empty states, and status wording.
- Use native Dynamic Type, tab bars, sheets, haptics, and accessibility APIs while matching the PWA hierarchy rather than pixel dimensions.

## 2026-07-11 implementation log

- Added the continuation plan and kept all native iOS sources untouched.
- Changed the default Kağıt accent from cobalt to deep teal and updated its hero/chart palette.
- Centralized mobile/desktop tab presentation in `REPORT_TABS`; preserved every existing `ReportTabId`.
- Reworked mobile navigation with icons, larger selected surfaces, and non-color selection cues.
- Enlarged mobile header/filter targets and added accessible pressed/selection context.
- Rapor now explains the largest categories and reveals the full category list from an eight-item preview.
- Analiz now leads with period delta and category drivers and no longer repeats Rapor’s donut chart.
- Plan now leads with the next 14 days, groups the calendar, and uses readiness words instead of confidence percentages.
- Zeka now uses a calm ledger surface, guided household-finance questions, and less repetitive AI decoration.
- Desktop now uses shared ledger colors, the selected theme accent, shared tab metadata, normalized person values, and corrected Özet/Rapor content ownership.
- Verification: `npm test` passed 138 tests; `npm run build`, `npm run a11y:contrast-audit`, and `npm run perf:budget` passed. Build retains the pre-existing large PDF chunk warning but stays within configured budgets.
- Exact next action: run the authenticated PWA in a browser with representative report data, capture all five tabs at 390px, 768px, 1280px, and 1440px, correct visual regressions, then mark phase 9 complete.
