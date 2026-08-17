/**
 * Standalone unit checks for the mobile bootstrap pure helpers (schema v3).
 * Run: node scripts/test-mobile-bootstrap.mjs
 * No network / no YNAB token needed — only the pure date/money logic.
 */
import assert from 'node:assert/strict';
import { computeEffectiveBudget, prorateMonthlyTarget } from '../server/budgets/effectiveBudget.js';
import { expandScheduledTransactions, buildUpcomingPayments } from '../server/reports/scheduledPayments.js';
import { FAMILY_FLAGS } from '../server/familyFlags.js';
import {
  MOBILE_SCHEMA_VERSION,
  areSharedBuildersAvailable,
  buildBudgetPace,
  buildHistoricalMonthlyAverage,
  buildYtdCumulativeComparison,
  buildYtdMonthlySeries,
} from '../server/mobileReportBootstrap.js';
import { getReportRangePlan } from '../server/reports/reportData.js';

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };

// Importing the orchestrator must not throw (catches import/syntax errors).
check('bootstrap module imports', () => {
  // dynamic import so a failure surfaces as a rejected promise below
});
await import('../server/mobileReportBootstrap.js');

check('flags are the 4 family entries', () => {
  assert.equal(FAMILY_FLAGS.length, 4);
  assert.deepEqual(FAMILY_FLAGS.map((f) => f.value), ['', 'orange', 'purple', 'fatih']);
});

check('prorate scales a monthly target to a 15-day span in a 30-day month', () => {
  const v = prorateMonthlyTarget(3000, '2026-04-01', '2026-04-15'); // 15 of 30 days
  assert.ok(Math.abs(v - 1500) < 0.001, `got ${v}`);
});

check('effective budget: Tümü aggregates all users', () => {
  const budgets = [
    { flagValue: 'orange', monthlyTotal: 100, categories: { a: 100 } },
    { flagValue: 'fatih', monthlyTotal: 200, categories: { a: 50, b: 200 } },
  ];
  const all = computeEffectiveBudget(budgets, '');
  assert.equal(all.hasData, true);
  assert.equal(all.categoryTargets.a, 150);
  assert.equal(all.categoryTargets.b, 200);
  const fatih = computeEffectiveBudget(budgets, 'fatih');
  assert.equal(fatih.categoryTargets.b, 200);
  assert.equal(fatih.categoryTargets.a, 50);
});

check('effective budget: empty when no data', () => {
  assert.equal(computeEffectiveBudget([], 'fatih').hasData, false);
});

const today = new Date('2026-07-11T12:00:00');

check('monthly recurring expands to 12 future occurrences', () => {
  const rows = expandScheduledTransactions(
    [{ id: 's1', date_next: '2026-07-15', frequency: 'monthly', amount: -50000, payee_name: 'Kira', category_name: 'Ev', category_id: 'ev' }],
    today,
    12,
  );
  // From 2026-07-15 monthly until end of (today.month + 12) = 2027-07-31
  assert.ok(rows.length >= 12 && rows.length <= 13, `got ${rows.length}`);
  assert.equal(rows[0].amountValue, 50); // 50000 milliunits -> 50
  assert.equal(rows[0].isRecurring, true);
});

check('one-time future payment produces a single occurrence', () => {
  const rows = expandScheduledTransactions(
    [{ id: 's2', date_next: '2026-08-01', frequency: 'never', amount: -12000, payee_name: 'Sigorta' }],
    today,
    12,
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].isRecurring, false);
});

check('past-dated never occurrence is excluded', () => {
  const rows = expandScheduledTransactions(
    [{ id: 's3', date_next: '2026-01-01', frequency: 'never', amount: -9000 }],
    today,
    12,
  );
  assert.equal(rows.length, 0);
});

