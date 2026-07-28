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
  buildBudgetPace,
  buildHistoricalMonthlyAverage,
  buildYtdMonthlySeries,
} from '../server/mobileReportBootstrap.js';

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

console.log(`\n${passed} checks passed.`);
