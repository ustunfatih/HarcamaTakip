# Financial Insight Ideas

This brief summarizes visualization patterns from leading personal finance apps and suggests dashboards that can help users make faster, clearer decisions.

## At-a-glance overview
- **Net worth trajectory line chart** with monthly points and a 3–6 month trendline to show directionality and volatility.
- **Cash runway bar** showing how many months of expenses current liquid balances cover.
- **Income vs. spend stacked columns** per month with a savings-rate callout (savings ÷ income).
- **Alerts panel** highlighting anomalies (e.g., bills higher than usual, missed savings target) using concise, plain language.

## Budget health
- **Category burn-down bars** that project end-of-month spending versus budget using a dotted projection segment.
- **Envelope heat map** for all categories, coloring by burn rate (spend ÷ elapsed days) so overspending jumps out.
- **Recurring vs. discretionary split** pie/waffle chart to show fixed commitments versus flexible spending capacity.
- **Zero-based budget checklist** to ensure every dollar is allocated; show unassigned balance as a chip.

## Income and cash flow
- **Paycheck calendar** that pins expected deposits and bill due dates on a monthly grid; show cash balance before/after each event.
- **Inflow seasonality chart** (12-month sparkline) to visualize bonuses or irregular income.
- **Projected cash flow** area chart combining recurring inflows/outflows with sliders for one-off events.

## Saving and goals
- **Goal progress bars** with target date, remaining amount, and “on/off track” labels driven by recent pace.
- **Savings rate tracker** (rolling 3- or 6-month line) with percentile bands versus user’s historical median.
- **Time-to-goal estimator** that converts current contribution pace into an ETA badge.

## Debt and liabilities
- **Debt payoff waterfall** showing principal remaining, interest share, and estimated payoff date under snowball/avalanche strategies.
- **Interest cost over time** line chart comparing current payments versus accelerated scenarios.
- **Credit utilization gauge** segmented by <10%, 10–30%, and >30% thresholds, with monthly history dots.

## Investments
- **Asset allocation donut** grouped by asset class and region, with drift indicators from the target mix.
- **Performance vs. benchmark** line/area comparison with a shaded outperformance band.
- **Contribution vs. growth** stacked bars to distinguish deposits from market gains.

## Security and trust cues
- **Sync health status** (last refresh time, connected institutions) with clear error states and retry guidance.
- **Data privacy explainer**: brief text component reminding users where credentials are stored and how to revoke access.

## Interaction and UX notes (Laws of UX + iOS design)
- **Hick’s Law:** keep primary actions to one per card (e.g., “Adjust budget” or “View details”) to reduce choice overload.
- **Fitts’s Law:** place key actions (add transaction, add goal) in reachable areas on mobile; use large touch targets.
- **Progressive disclosure:** start with summary cards; tap reveals richer charts to avoid overwhelming first-time users.
- **Feedback and status:** use subtle haptics and loading skeletons; avoid blocking spinners. Provide inline validation for token/auth steps.
- **Motion and hierarchy:** prefer simple fades and slides aligned with iOS Human Interface Guidelines; avoid parallax unless meaningful.

## Table ideas for power users
- **Transaction outliers table** flagging unusually large or new-merchant charges.
- **Subscription tracker** with next billing date, expected amount, and churn/save buttons.
- **Category variance table** comparing current month vs. 3-month average with absolute and percentage deltas.
- **Reconciliation queue** listing uncategorized or duplicate-suspect transactions with quick actions.

## Personalization
- **Smart suggestions** (e.g., “Increase grocery budget by 10% to stay on track”) based on recent trends.
- **Custom goal templates** for emergency funds, debt payoff, or trips with prefilled targets and timelines.
- **Notification tuning** that lets users choose alerts by channel and sensitivity (e.g., only high-variance alerts).

These patterns aim to surface momentum, risk, and opportunity at a glance while keeping interactions simple and mobile-friendly.
