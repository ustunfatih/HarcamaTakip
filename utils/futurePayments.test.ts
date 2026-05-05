import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { buildFuturePaymentMonths } from './futurePayments';
import { ExpandedScheduledTransaction } from '../types';

declare const require: any;

const tx = (over: Partial<ExpandedScheduledTransaction>): ExpandedScheduledTransaction => ({
  id: 'tx',
  date: '2026-06-01',
  amount: -10000,
  payee_name: 'Payee',
  category_name: 'Cat',
  category_id: 'cat-1',
  memo: null,
  flag_color: null,
  flag_name: null,
  frequency: 'monthly',
  isRecurring: true,
  ...over,
});

describe('buildFuturePaymentMonths', () => {
  it('returns an empty array when there are no transactions', () => {
    expect(buildFuturePaymentMonths([])).toEqual([]);
  });

  it('skips income (positive amounts) and aggregates only expenses', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'a', date: '2026-06-10', amount: -50000 }),
      tx({ id: 'b', date: '2026-06-15', amount: 100000 }), // income — skipped
    ]);
    expect(result.length).toBe(1);
    expect(result[0].total).toBe(50);
  });

  it('groups by YYYY-MM and converts milliunits to currency (÷1000)', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'a', date: '2026-06-01', amount: -25000, category_id: 'rent', category_name: 'Kira' }),
      tx({ id: 'b', date: '2026-06-20', amount: -15000, category_id: 'food', category_name: 'Yemek' }),
      tx({ id: 'c', date: '2026-07-05', amount: -30000, category_id: 'rent', category_name: 'Kira' }),
    ]);
    expect(result.length).toBe(2);
    expect(result[0].month).toBe('2026-06');
    expect(result[0].total).toBe(40);
    expect(result[1].month).toBe('2026-07');
    expect(result[1].total).toBe(30);
  });

  it('sorts months chronologically even when input is unordered', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'late', date: '2026-12-01', amount: -10000 }),
      tx({ id: 'early', date: '2026-06-01', amount: -10000 }),
      tx({ id: 'mid', date: '2026-09-01', amount: -10000 }),
    ]);
    expect(result.map((m) => m.month)).toEqual(['2026-06', '2026-09', '2026-12']);
  });

  it('produces a Turkish display label like "HAZİRAN 2026"', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'a', date: '2026-06-15', amount: -10000 }),
    ]);
    expect(result[0].label).toBe('HAZİRAN 2026');
  });

  it('breaks down categories per month, sorted by amount descending', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'a', date: '2026-06-01', amount: -10000, category_id: 'food', category_name: 'Yemek' }),
      tx({ id: 'b', date: '2026-06-10', amount: -50000, category_id: 'rent', category_name: 'Kira' }),
      tx({ id: 'c', date: '2026-06-20', amount: -20000, category_id: 'rent', category_name: 'Kira' }),
    ]);
    const cats = result[0].categories;
    expect(cats.length).toBe(2);
    expect(cats[0].categoryName).toBe('Kira');
    expect(cats[0].amount).toBe(70);
    expect(cats[0].transactions.length).toBe(2);
    expect(cats[1].categoryName).toBe('Yemek');
    expect(cats[1].amount).toBe(10);
  });

  it('falls back to "uncategorized" / "Kategorisiz" for missing category info', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'a', date: '2026-06-01', amount: -10000, category_id: null, category_name: null }),
    ]);
    expect(result[0].categories[0].categoryId).toBe('uncategorized');
    expect(result[0].categories[0].categoryName).toBe('Kategorisiz');
  });

  it('ignores transactions with invalid dates', () => {
    const result = buildFuturePaymentMonths([
      tx({ id: 'bad', date: 'not-a-date', amount: -50000 }),
      tx({ id: 'good', date: '2026-06-01', amount: -10000 }),
    ]);
    expect(result.length).toBe(1);
    expect(result[0].total).toBe(10);
  });

  it('uses provided color palette cyclically', () => {
    const result = buildFuturePaymentMonths(
      [
        tx({ id: 'a', date: '2026-06-01', amount: -10000, category_id: 'c1', category_name: 'C1' }),
        tx({ id: 'b', date: '2026-06-02', amount: -20000, category_id: 'c2', category_name: 'C2' }),
        tx({ id: 'c', date: '2026-06-03', amount: -30000, category_id: 'c3', category_name: 'C3' }),
      ],
      { colors: ['#111', '#222'] },
    );
    const colors = result[0].categories.map((c) => c.color).sort();
    // Three categories assigned cyclically across two colors
    expect(colors.filter((c) => c === '#111').length + colors.filter((c) => c === '#222').length).toBe(3);
  });
});
