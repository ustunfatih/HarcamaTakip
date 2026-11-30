import { describe, expect, it } from '../../scripts/vitest-lite.cjs';
import type { ExpandedScheduledTransaction, YNABTransaction } from '../../types';
import { buildLabSpendComparison, labRefundEvidence } from '../../utils/labReportData';
import { installmentFinishMap, recurringPriceSeries, spendBridge } from './approvedLabModel';

const transaction = (date: string, amount: number, category: string, extra: Partial<YNABTransaction> = {}) => ({
  date, amount, category_name: category, category_id: category, ...extra,
} as YNABTransaction);

describe('Lab spend-change bridge', () => {
  it('aligns both periods, keeps previous-only categories, and ignores transfers', () => {
    const comparison = buildLabSpendComparison(
      { start: '2026-03-01', transactions: [
        transaction('2026-03-27', -35000, 'Market'),
        transaction('2026-03-28', 2000, 'Market'),
        transaction('2026-03-29', -5000, 'Market'),
        transaction('2026-03-15', -40000, 'Transfer', { transfer_account_id: 'other' }),
      ] },
      { start: '2026-02-01', transactions: [
        transaction('2026-02-03', -21000, 'Market'),
        transaction('2026-02-10', -3000, 'Kitap'),
      ] },
      28,
    );
    expect(comparison?.current.end).toBe('2026-03-28');
    expect(comparison?.previous.end).toBe('2026-02-28');
    const bridge = spendBridge(comparison!);
    expect(bridge.current).toBe(35000);
    expect(bridge.previous).toBe(24000);
    expect(bridge.delta).toBe(11000);
    expect(bridge.movements.map((move) => move.delta)).toEqual([14000, -3000]);
    expect(bridge.movements[1].to).toBe(bridge.current);
  });

  it('reconciles omitted categories into the other step', () => {
    const period = { start: '2026-04-01', end: '2026-04-10' };
    const comparison = {
      current: period, previous: period,
      categories: [9, 8, -5, 3, -2].map((delta, index) => ({
        id: String(index), label: String(index), current: 1000 + delta, previous: 1000,
      })),
    };
    const bridge = spendBridge(comparison);
    expect(bridge.movements.map((step) => step.delta)).toEqual([9, 8, -5, 1]);
    expect(bridge.movements[3].to).toBe(bridge.current);
    expect(bridge.delta).toBe(13);
  });
});

const planned = (id: string, date: string, memo: string, extra: Partial<ExpandedScheduledTransaction> = {}): ExpandedScheduledTransaction => ({
  id: id + '-' + date, date, memo, amount: -125000, account_id: 'card', payee_name: 'Mağaza',
  category_id: 'shopping', category_name: 'Alışveriş', flag_color: null, flag_name: null,
  isRecurring: false, frequency: 'never', ...extra,
});

describe('Lab installment timelines', () => {
  it('joins marked installments and recognizes a dated final payment', () => {
    const schedule = installmentFinishMap([
      planned('one', '2026-12-12', 'Taksit 1/2 Kamera'),
      planned('two', '2027-01-12', '2/2. taksit Kamera'),
      planned('three', '2026-12-15', 'Son taksit Telefon'),
      planned('ordinary', '2026-12-15', 'Market'),
    ], '2026-12-01');
    expect(schedule.months).toEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05']);
    expect(schedule.plans.map((plan) => plan.endDate)).toEqual(['2026-12-15', '2027-01-12']);
    expect(schedule.totals['2026-12']).toBe(250000);
    expect(schedule.totals['2027-01']).toBe(125000);
  });

  it('keeps recurring templates open even when the same memo looks final', () => {
    const schedule = installmentFinishMap([
      planned('repeating', '2026-12-12', 'Taksit 3/3 Kamera', { isRecurring: true }),
      planned('repeating', '2027-01-12', 'Taksit 3/3 Kamera', { isRecurring: true }),
    ], '2026-12-01');
    expect(schedule.plans.length).toBe(1);
    expect(schedule.plans[0].endDate).toBeNull();
  });
});

describe('Lab recurring price watch', () => {
  it('keeps accounts distinct and skips a month with multiple charges', () => {
    const price = (date: string, amount: number, accountId: string) => ({
      date, amount, accountId, payee: 'Abonelik', payeeKey: 'id:abonelik', account: accountId, categoryId: 'subscriptions',
    });
    const sequence = recurringPriceSeries([
      price('2026-09-08', 90, 'card-a'), price('2026-10-11', 90, 'card-a'), price('2026-11-09', 119.9, 'card-a'),
      price('2026-09-08', 85, 'card-b'), price('2026-10-08', 85, 'card-b'),
      price('2026-11-08', 85, 'card-b'), price('2026-11-26', 80, 'card-b'),
    ], '2026-11-30');
    expect(sequence.length).toBe(1);
    expect(sequence[0].account).toBe('card-a');
    expect(sequence[0].delta).toBe(29.9);
  });
});

describe('Lab explicit refund evidence', () => {
  it('accepts an explicit category or tag and leaves ambiguous notes unclassified', () => {
    expect(labRefundEvidence({ memo: null, category_name: 'İadeler' })).toBe('category');
    expect(labRefundEvidence({ memo: 'Kart ödemesi #İADE', category_name: 'Market' })).toBe('memo');
    expect(labRefundEvidence({ memo: 'İade bekleniyor. #refund-request', category_name: 'Market' })).toBe(undefined);
  });
});
