import { ReportBrief } from '../types';

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatMoney = (value: number, symbol = '₺') => `${symbol}${moneyFormatter.format(Math.round(value))}`;

const maxBarWidth = 180;

const tonePalette = {
  previous: '#CBD5E1',
  current: '#2563EB',
  success: '#16A34A',
  warning: '#F59E0B',
  danger: '#DC2626',
  text: '#0F172A',
  muted: '#64748B',
  card: '#F8FAFC',
  border: '#E2E8F0',
};

const buildComparisonBar = (label: string, value: number, maxValue: number, color: string, symbol: string) => ({
  margin: [0, 0, 0, 8],
  stack: [
    {
      columns: [
        { text: label, style: 'metricLabel' },
        { text: formatMoney(value, symbol), style: 'metricValue', alignment: 'right' },
      ],
    },
    {
      margin: [0, 6, 0, 0],
      canvas: [
        { type: 'rect', x: 0, y: 0, w: maxBarWidth, h: 8, r: 4, color: '#E2E8F0' },
        { type: 'rect', x: 0, y: 0, w: Math.max(8, (value / Math.max(maxValue, 1)) * maxBarWidth), h: 8, r: 4, color },
      ],
    },
  ],
});

const buildSparkline = (values: number[]) => {
  if (!values.length) return [];
  const chartWidth = 260;
  const chartHeight = 52;
  const maxValue = Math.max(...values, 1);
  const step = values.length === 1 ? 0 : chartWidth / (values.length - 1);
  const points = values.map((value, index) => ({
    x: index * step,
    y: chartHeight - (value / maxValue) * chartHeight,
  }));

  return [
    {
      type: 'polyline',
      lineWidth: 2,
      lineColor: '#2563EB',
      points,
      closePath: false,
    },
  ];
};

