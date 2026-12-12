import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import type { ExpandedScheduledTransaction } from '../types';
import { buildFuturePaymentMonths } from './futurePayments';
import { selectUpcomingPaymentPreview } from './upcomingPaymentsPreview';

const entry = (date: string, amount = -150000) => ({
  id: date, date, amount, payee_name: null, category_name: null,
  category_id: null, memo: null, flag_color: null, flag_name: null,
  frequency: 'never', isRecurring: false,
}) satisfies ExpandedScheduledTransaction;

describe('desktop payments preview', () => {
  const today = new Date(2026, 11, 24, 20, 0);
  it('distinguishes unavailable schedule from no upcoming expenses', () => {
    expect(selectUpcomingPaymentPreview(undefined, today)).toBe(undefined);
    expect(selectUpcomingPaymentPreview([], today)).toEqual([]);
  });
  it('starts today, stays within 14 local calendar dates and excludes income', () => {
    const data = buildFuturePaymentMonths([
      entry('2026-12-23'), entry('2026-12-24'), entry('2027-01-01', 5000),
      entry('2027-01-06'), entry('2027-01-07'),
    ]);
    expect(selectUpcomingPaymentPreview(data, today)?.map((r) => r.payment.date))
      .toEqual(['2026-12-24', '2027-01-06']);
  });
  it('sorts dates and limits the visible list to three items', () => {
    const data = buildFuturePaymentMonths([
      entry('2027-01-01'), entry('2026-12-28'), entry('2026-12-27'), entry('2026-12-25'),
    ]);
    expect(selectUpcomingPaymentPreview(data, today)?.map((r) => r.payment.date))
      .toEqual(['2026-12-25', '2026-12-27', '2026-12-28']);
  });
});