check('income scheduled rows excluded from upcoming buckets', () => {
  const upcoming = buildUpcomingPayments(
    [
      { id: 'salary', date_next: '2026-07-20', frequency: 'monthly', amount: 500000, payee_name: 'Maaş' },
      { id: 'rent', date_next: '2026-07-20', frequency: 'monthly', amount: -30000, payee_name: 'Kira', category_name: 'Ev', category_id: 'ev' },
    ],
    today,
    3,
  );
  // Only rent (expense) counts
  const total = upcoming.months.reduce((s, m) => s + m.totalValue, 0);
  assert.ok(total > 0);
  for (const m of upcoming.months) {
    for (const it of m.items) assert.equal(it.payee, 'Kira');
  }
});

check('next-30-days rollup counts only near-term expenses', () => {
  const upcoming = buildUpcomingPayments(
    [
      { id: 'soon', date_next: '2026-07-20', frequency: 'never', amount: -10000, payee_name: 'Yakın', category_name: 'X', category_id: 'x' },
      { id: 'far', date_next: '2026-09-20', frequency: 'never', amount: -20000, payee_name: 'Uzak', category_name: 'X', category_id: 'x' },
    ],
    today,
    12,
  );
  assert.equal(upcoming.next30DaysCount, 1);
  assert.equal(upcoming.next30DaysTotalValue, 10);
});

// --- schema v3 ---------------------------------------------------------

check('schema version is 3', () => {
  assert.equal(MOBILE_SCHEMA_VERSION, 3);
});

const tx = (date, amount, extra = {}) => ({
  id: `${date}-${amount}`, date, amount, category_name: 'Market', ...extra,
});

check('ytd monthly series buckets by calendar month and year', () => {
  const ref = new Date(2026, 6, 15); // 15 Jul 2026
  const series = buildYtdMonthlySeries([
    tx('2026-01-10', -100_000),          // Oca 2026 -> 100
    tx('2026-07-02', -50_000),           // Tem 2026 -> 50
    tx('2025-01-10', -20_000),           // Oca 2025 -> 20
    tx('2025-12-31', -30_000),           // Ara 2025 -> 30
  ], ref);

  assert.equal(series.current.length, 12);
  assert.equal(series.previous.length, 12);
  assert.equal(series.current[0], 100);
  assert.equal(series.current[6], 50);
  assert.equal(series.previous[0], 20);
  assert.equal(series.previous[11], 30);
  assert.equal(series.currentYear, 2026);
  assert.equal(series.previousYear, 2025);
  assert.equal(series.elapsedMonths, 7); // Jan..Jul inclusive
});

check('ytd monthly series ignores income, splits and transfers', () => {
  const ref = new Date(2026, 6, 15);
  const series = buildYtdMonthlySeries([
    tx('2026-03-01', 90_000),                                   // income
    tx('2026-03-02', -40_000, { category_name: 'Split' }),      // split parent
    tx('2026-03-03', -40_000, { transfer_account_id: 'acc-1' }),// transfer
    tx('2026-03-04', -10_000),                                  // the only real spend
  ], ref);
  assert.equal(series.current[2], 10);
});

check('ytd comparison uses the same calendar span last year', () => {
  const ref = new Date(2026, 6, 15); // 15 Jul 2026
  const comparison = buildYtdCumulativeComparison([
    tx('2026-01-10', -100_000),
    tx('2026-07-02', -50_000),
    tx('2025-01-10', -20_000),
    tx('2025-07-02', -25_000),
    tx('2025-07-20', -900_000), // outside the same-day YTD window
  ], ref);

  assert.equal(comparison.currentTotalValue, 150);
  assert.equal(comparison.previousTotalValue, 45);
  assert.equal(comparison.deltaAmount, 105);
  assert.equal(comparison.currentLabel, 'Bu yıl');
  assert.equal(comparison.previousLabel, 'Geçen yıl');
  assert.equal(comparison.points[6].current, 150);
  assert.equal(comparison.points[6].previous, 45);
  assert.equal(comparison.points[7].current, null);
});