const buildDocDefinition = (brief: ReportBrief) => {
  const currencySymbol = brief.currencySymbol || '₺';
  const weeklyMax = Math.max(
    brief.fixedWeeklyComparison.currentTotal,
    brief.fixedWeeklyComparison.previousTotal,
    1
  );
  const monthlyMax = Math.max(
    brief.fixedMonthlyComparison.currentTotal,
    brief.fixedMonthlyComparison.previousTotal,
    1
  );
  const trendValues = brief.selectedRangeSummary.dailyTrend.map((point) => point.value);

  return {
    pageSize: { width: 430, height: 820 },
    pageMargins: [24, 28, 24, 28],
    background: () => ({
      canvas: [{ type: 'rect', x: 0, y: 0, w: 430, h: 820, color: '#FFFFFF' }],
    }),
    content: [
      {
        text: 'Harcama Özeti',
        style: 'heroTitle',
      },
      {
        text: brief.selectedRangeSummary.periodLabel,
        style: 'eyebrow',
        margin: [0, 4, 0, 18],
      },
      {
        margin: [0, 0, 0, 18],
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: 'Yönetici Özeti', style: 'cardTitle' },
              { text: formatMoney(brief.selectedRangeSummary.totalSpent, currencySymbol), style: 'bigNumber' },
              { text: brief.selectedRangeSummary.summaryText, style: 'bodyText' },
              { text: brief.aiSummary.fallbackText, style: 'mutedText', margin: [0, 12, 0, 0] },
            ],
            fillColor: tonePalette.card,
            margin: [16, 16, 16, 16],
          }]],
        },
        layout: {
          hLineWidth: () => 0,
          vLineWidth: () => 0,
        },
      },
      {
        text: 'Dönem Eğilimi',
        style: 'sectionTitle',
      },
      {
        canvas: buildSparkline(trendValues),
        margin: [0, 4, 0, 18],
      },
      {
        text: 'Sabit Haftalık Karşılaştırma',
        style: 'sectionTitle',
      },
      {
        text: brief.fixedWeeklyComparison.comparisonLabel,
        style: 'mutedText',
        margin: [0, 0, 0, 10],
      },
      buildComparisonBar('Önceki 7 gün', brief.fixedWeeklyComparison.previousTotal, weeklyMax, tonePalette.previous, currencySymbol),
      buildComparisonBar('Son 7 gün', brief.fixedWeeklyComparison.currentTotal, weeklyMax, tonePalette.current, currencySymbol),
      { text: brief.fixedWeeklyComparison.driverSummary, style: 'bodyText', margin: [0, 6, 0, 14] },
      {
        text: 'Sabit Aylık Karşılaştırma',
        style: 'sectionTitle',
      },
      {
        text: brief.fixedMonthlyComparison.comparisonLabel,
        style: 'mutedText',
        margin: [0, 0, 0, 10],
      },
      buildComparisonBar('Geçen ay', brief.fixedMonthlyComparison.previousTotal, monthlyMax, tonePalette.previous, currencySymbol),
      buildComparisonBar('Bu ay', brief.fixedMonthlyComparison.currentTotal, monthlyMax, tonePalette.current, currencySymbol),
      { text: brief.fixedMonthlyComparison.driverSummary, style: 'bodyText', margin: [0, 6, 0, 16], pageBreak: 'after' },
      {
        text: 'En Büyük Artış Sürücüleri',
        style: 'sectionTitle',
      },
      ...(brief.growthDrivers.length
        ? brief.growthDrivers.slice(0, 5).map((driver) => ({
            columns: [
              {
                width: '*',
                stack: [
                  { text: driver.label, style: 'cardTitle' },
                  { text: driver.reason, style: 'mutedText' },
                ],
              },
              {
                width: 'auto',
                text: formatMoney(driver.amountDelta, currencySymbol),
                style: 'metricValue',
                color: tonePalette.danger,
              },
            ],
            margin: [0, 0, 0, 12],
          }))
        : [{ text: 'Belirgin artış sürücüsü görünmüyor.', style: 'bodyText', margin: [0, 0, 0, 12] }]),
      {
        text: 'Sık Küçük Tutarlı İşlemler',
        style: 'sectionTitle',
      },
      ...(brief.smallLeaks.length
        ? brief.smallLeaks.slice(0, 4).map((leak) => ({
            margin: [0, 0, 0, 12],
            stack: [
              { text: `${leak.merchantName} · ${leak.categoryName}`, style: 'cardTitle' },
              { text: `${leak.frequencyLabel} · aylık eşdeğer ${formatMoney(leak.monthlyImpact, currencySymbol)}`, style: 'mutedText' },
              { text: leak.actionText, style: 'bodyText' },
            ],
          }))
        : [{ text: 'Bu ölçüte uyan işlem grubu yok.', style: 'bodyText', margin: [0, 0, 0, 12] }]),
      {
        text: 'Bütçe Aşım Riski',
        style: 'sectionTitle',
      },
      ...(brief.budgetRiskCategories.length
        ? brief.budgetRiskCategories.slice(0, 4).map((risk) => ({
            columns: [
              {
                width: '*',
                stack: [
                  { text: risk.categoryName, style: 'cardTitle' },
                  { text: risk.actionText, style: 'mutedText' },
                ],
              },
              {
                width: 'auto',
                text: `%${Math.round(risk.projectedUsagePct)}`,
                style: 'metricValue',
                color: risk.riskLevel === 'high' ? tonePalette.danger : risk.riskLevel === 'watch' ? tonePalette.warning : tonePalette.success,
              },
            ],
            margin: [0, 0, 0, 12],
          }))
        : [{ text: 'Belirgin bir bütçe riski görünmüyor.', style: 'bodyText', margin: [0, 0, 0, 12] }]),
      {
        text: 'Dönem Sinyalleri',
        style: 'sectionTitle',
      },
      ...brief.positiveHighlights.map((highlight) => ({
        margin: [0, 0, 0, 12],
        stack: [
          { text: highlight.title, style: 'cardTitle', color: highlight.tone === 'success' ? tonePalette.success : tonePalette.text },
          { text: highlight.description, style: 'bodyText' },
        ],
      })),
      {
        text: 'Aylık Zeka Raporu',
        style: 'sectionTitle',
        pageBreak: 'before',
      },
      ...(brief.pdfSections || []).map((section) => ({
        margin: [0, 0, 0, 14],
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: section.eyebrow, style: 'eyebrow' },
              { text: section.title, style: 'cardTitle', margin: [0, 4, 0, 4] },
              { text: section.summary, style: 'bodyText', margin: [0, 0, 0, 8] },
              ...(section.bullets || []).slice(0, 6).map((bullet) => ({
                text: `• ${bullet}`,
                style: 'mutedText',
                margin: [0, 2, 0, 0],
              })),
            ],
            fillColor: tonePalette.card,
            margin: [12, 12, 12, 12],
          }]],
        },
        layout: {
          hLineWidth: () => 0,
          vLineWidth: () => 0,
        },
      })),
    ],
    styles: {
      heroTitle: {
        fontSize: 24,
        bold: true,
        color: tonePalette.text,
      },
      eyebrow: {
        fontSize: 11,
        color: tonePalette.muted,
      },
      cardTitle: {
        fontSize: 13,
        bold: true,
        color: tonePalette.text,
      },
      bigNumber: {
        fontSize: 28,
        bold: true,
        color: tonePalette.text,
        margin: [0, 6, 0, 8],
      },
      sectionTitle: {
        fontSize: 15,
        bold: true,
        color: tonePalette.text,
        margin: [0, 4, 0, 8],
      },
      metricLabel: {
        fontSize: 11,
        color: tonePalette.muted,
      },
      metricValue: {
        fontSize: 12,
        bold: true,
        color: tonePalette.text,
      },
      bodyText: {
        fontSize: 11,
        color: tonePalette.text,
        lineHeight: 1.4,
      },
      mutedText: {
        fontSize: 10,
        color: tonePalette.muted,
        lineHeight: 1.35,
      },
    },
    defaultStyle: {
      fontSize: 11,
      color: tonePalette.text,
    },
  };
};

