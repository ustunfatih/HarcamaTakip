import { describe, expect, it } from '../scripts/vitest-lite.cjs';
import { createReportBriefPdfBlob } from './reportBriefPdf';
import { ReportBrief } from '../types';

const makeBriefFixture = (): ReportBrief => ({
  selectedRangeSummary: {
    periodLabel: '1-10 Nisan 2026',
    totalSpent: 5820,
    summaryText: 'Toplam harcama geçen döneme göre artış gösterdi.',
    dailyAverage: 582,
    transactionCount: 42,
    dailyTrend: [
      { date: '2026-04-01', value: 420 },
      { date: '2026-04-02', value: 510 },
      { date: '2026-04-03', value: 680 },
      { date: '2026-04-04', value: 620 },
      { date: '2026-04-05', value: 730 },
      { date: '2026-04-06', value: 540 },
      { date: '2026-04-07', value: 610 },
      { date: '2026-04-08', value: 590 },
      { date: '2026-04-09', value: 640 },
      { date: '2026-04-10', value: 480 },
    ],
  },
  aiSummary: {
    cacheKey: 'integration-test',
    fallbackText: 'Yemek ve market kategorileri artışın ana kaynağı.',
  },
  fixedWeeklyComparison: {
    id: 'weekly',
    currentRange: { startDate: '2026-04-04', endDate: '2026-04-10' },
    previousRange: { startDate: '2026-03-28', endDate: '2026-04-03' },
    currentTotal: 2870,
    previousTotal: 2190,
    delta: 680,
    deltaPct: 31,
    direction: 'up',
    comparisonLabel: 'Son 7 gün vs önceki 7 gün',
    driverSummary: 'Yemek harcamaları ve ulaşım maliyetleri yükseldi.',
    actionText: 'Haftalık yemek bütçesine limit koymayı deneyin.',
  },
  fixedMonthlyComparison: {
    id: 'monthly',
    currentRange: { startDate: '2026-04-01', endDate: '2026-04-10' },
    previousRange: { startDate: '2026-03-01', endDate: '2026-03-10' },
    currentTotal: 5820,
    previousTotal: 5030,
    delta: 790,
    deltaPct: 16,
    direction: 'up',
    comparisonLabel: 'Bu ayın ilk 10 günü vs geçen ayın ilk 10 günü',
    driverSummary: 'Özellikle dışarıda yemek kalemi artış gösterdi.',
    actionText: 'Market/ev yemek dengesini artırarak farkı azaltabilirsiniz.',
  },
  growthDrivers: [
    { id: 'g1', label: 'Yemek', amountDelta: 540, reason: 'Dışarıda yemek frekansı arttı.' },
    { id: 'g2', label: 'Ulaşım', amountDelta: 190, reason: 'Taksi kullanımı yükseldi.' },
  ],
  smallLeaks: [
    {
      id: 's1',
      merchantName: 'Kahveci',
      categoryName: 'Yemek',
      frequencyLabel: 'Haftada 4 işlem',
      monthlyImpact: 760,
      actionText: 'Haftalık kahve bütçesi belirleyip otomatik takip edin.',
    },
  ],
  budgetRiskCategories: [
    {
      id: 'b1',
      categoryName: 'Yemek',
      projectedUsagePct: 118,
      riskLevel: 'high',
      actionText: 'Kategori limiti aşılma riski yüksek, harcamayı yavaşlatın.',
    },
  ],
  positiveHighlights: [
    {
      id: 'p1',
      title: 'Market kontrol altında',
      description: 'Market harcaması geçen döneme göre daha dengeli.',
      tone: 'success',
    },
  ],
  pdfSections: [
    {
      id: 'section-1',
      title: 'Yönetici Özeti',
      summary: 'Kısa özet',
      bullets: ['Yemek harcamaları arttı', 'Market dengede'],
    },
  ],
} as unknown as ReportBrief);

describe('reportBriefPdf integration', () => {
  it('creates a non-empty PDF blob from a real report brief payload', async () => {
    const blob = await createReportBriefPdfBlob(makeBriefFixture());
    expect(blob instanceof Blob).toBeTruthy();
    expect(blob.type).toBe('application/pdf');
    expect(blob.size > 1024).toBeTruthy();
  });
});
