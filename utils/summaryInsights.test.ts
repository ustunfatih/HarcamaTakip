import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { ReportData } from '../types';
import { buildOzetNarrative, selectBriefMovers, selectMovers } from './summaryInsights';

const makeCategory = (
  categoryId: string,
  categoryName: string,
  totalAmount: number,
  previousAmount?: number,
  trendPct?: number
): ReportData['categories'][number] => ({
  categoryId,
  categoryName,
  totalAmount,
  previousAmount,
  trendPct,
  transactions: [],
  color: '#000',
});

describe('selectMovers', () => {
  it('picks the largest absolute deltas in both directions', () => {
    const movers = selectMovers(
      [
        makeCategory('a', 'Market', 10000, 7000, 42),
        makeCategory('b', 'Akaryakıt', 4000, 5000, -20),
        makeCategory('c', 'Restoran', 3000, 2900, 3),
        makeCategory('d', 'Kira', 15000, 15000, 0),
        makeCategory('e', 'Yeni', 500),
      ],
      '₺'
    );
    expect(movers.length).toBe(2);
    expect(movers[0].label).toBe('Market');
    expect(movers[0].direction).toBe('up');
    expect(movers[1].label).toBe('Akaryakıt');
    expect(movers[1].direction).toBe('down');
  });

  it('filters noise below the amount floor', () => {
    const movers = selectMovers([makeCategory('a', 'Kahve', 300, 200, 50)], '₺');
    expect(movers.length).toBe(0);
  });
});

describe('selectBriefMovers', () => {
  it('maps same-day-window drivers in both directions with pct from previous amount', () => {
    const movers = selectBriefMovers(
      {
        topMovers: [
          { id: 'category-market', label: 'Market', scope: 'category', amountDelta: 3150, currentAmount: 10650, previousAmount: 7500, direction: 'up', reason: '' },
          { id: 'category-akaryakit', label: 'Akaryakıt', scope: 'category', amountDelta: -940, currentAmount: 4260, previousAmount: 5200, direction: 'down', reason: '' },
          { id: 'category-kahve', label: 'Kahve', scope: 'category', amountDelta: 120, currentAmount: 320, previousAmount: 200, direction: 'up', reason: '' },
        ],
      } as any,
      '₺'
    );
    expect(movers.length).toBe(2);
    expect(movers[0].direction).toBe('up');
    expect(movers[0].pctText).toBe('+%42');
    expect(movers[1].direction).toBe('down');
    expect(movers[1].amountText).toBe('₺940');
  });
});

describe('buildOzetNarrative', () => {
  const baseReport = {
    totalSpent: 48250,
    startDate: '2026-07-01',
    endDate: '2026-07-10',
    categories: [makeCategory('a', 'Market', 10000, 7000, 42)],
    currencySymbol: '₺',
  } as unknown as ReportData;

  it('builds a current-month narrative with projection and comparison', () => {
    const model = buildOzetNarrative({
      reportData: baseReport,
      reportBrief: {
        fixedMonthlyComparison: {
          deltaAmount: -6580,
          deltaPct: -12,
          previousTotal: 54830,
        },
        budgetRiskCategories: [],
      } as any,
      now: new Date(2026, 6, 10, 9, 0, 0),
    });
    const text = model.narrative.map((s) => s.text).join('');
    expect(text.includes('Günaydın')).toBe(true);
    expect(text.includes('₺48.250')).toBe(true);
    expect(text.includes('%12 daha az')).toBe(true);
    expect(text.includes('ay sonu')).toBe(true);
    expect(model.monthShort).toBe('Tem');
    expect(model.ytd.status).toBe('loading');
    expect(model.movers.length).toBe(1);
  });

  it('adds the rest of this month\'s scheduled installments to the month-end projection', () => {
    const tx = (date: string, amount: number) => ({ id: date, date, amount });
    const reportData = {
      ...baseReport,
      futurePaymentsByMonth: [
        {
          month: '2026-07',
          label: 'TEMMUZ 2026',
          total: 0,
          categories: [{
            categoryId: 'c', categoryName: 'Taksit', amount: 0, color: '#000',
            // 09 is before today (already posted), 10 is today (still due), 20 is future, income ignored
            transactions: [tx('2026-07-09', -999000), tx('2026-07-10', -1000000), tx('2026-07-20', -2500000), tx('2026-07-25', 500000)],
          }],
        },
        {
          month: '2026-08', label: 'AĞUSTOS 2026', total: 0,
          categories: [{ categoryId: 'c', categoryName: 'Taksit', amount: 0, color: '#000', transactions: [tx('2026-08-05', -7000000)] }],
        },
      ],
    } as unknown as ReportData;
    const now = new Date(2026, 6, 10, 9, 0, 0);
    const without = buildOzetNarrative({ reportData: baseReport, reportBrief: null, now });
    const withInstallments = buildOzetNarrative({ reportData, reportBrief: null, now });
    expect(without.scheduledRemaining).toBe(0);
    expect(withInstallments.scheduledRemaining).toBe(3500);
    expect(Math.round((withInstallments.projectedTotal as number) - (without.projectedTotal as number))).toBe(3500);
    expect(withInstallments.narrative.map((s) => s.text).join('').includes('kalan taksitlerle')).toBe(true);
  });

  it('omits comparison clause when previous month has no data', () => {
    const model = buildOzetNarrative({
      reportData: baseReport,
      reportBrief: null,
      now: new Date(2026, 6, 10, 20, 0, 0),
    });
    const text = model.narrative.map((s) => s.text).join('');
    expect(text.includes('geçen ay')).toBe(false);
    expect(text.includes('İyi akşamlar')).toBe(true);
  });
});
