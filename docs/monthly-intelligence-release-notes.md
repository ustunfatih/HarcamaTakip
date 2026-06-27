# Monthly Intelligence Release Notes

## Summary

This release turns HarcamaTakip into a stronger monthly analytics layer on top of YNAB. It keeps the product focused on reporting, diagnosis, and explanation rather than editing the budget itself.

## Included Capabilities

- Incremental YNAB sync cache using `last_knowledge_of_server` for supported read collections.
- Monthly Intelligence Dashboard in desktop and mobile summary views.
- Turkish Monthly Narrative Report for plain-language month summaries.
- Spending Drivers Analysis for category and merchant changes.
- Merchant Behavior Intelligence for new, frequent, recurring, increased, and decreased merchants.
- Subscription and Fixed-Cost Drift analysis from scheduled and recurring-looking expenses.
- Anomaly Timeline for large transactions, category spikes, tempo events, and scheduled pressure.
- Spending Tempo projection with daily average, month-end pace, highest day, and weekend share.
- Scheduled Transaction Command Center metrics for upcoming fixed-cost pressure.
- Account Health summary for total balance, cash, debt, uncleared activity, and warning count.
- Household Comparison using YNAB flag metadata.
- Explain This Category drilldowns with top merchants and concise category narratives.
- Monthly PDF / Shareable Brief upgrade with the new Turkish intelligence sections.

## User Impact

Users can now open the monthly report and quickly understand what happened, why spending changed, which merchants drove the month, what fixed costs are coming, whether account balances look healthy, and which categories deserve attention.

## Validation

- `npm test` passed with 84 tests.
- `npm run build` passed.
- Local Vite server returned HTTP 200 at `http://127.0.0.1:5173/`.

## Notes

The app remains read-focused. Budget edits, category target writes, money movement writes, and transaction mutation workflows were intentionally left out because the primary use case is monthly reporting and analytics.
