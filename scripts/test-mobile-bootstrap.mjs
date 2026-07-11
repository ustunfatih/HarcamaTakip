/**
 * Standalone unit checks for the mobile bootstrap pure helpers (schema v2).
 * Run: node scripts/test-mobile-bootstrap.mjs
 * No network / no YNAB token needed — only the pure date/money logic.
 */
import assert from 'node:assert/strict';
import { computeEffectiveBudget, prorateMonthlyTarget } from '../server/budgets/effectiveBudget.js';
import { expandScheduledTransactions, buildUpcomingPayments } from '../server/reports/scheduledPayments.js';
import { FAMILY_FLAGS } from '../server/familyFlags.js';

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

console.log(`\n${passed} checks passed.`);