const loadPdfMake = async () => {
  const [{ default: pdfMake }, vfsModule] = await Promise.all([
    import('pdfmake/build/pdfmake.js'),
    import('pdfmake/build/vfs_fonts.js'),
  ]);

  const legacyVfs =
    (vfsModule as { default?: { pdfMake?: { vfs?: Record<string, string> } }; pdfMake?: { vfs?: Record<string, string> } }).default?.pdfMake?.vfs
    || (vfsModule as { pdfMake?: { vfs?: Record<string, string> } }).pdfMake?.vfs;
  const modernVfs =
    (vfsModule as unknown as { default?: Record<string, string>; ['module.exports']?: Record<string, string> }).default
    || (vfsModule as unknown as { ['module.exports']?: Record<string, string> })['module.exports'];
  const vfs = legacyVfs || modernVfs;

  if (vfs) {
    if (typeof (pdfMake as { addVirtualFileSystem?: (files: Record<string, string>) => void }).addVirtualFileSystem === 'function') {
      (pdfMake as { addVirtualFileSystem: (files: Record<string, string>) => void }).addVirtualFileSystem(vfs);
    } else {
      (pdfMake as { vfs?: Record<string, string> }).vfs = vfs;
    }
  }

  if (typeof (pdfMake as { addFonts?: (fonts: Record<string, unknown>) => void }).addFonts === 'function') {
    (pdfMake as { addFonts: (fonts: Record<string, unknown>) => void }).addFonts({
      Roboto: {
        normal: 'Roboto-Regular.ttf',
        bold: 'Roboto-Medium.ttf',
        italics: 'Roboto-Italic.ttf',
        bolditalics: 'Roboto-MediumItalic.ttf',
      },
    });
  }

  return pdfMake;
};

export const createReportBriefPdfBlob = async (brief: ReportBrief): Promise<Blob> => {
  const pdfMake = await loadPdfMake();
  const docDefinition = buildDocDefinition(brief);

  const PDF_TIMEOUT_MS = 20_000;
  const timeoutPromise = new Promise<never>((_, reject) => {
    globalThis.setTimeout(() => reject(new Error('PDF oluşturma zaman aşımına uğradı (20s)')), PDF_TIMEOUT_MS);
  });

  return Promise.race([
    pdfMake.createPdf(docDefinition).getBlob(),
    timeoutPromise,
  ]);
};

type PdfOpenResult = 'downloaded' | 'opened';

const openPdfBlob = (blob: Blob, fileName: string, targetWindow?: Window | null): PdfOpenResult => {
  const url = URL.createObjectURL(blob);
  const isIOS = /iPad|iPhone|iPod/.test(window.navigator.userAgent);
  const supportsAnchorDownload = typeof HTMLAnchorElement !== 'undefined' && 'download' in HTMLAnchorElement.prototype;

  if (targetWindow && !targetWindow.closed) {
    targetWindow.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'opened';
  }

  if (isIOS || !supportsAnchorDownload) {
    const opened = window.open(url, '_blank');
    if (!opened) {
      window.location.assign(url);
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'opened';
  }

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
};

export const previewReportBriefPdf = async (brief: ReportBrief, targetWindow?: Window | null): Promise<'opened'> => {
  const blob = await createReportBriefPdfBlob(brief);
  const fileName = `harcama-ozeti-${brief.selectedRangeSummary.periodLabel.replace(/\s+/g, '-').toLowerCase()}.pdf`;
  openPdfBlob(blob, fileName, targetWindow);
  return 'opened';
};

export const shareReportBriefPdf = async (brief: ReportBrief, fallbackWindow?: Window | null): Promise<'shared' | 'downloaded' | 'opened'> => {
  const blob = await createReportBriefPdfBlob(brief);
  const fileName = `harcama-ozeti-${brief.selectedRangeSummary.periodLabel.replace(/\s+/g, '-').toLowerCase()}.pdf`;
  const file = new File([blob], fileName, { type: 'application/pdf' });

  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      if (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Harcama Özeti',
          text: brief.selectedRangeSummary.summaryText,
        });
        fallbackWindow?.close();
        return 'shared';
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
    }
  }

  return openPdfBlob(blob, fileName, fallbackWindow);
};
