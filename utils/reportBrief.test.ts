import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { BudgetOverview, ReportData, YNABTransaction } from '../types';
import {
  buildReportBrief,
  getFixedMonthlyComparisonRange,
  getFixedWeeklyComparisonRange,
  normalizeTransactionsForReport,
} from './reportBrief';

const makeTransaction = ({
  id,
  date,
  amount,
  payee_name,
  category_name,
}: {
  id: string;
  date: string;
  amount: number;
  payee_name: string;
  category_name: string;
}): YNABTransaction => ({
  id,
  date,
  amount,
  memo: null,
  cleared: 'cleared',
  approved: true,
  flag_color: null,
  flag_name: null,
  account_id: 'acc',
  payee_id: null,
  category_id: category_name.toLowerCase(),
  transfer_account_id: null,
  import_id: null,
  deleted: false,
  account_name: 'Kart',
  payee_name,
  category_name,
});

describe('reportBrief helpers', () => {
  it('builds fixed weekly and monthly ranges from a reference date', () => {
    const referenceDate = new Date('2026-04-09T12:00:00');
    const weekly = getFixedWeeklyComparisonRange(referenceDate);
    const monthly = getFixedMonthlyComparisonRange(referenceDate);

    expect(weekly.current.startDate).toBe('2026-04-03');
    expect(weekly.current.endDate).toBe('2026-04-09');
    expect(weekly.previous.startDate).toBe('2026-03-27');
    expect(monthly.current.startDate).toBe('2026-04-01');
    expect(monthly.previous.endDate).toBe('2026-03-09');
  });

  it('expands split transactions during normalization', () => {
    const normalized = normalizeTransactionsForReport([
      {
        ...makeTransaction({
          id: 'split-parent',
          date: '2026-04-05',
          amount: -400000,
          payee_name: 'Market',
          category_name: 'Split',
        }),
        subtransactions: [
          {
            id: 'sub-1',
            transaction_id: 'split-parent',
            amount: -150000,
            memo: null,
            payee_id: null,
            payee_name: 'Sebze',
            category_id: 'market',
            category_name: 'Market',
            transfer_account_id: null,
            deleted: false,
          },
          {
            id: 'sub-2',
            transaction_id: 'split-parent',
            amount: -250000,
            memo: null,
            payee_id: null,
            payee_name: 'Kasap',
            category_id: 'market',
            category_name: 'Market',
            transfer_account_id: null,
            deleted: false,
          },
        ],
      },
    ]);

    expect(normalized.length).toBe(2);
    expect(normalized[0].payee_name).toBe('Sebze');
    expect(normalized[1].payee_name).toBe('Kasap');
  });

  it('builds a report brief with growth drivers, small leaks, and budget risk categories', () => {
    const selectedTransactions = [
      makeTransaction({ id: 't1', date: '2026-04-01', amount: -900000, payee_name: 'Restoran', category_name: 'Yemek' }),
      makeTransaction({ id: 't2', date: '2026-04-02', amount: -250000, payee_name: 'Kahveci', category_name: 'Yemek' }),
      makeTransaction({ id: 't3', date: '2026-04-03', amount: -220000, payee_name: 'Kahveci', category_name: 'Yemek' }),
      makeTransaction({ id: 't4', date: '2026-04-04', amount: -210000, payee_name: 'Kahveci', category_name: 'Yemek' }),
      makeTransaction({ id: 't5', date: '2026-04-05', amount: -700000, payee_name: 'Migros', category_name: 'Market' }),
    ];
    const previousSelectedTransactions = [
      makeTransaction({ id: 'p1', date: '2026-03-27', amount: -350000, payee_name: 'Restoran', category_name: 'Yemek' }),
      makeTransaction({ id: 'p2', date: '2026-03-28', amount: -180000, payee_name: 'Kahveci', category_name: 'Yemek' }),
      makeTransaction({ id: 'p3', date: '2026-03-29', amount: -500000, payee_name: 'Migros', category_name: 'Market' }),
    ];
    const weeklySupportTransactions = [
      makeTransaction({ id: 'w1', date: '2026-04-07', amount: -420000, payee_name: 'Taksi', category_name: 'Ulaşım' }),
      makeTransaction({ id: 'w2', date: '2026-04-08', amount: -210000, payee_name: 'Kahveci', category_name: 'Yemek' }),
      makeTransaction({ id: 'w3', date: '2026-03-31', amount: -160000, payee_name: 'Kahveci', category_name: 'Yemek' }),
    ];

    const allTransactions = normalizeTransactionsForReport([
      ...selectedTransactions,
      ...previousSelectedTransactions,
      ...weeklySupportTransactions,
    ]);

    const budgetOverview: BudgetOverview = {
      month: '2026-04-01',
      totalBudgeted: 3000,
      totalActivity: -2200,
      totalBalance: 800,
      categories: [
        { id: 'yemek', name: 'Yemek', groupName: 'Yaşam', budgeted: 1200, activity: -1580, balance: -380 },
        { id: 'market', name: 'Market', groupName: 'Yaşam', budgeted: 1000, activity: -700, balance: 300 },
      ],
    };

    const reportData: ReportData = {
      totalSpent: 2280,
      startDate: '2026-04-01',
      endDate: '2026-04-05',
      categories: [
        {
          categoryId: 'yemek',
          categoryName: 'Yemek',
          totalAmount: 1580,
          transactions: selectedTransactions.filter((transaction) => transaction.category_name === 'Yemek'),
          color: '#2563EB',
        },
        {
          categoryId: 'market',
          categoryName: 'Market',
          totalAmount: 700,
          transactions: selectedTransactions.filter((transaction) => transaction.category_name === 'Market'),
          color: '#16A34A',
        },
      ],
      budgetOverview,
      currencySymbol: '₺',
      currencyCode: 'TRY',
    };

    const brief = buildReportBrief({
      reportData,
      normalizedTransactions: allTransactions,
      fixedWeeklyRange: {
        current: { startDate: '2026-04-03', endDate: '2026-04-09' },
        previous: { startDate: '2026-03-27', endDate: '2026-04-02' },
      },
      fixedMonthlyRange: {
        current: { startDate: '2026-04-01', endDate: '2026-04-09' },
        previous: { startDate: '2026-03-01', endDate: '2026-03-09' },
      },
    });

    expect(brief.fixedWeeklyComparison.currentRange.startDate).toBe('2026-04-03');
    expect(brief.fixedMonthlyComparison.previousRange.endDate).toBe('2026-03-09');
    expect(brief.growthDrivers.some((driver) => driver.label === 'Yemek')).toBeTruthy();
    expect(brief.smallLeaks.some((leak) => leak.merchantName === 'Kahveci')).toBeTruthy();
    expect(brief.budgetRiskCategories.some((risk) => risk.categoryName === 'Yemek' && risk.riskLevel !== 'safe')).toBeTruthy();
    expect(brief.pdfSections[0].title).toBe('Yönetici Özeti');
  });
});