check('budget pace marks spending ahead of the elapsed period', () => {
  const budget = { hasData: true, categoryTargets: { market: 3000 } };
  // 30-day range, 15 days elapsed => pace 50%; spent 2250 of 3000 => used 75%.
  const pace = buildBudgetPace(2250, budget, '2026-06-01', '2026-06-30', new Date(2026, 5, 15));
  assert.equal(pace.budgetTotalValue, 3000);
  assert.equal(pace.usedPct, 75);
  assert.equal(pace.pacePct, 50);
  assert.equal(pace.isAhead, true);
  assert.equal(pace.daysLeft, 15);
  assert.equal(pace.remainingValue, 750);
  assert.equal(pace.dailyAllowanceValue, 50);
});

check('budget pace reports on-track when under the elapsed share', () => {
  const budget = { hasData: true, categoryTargets: { market: 3000 } };
  const pace = buildBudgetPace(600, budget, '2026-06-01', '2026-06-30', new Date(2026, 5, 15));
  assert.equal(pace.isAhead, false);
  assert.equal(pace.stateText, 'Bütçe temposunda');
});

check('budget pace is null without budget data', () => {
  assert.equal(buildBudgetPace(100, { hasData: false }, '2026-06-01', '2026-06-30', new Date()), null);
  assert.equal(buildBudgetPace(100, { hasData: true, categoryTargets: {} }, '2026-06-01', '2026-06-30', new Date()), null);
});

check('budget pace clamps today outside the selected range', () => {
  const budget = { hasData: true, categoryTargets: { market: 3000 } };
  // Range fully in the past: the period is 100% elapsed, nothing left.
  const past = buildBudgetPace(1000, budget, '2026-01-01', '2026-01-31', new Date(2026, 5, 15));
  assert.equal(past.pacePct, 100);
  assert.equal(past.daysLeft, 0);
  // Range fully in the future: nothing elapsed yet.
  const future = buildBudgetPace(0, budget, '2026-12-01', '2026-12-31', new Date(2026, 5, 15));
  assert.ok(future.pacePct <= 100 / 31 + 0.1);
});

check('historical monthly average excludes the running month', () => {
  const ref = new Date(2026, 6, 15); // July 2026 is partial
  const average = buildHistoricalMonthlyAverage([
    tx('2026-05-01', -100_000), // May -> 100
    tx('2026-06-01', -200_000), // Jun -> 200
    tx('2026-07-01', -900_000), // running month, must be ignored
  ], ref);
  assert.equal(average, 150);
});

check('historical monthly average is zero without history', () => {
  assert.equal(buildHistoricalMonthlyAverage([], new Date(2026, 6, 15)), 0);
});

// --- shared TypeScript builders ----------------------------------------
//
// monthlyIntelligence and reportBrief come from the web's TS modules, imported
// directly so there is one implementation rather than two that drift. Node
// strips the types natively. These checks fail loudly if that stops working —
// in production the same failure is caught and degrades to omitting the two
// optional fields, which would otherwise be invisible.

check('shared TS builders import from the JS server', async () => {
  assert.equal(await areSharedBuildersAvailable(), true);
});
await (async () => {})();

const { buildMonthlyIntelligence } = await import('../utils/monthlyIntelligence.ts');
const { buildReportBrief } = await import('../utils/reportBrief.ts');

const spend = (date, amount, payee, category = 'Market') => ({
  id: `${date}-${payee}-${amount}`,
  date,
  amount: -amount * 1000,
  payee_name: payee,
  category_name: category,
  category_id: category.toLowerCase(),
  memo: null,
  flag_color: null,
  flag_name: null,
  account_id: 'acc-1',
  account_name: 'Bonus',
});

