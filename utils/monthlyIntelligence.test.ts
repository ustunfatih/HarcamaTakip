import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { ReportData, YNABTransaction } from '../types';
import { buildMonthlyIntelligence } from './monthlyIntelligence';

const tx = (overrides: Partial<YNABTransaction>): YNABTransaction => ({
  id: overrides.id || `tx-${Math.random()}`,
  date: overrides.date || '2026-06-10',
  amount: overrides.amount ?? -100000,
  memo: null,
  cleared: 'cleared',
  approved: true,
  flag_color: overrides.flag_color ?? null,
  flag_name: overrides.flag_name ?? null,
  account_id: 'account-1',
  payee_id: overrides.payee_id ?? null,
  category_id: overrides.category_id ?? 'cat-food',
  transfer_account_id: null,
  import_id: null,
  deleted: false,
  account_name: 'Kart',
  payee_name: overrides.payee_name || 'Market',
  category_name: overrides.category_name || 'Market',
  subtransactions: [],
});

describe('buildMonthlyIntelligence', () => {
  it('builds Turkish monthly narrative, drivers, merchant behavior, household comparison, and category explanations', () => {
    const selectedTransactions = [
      tx({ id: '1', amount: -1200000, payee_name: 'Restoran A', category_name: 'Yemek', category_id: 'cat-food', flag_color: 'orange' }),
      tx({ id: '2', amount: -900000, payee_name: 'Restoran A', category_name: 'Yemek', category_id: 'cat-food', flag_color: 'orange' }),
      tx({ id: '3', amount: -500000, payee_name: 'Market B', category_name: 'Market', category_id: 'cat-market', flag_color: 'purple' }),
      tx({ id: '4', amount: -450000, payee_name: 'Market B', category_name: 'Market', category_id: 'cat-market', flag_color: 'purple' }),
    ];
    const previousTransactions = [
      tx({ id: 'p1', date: '2026-05-10', amount: -600000, payee_name: 'Restoran A', category_name: 'Yemek', category_id: 'cat-food', flag_color: 'orange' }),
      tx({ id: 'p2', date: '2026-05-11', amount: -400000, payee_name: 'Market B', category_name: 'Market', category_id: 'cat-market', flag_color: 'purple' }),
    ];
    const reportData: ReportData = {
      totalSpent: 3050,
      startDate: '2026-06-01',
      endDate: '2026-06-30',
      categories: [
        {
          categoryId: 'cat-food',
          categoryName: 'Yemek',
          totalAmount: 2100,
          transactions: selectedTransactions.slice(0, 2),
          color: '#000',
        },
        {
          categoryId: 'cat-market',
          categoryName: 'Market',
          totalAmount: 950,
          transactions: selectedTransactions.slice(2),
          color: '#111',
        },
      ],
      currencySymbol: '₺',
      currencyCode: 'TRY',
    };

    const intelligence = buildMonthlyIntelligence({
      referenceDate: new Date(2026, 5, 15),
      reportData,
      selectedTransactions,
      previousTransactions,
      historyTransactions: previousTransactions,
      scheduledTransactions: [
        {
          id: 'sched-1',
          date: '2026-07-10',
          amount: -750000,
          payee_name: 'Netflix',
          category_name: 'Abonelik',
          category_id: 'cat-sub',
          memo: null,
          flag_color: null,
          flag_name: null,
          frequency: 'monthly',
          isRecurring: true,
        },
      ],
      futurePaymentsByMonth: [
        {
          month: '2026-06',
          label: 'HAZİRAN 2026',
          total: 750,
          categories: [],
        },
      ],
      accountSnapshots: [
        {
          id: 'account-1',
          name: 'Kart',
          type: 'creditCard',
          balance: -2000,
          clearedBalance: -1800,
          unclearedBalance: -200,
          onBudget: true,
        },
      ],
    });

    expect(intelligence.narrative.title).toBe('Aylık Anlatı Raporu');
    expect(intelligence.spendingDrivers.length > 0).toBeTruthy();
    expect(intelligence.merchantBehavior[0].merchantName).toBe('Restoran A');
    expect(intelligence.fixedCostDrift.length > 0).toBeTruthy();
    expect(intelligence.scheduledCommand.next30DaysTotal).toBe(750);
    expect(intelligence.accountHealth.debtBalance).toBe(2000);
    expect(intelligence.householdComparison.length).toBe(2);
    expect(intelligence.categoryExplanations[0].categoryName).toBe('Yemek');
  });
});
