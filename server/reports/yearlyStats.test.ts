import { describe, it, expect } from '../../scripts/vitest-lite.cjs';

const loadModule = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/reports/yearlyStats.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

const tx = (date: string, payee_name: string, amountTRY: number, category_name: string) => ({
  date,
  payee_name,
  amount: -amountTRY * 1000,
  category_name,
});

const users = [
  { flag: 'orange', name: 'Barış' },
  { flag: 'purple', name: 'Şengül' },
];

const transactionsByFlag = {
  orange: [
    tx('2026-01-05', 'Migros', 200, 'Market'),
    tx('2026-01-06', 'Migros', 100, 'Market'),
    tx('2026-03-10', 'Kırtasiye', 50, 'Eğitim'),
    tx('2026-03-10', 'Kırtasiye', 50, 'Eğitim'),
  ],
  purple: [
    tx('2026-01-10', 'Migros', 50, 'Market'),
    tx('2026-02-01', 'Eczane', 30, 'Sağlık'),
    tx('2026-02-02', 'Eczane', 30, 'Sağlık'),
  ],
};

describe('buildYearlyStats', () => {
  it('computes per-person totals', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.perPerson.orange.totalSpent).toBe(400);
    expect(stats.perPerson.purple.totalSpent).toBe(110);
  });

  it('finds the top payee by total amount, with visit count', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.perPerson.orange.topPayees[0]).toEqual({ name: 'Migros', totalAmount: 300, visits: 2 });
    expect(stats.perPerson.purple.topPayees[0]).toEqual({ name: 'Eczane', totalAmount: 60, visits: 2 });
  });

  it('finds the most expensive month per person', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.perPerson.orange.mostExpensiveMonth).toEqual({ month: '2026-01', amount: 300 });
    expect(stats.perPerson.purple.mostExpensiveMonth).toEqual({ month: '2026-02', amount: 60 });
  });

  it('finds the largest single transaction and distinct payee count', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.perPerson.orange.largestTransaction).toEqual({ date: '2026-01-05', payeeName: 'Migros', amount: 200 });
    expect(stats.perPerson.orange.distinctPayeeCount).toBe(2);
  });

  it('finds the busiest day (most transactions in one day)', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.perPerson.orange.busiestDay).toEqual({ date: '2026-03-10', count: 2 });
  });

  it('computes the longest consecutive no-spend streak', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    // orange: gap between 2026-01-06 and 2026-03-10 is 62 full no-spend days.
    expect(stats.perPerson.orange.longestNoSpendStreak).toBe(62);
    // purple: gap between 2026-01-10 and 2026-02-01 is 21 full no-spend days.
    expect(stats.perPerson.purple.longestNoSpendStreak).toBe(21);
  });

  it('picks the signature category that most exceeds the family-average share', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.perPerson.orange.signatureCategory.category).toBe('Market');
    expect(stats.perPerson.purple.signatureCategory.category).toBe('Sağlık');
  });

  it('computes family-wide totals, peak month, and per-person share', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.family.totalSpent).toBe(510);
    expect(stats.family.peakMonth).toEqual({ month: '2026-01', amount: 350 });
    expect(stats.perPerson.orange.shareOfFamily).toBe(400 / 510);
  });

  it('finds the common favorite payee shared by everyone', async () => {
    const { buildYearlyStats } = await loadModule();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });
    expect(stats.family.commonFavorite).toEqual({ name: 'Migros', totalAmount: 350 });
  });
});
