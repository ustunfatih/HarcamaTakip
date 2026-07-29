import { describe, it, expect } from '../../../scripts/vitest-lite.cjs';
import { computeUpcomingPayments } from './useUpcomingPayments';
import { ExpandedScheduledTransaction } from '../../../types';

declare const require: any;

const NOW = Date.UTC(2026, 6, 29, 12, 0, 0);
const DAY = 86_400_000;

/** A scheduled payment `daysUntil` days from `NOW`, in YNAB milliunits. */
const payment = (
  id: string,
  daysUntil: number,
  wholeAmount: number,
  isRecurring: boolean
): ExpandedScheduledTransaction => ({
  id,
  date: new Date(NOW + daysUntil * DAY).toISOString(),
  amount: -wholeAmount * 1000,
  payee_name: id,
  category_name: null,
  category_id: null,
  memo: null,
  flag_color: null,
  flag_name: null,
  frequency: isRecurring ? 'monthly' : 'never',
  isRecurring,
});

describe('computeUpcomingPayments windows', () => {
  it('keeps the narrative fixed figure inside the 14-day total it describes', () => {
    // One small recurring payment lands in the fortnight; the big recurring
    // ones land in days 15–30. The 30-day `fixed` therefore dwarfs `total14`.
    const model = computeUpcomingPayments(
      [
        payment('kira-yakin', 3, 500, true),
        payment('market', 10, 200, false),
        payment('kira-uzak', 20, 9000, true),
        payment('kredi', 28, 4000, true),
      ],
      undefined,
      NOW
    );

    expect(model.total14).toBe(700);
    expect(model.fixed14).toBe(500);
    expect(model.fixed).toBe(13500);

    // The bug: quoting the 30-day `fixed` in a sentence about the 14-day total
    // claimed a fixed portion larger than the total it is a portion of.
    expect(model.fixed > model.total14).toBe(true);
    expect(model.fixed14 <= model.total14).toBe(true);
  });

  it('counts only recurring items within the fortnight as fixed14', () => {
    const model = computeUpcomingPayments(
      [
        payment('abonelik', 2, 300, true),
        payment('degisken', 5, 450, false),
        payment('tam-sinirda', 14, 100, true),
        payment('sinir-disi', 15, 700, true),
      ],
      undefined,
      NOW
    );

    expect(model.count14).toBe(3);
    expect(model.total14).toBe(850);
    expect(model.fixed14).toBe(400);
    expect(model.fixed).toBe(1100);
  });

  it('reports no fixed part when nothing in the fortnight recurs', () => {
    const model = computeUpcomingPayments(
      [payment('tek-seferlik', 4, 250, false), payment('sonraki-ay', 22, 3000, true)],
      undefined,
      NOW
    );

    expect(model.fixed14).toBe(0);
    expect(model.total14).toBe(250);
  });

  it('leaves the 30-day tiles on the 30-day window', () => {
    const model = computeUpcomingPayments(
      [payment('sabit', 20, 1000, true), payment('degisken', 25, 400, false)],
      undefined,
      NOW
    );

    expect(model.total30).toBe(1400);
    expect(model.fixed).toBe(1000);
    expect(model.variable).toBe(400);
    // Nothing in the fortnight at all, so the hero and its narrative are empty.
    expect(model.total14).toBe(0);
    expect(model.fixed14).toBe(0);
  });
});