const selected = [
  spend('2026-07-02', 400, 'Migros'),
  spend('2026-07-05', 250, 'Migros'),
  spend('2026-07-09', 900, 'Kira', 'Ev'),
  spend('2026-07-11', 120, 'Kahve'),
  spend('2026-07-12', 130, 'Kahve'),
  spend('2026-07-13', 140, 'Kahve'),
  spend('2026-07-14', 150, 'Kahve'),
];
const previous = [
  spend('2026-06-02', 200, 'Migros'),
  spend('2026-06-09', 900, 'Kira', 'Ev'),
];

const sharedReportData = {
  totalSpent: selected.reduce((sum, t) => sum + Math.abs(t.amount) / 1000, 0),
  startDate: '2026-07-01',
  endDate: '2026-07-15',
  categories: [
    { categoryId: 'market', categoryName: 'Market', totalAmount: 650, transactions: selected.filter((t) => t.category_name === 'Market') },
    { categoryId: 'ev', categoryName: 'Ev', totalAmount: 900, transactions: selected.filter((t) => t.category_name === 'Ev') },
  ],
  transactions: selected,
  currencySymbol: '₺',
  currencyCode: 'TRY',
  budgetOverview: null,
};

check('monthlyIntelligence builds from server-shaped inputs', () => {
  const intelligence = buildMonthlyIntelligence({
    reportData: sharedReportData,
    selectedTransactions: selected,
    previousTransactions: previous,
    historyTransactions: [...previous, ...selected],
    scheduledTransactions: [],
    futurePaymentsByMonth: [],
    accountSnapshots: [
      { id: 'acc-1', name: 'Bonus', type: 'checking', balance: 5000, clearedBalance: 5000, unclearedBalance: -120, onBudget: true },
    ],
    referenceDate: new Date(2026, 6, 15),
  });

  // The four Nabız pulse cards read exactly these collections.
  assert.ok(Array.isArray(intelligence.spendingDrivers));
  assert.ok(Array.isArray(intelligence.merchantBehavior));
  assert.ok(Array.isArray(intelligence.anomalyTimeline));
  assert.ok(intelligence.narrative.executiveSummary.length > 0);

  // Market rose 200 -> 650, so it must surface as a positive driver.
  const market = intelligence.spendingDrivers.find((d) => d.label === 'Market');
  assert.ok(market, 'Market should appear as a spending driver');
  assert.ok(market.deltaAmount > 0);
  assert.ok(market.explanation.length > 0);

  // Kahve appears 4 times: the "küçük kaçak" card needs count >= 4.
  const coffee = intelligence.merchantBehavior.find((m) => m.merchantName === 'Kahve');
  assert.ok(coffee, 'Kahve should appear in merchant behaviour');
  assert.equal(coffee.transactionCount, 4);

  assert.equal(intelligence.accountHealth.accountCount, 1);
  assert.equal(intelligence.accountHealth.totalBalance, 5000);
});

check('reportBrief builds from server-shaped inputs', () => {
  const rangePlan = getReportRangePlan('2026-07-01', '2026-07-15');
  const toRange = (r) => ({ startDate: r.start, endDate: r.end });
  const brief = buildReportBrief({
    reportData: sharedReportData,
    normalizedTransactions: [...previous, ...selected],
    fixedWeeklyRange: { current: toRange(rangePlan.fixedWeeklyCurrent), previous: toRange(rangePlan.fixedWeeklyPrevious) },
    fixedMonthlyRange: { current: toRange(rangePlan.fixedMonthlyCurrent), previous: toRange(rangePlan.fixedMonthlyPrevious) },
  });

  // The fields the mobile app renders must be populated.
  assert.ok(brief.selectedRangeSummary.periodLabel.length > 0);
  assert.equal(brief.selectedRangeSummary.totalSpent, sharedReportData.totalSpent);
  assert.ok(typeof brief.fixedWeeklyComparison.summaryText === 'string');
  assert.ok(Array.isArray(brief.growthDrivers));
});

console.log(`\n${passed} checks passed.`);
