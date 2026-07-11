import { describe, it, expect } from '../../scripts/vitest-lite.cjs';
import { parseLocalSnapshot, serializeLocalSnapshot } from '../../utils/localSnapshot';
import { compressData } from '../../utils';
import type { ReportData } from '../../types';

const sampleReport = {
  totalSpent: 4700,
  startDate: '2026-07-01',
  endDate: '2026-07-31',
  categories: [
    {
      categoryId: 'c-Market',
      categoryName: 'Market',
      totalAmount: 4700,
      color: '',
      transactions: [
        {
          id: 't1', date: '2026-07-02', amount: -1500000, memo: null, cleared: 'cleared',
          approved: true, flag_color: 'orange', account_id: 'a1', account_name: 'Bonus',
          payee_id: 'p1', payee_name: 'Migros', category_id: 'c-Market', category_name: 'Market',
          transfer_account_id: null, import_id: null, deleted: false,
        },
      ],
    },
  ],
  dayOfWeekStats: [0, 0, 0, 1500, 0, 0, 0],
  totalIncome: 50000,
  totalExpense: 4700,
  cashFlowStats: { income: 50000, expense: 4700, net: 45300, savingsRate: 90.6 },
  currencySymbol: '₺',
  currencyCode: 'TRY',
} as unknown as ReportData;

describe('local snapshot round-trip', () => {
  it('restores the full report data, not a lossy summary', () => {
    const restored = parseLocalSnapshot(serializeLocalSnapshot(sampleReport));
    expect(restored).toEqual(sampleReport);
  });

  it('rejects the legacy lossy share-format snapshot', () => {
    const legacy = compressData(sampleReport);
    expect(parseLocalSnapshot(legacy)).toBe(null);
  });

  it('rejects garbage input without throwing', () => {
    expect(parseLocalSnapshot('not-a-snapshot')).toBe(null);
    expect(parseLocalSnapshot('')).toBe(null);
  });
});
