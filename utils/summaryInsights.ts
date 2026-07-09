import { ReportBrief, ReportData, YtdComparisonContext } from '../types';

export type SummaryInsightTone = 'good' | 'watch' | 'bad' | 'neutral' | 'accent';

export interface SummaryInsight {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  value?: string;
  detail?: string;
  tone: SummaryInsightTone;
}

export interface SummaryInsightsModel {
  greeting: string;
  headline: string;
  subline: string;
  heroTone: SummaryInsightTone;
  insights: SummaryInsight[];
  action: SummaryInsight;
}

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('tr-TR', {
  month: 'long',
  day: 'numeric',
});

const formatMoney = (value: number, symbol = '₺') =>
  `${symbol}${moneyFormatter.format(Math.round(value))}`;

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

const inclusiveDays = (startDate: string, endDate: string) => {
  const diff = parseDate(endDate).getTime() - parseDate(startDate).getTime();
  return Math.max(1, Math.round(diff / 86_400_000) + 1);
};

const getElapsedDays = (startDate: string, endDate: string) => {
  const today = new Date();
  const rangeStart = parseDate(startDate);
  const rangeEnd = parseDate(endDate);
  const effectiveEnd = today < rangeEnd ? today : rangeEnd;
  const diff = effectiveEnd.getTime() - rangeStart.getTime();
  return Math.max(1, Math.round(diff / 86_400_000) + 1);
};

const formatSignedPct = (value: number | null | undefined) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'yeni';
  const rounded = Math.round(value);
  return `${rounded >= 0 ? '+' : ''}${rounded}%`;
};

const buildYtdInsight = (ytd: YtdComparisonContext | undefined, symbol: string): SummaryInsight => {
  if (!ytd || ytd.status === 'loading') {
    return {
      id: 'ytd',
      eyebrow: 'YTD',
      title: 'Yıl karşılaştırması hazırlanıyor',
      body: 'Bugünkü tarihe kadar bu yıl ile geçen yıl aynı günü arka planda karşılaştırıyorum.',
      detail: 'İlk ekranı bekletmez',
      tone: 'neutral',
    };
  }

  if (ytd.status === 'error') {
    return {
      id: 'ytd',
      eyebrow: 'YTD',
      title: 'Yıllık karşılaştırma alınamadı',
      body: ytd.errorMessage || 'Bu içgörü daha sonra tekrar denenebilir.',
      detail: 'Özet yine kullanılabilir',
      tone: 'watch',
    };
  }

  const delta = ytd.deltaAmount ?? 0;
  const isLower = delta <= 0;
  const current = ytd.currentTotal ?? 0;
  const previous = ytd.previousTotal ?? 0;
  const driver = ytd.topDriver?.label;

  return {
    id: 'ytd',
    eyebrow: 'YTD',
    title: isLower ? 'Bu yıl aynı güne göre daha sakin' : 'Bu yıl aynı güne göre daha yüksek',
    body: `${formatMoney(current, symbol)} bu yıl, ${formatMoney(previous, symbol)} geçen yıl aynı güne kadar. ${driver ? `Farkı en çok ${driver} taşıyor.` : 'Belirgin tek bir sürücü yok.'}`,
    value: `${isLower ? '-' : '+'}${formatMoney(Math.abs(delta), symbol)}`,
    detail: `Bugün vs geçen yıl aynı tarih · ${formatSignedPct(ytd.deltaPct)}`,
    tone: isLower ? 'good' : 'watch',
  };
};

export const buildSummaryInsights = ({
  reportData,
  reportBrief,
  ytdContext,
}: {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  ytdContext?: YtdComparisonContext;
}): SummaryInsightsModel => {
  const symbol = reportData.currencySymbol || '₺';
  const periodDays = inclusiveDays(reportData.startDate, reportData.endDate);
  const elapsedDays = getElapsedDays(reportData.startDate, reportData.endDate);
  const dailyAverage = reportData.totalSpent / Math.max(1, elapsedDays);
  const projectedTotal = dailyAverage * periodDays;
  const monthlyTempo = reportData.monthlyIntelligence?.spendingTempo;
  const comparison = reportBrief?.fixedMonthlyComparison;
  const monthlyDelta = comparison?.deltaAmount ?? 0;
  const isMonthlyLower = monthlyDelta <= 0;
  const budgetRisk = reportBrief?.budgetRiskCategories[0];
  const upcomingTotal = reportData.monthlyIntelligence?.scheduledCommand.next30DaysTotal
    ?? reportData.upcomingScheduled?.reduce((sum, item) => sum + Math.max(0, -item.amount / 1000), 0)
    ?? 0;
  const topDriver = reportBrief?.growthDrivers[0] ?? reportData.monthlyIntelligence?.spendingDrivers[0];
  const topDriverReason = topDriver
    ? ('reason' in topDriver ? topDriver.reason : topDriver.explanation)
    : undefined;
  const actionTitle = budgetRisk
    ? `${budgetRisk.categoryName} için frene bas`
    : topDriver
      ? `${topDriver.label} detayını kontrol et`
      : 'Bugünkü ritmi koru';

  const headlineTone: SummaryInsightTone = budgetRisk?.riskLevel === 'high'
    ? 'bad'
    : monthlyTempo?.status === 'fast'
      ? 'watch'
      : isMonthlyLower
        ? 'good'
        : 'accent';

  const insights: SummaryInsight[] = [
    {
      id: 'pace',
      eyebrow: 'Tempo',
      title: monthlyTempo?.status === 'fast'
        ? 'Ay sonu temposu hızlandı'
        : monthlyTempo?.status === 'calm'
          ? 'Ay sonu temposu rahatladı'
          : 'Ay sonu temposu dengede',
      body: monthlyTempo?.explanation
        || `Bu hız korunursa ay sonu yaklaşık ${formatMoney(projectedTotal, symbol)} seviyesinde kapanır.`,
      value: formatMoney(projectedTotal, symbol),
      detail: `${elapsedDays}/${periodDays} gün · ${formatMoney(dailyAverage, symbol)} günlük ort.`,
      tone: monthlyTempo?.status === 'fast' ? 'watch' : monthlyTempo?.status === 'calm' ? 'good' : 'neutral',
    },
    {
      id: 'month-to-date',
      eyebrow: 'Ay Karşılaştırması',
      title: isMonthlyLower ? 'Geçen aya göre daha az harcama' : 'Geçen aya göre harcama yükseldi',
      body: comparison?.driverSummary || 'Aynı güne kadar olan aylık fark hesaplandı.',
      value: `${isMonthlyLower ? '-' : '+'}${formatMoney(Math.abs(monthlyDelta), symbol)}`,
      detail: comparison ? `${comparison.currentRange.shortLabel} vs ${comparison.previousRange.shortLabel}` : 'Aynı gün karşılaştırması',
      tone: isMonthlyLower ? 'good' : 'watch',
    },
    buildYtdInsight(ytdContext ?? reportData.ytdContext, symbol),
    {
      id: 'budget-risk',
      eyebrow: 'Bütçe',
      title: budgetRisk
        ? `${budgetRisk.categoryName} risk bölgesinde`
        : 'Bütçe tarafı şimdilik sakin',
      body: budgetRisk?.actionText || 'Belirgin bir bütçe aşımı riski görünmüyor.',
      value: budgetRisk ? `%${Math.round(budgetRisk.projectedUsagePct)}` : 'OK',
      detail: budgetRisk ? 'Ay sonu tahmini kullanım' : 'Riskli kategori yok',
      tone: budgetRisk?.riskLevel === 'high' ? 'bad' : budgetRisk?.riskLevel === 'watch' ? 'watch' : 'good',
    },
    {
      id: 'upcoming',
      eyebrow: 'Yaklaşan',
      title: upcomingTotal > 0 ? 'Önümüzdeki 30 gün ödeme baskısı var' : 'Yaklaşan ödeme baskısı düşük',
      body: reportData.monthlyIntelligence?.scheduledCommand.pressureText || 'Zamanlanmış ödemeler özetleniyor.',
      value: formatMoney(upcomingTotal, symbol),
      detail: `${reportData.monthlyIntelligence?.scheduledCommand.upcomingCount ?? reportData.upcomingScheduled?.length ?? 0} ödeme`,
      tone: upcomingTotal > dailyAverage * 7 ? 'watch' : 'neutral',
    },
  ];

  return {
    greeting: dateFormatter.format(new Date()),
    headline: headlineTone === 'bad'
      ? 'Bugün bütçede dikkat isteyen bir gün.'
      : headlineTone === 'watch'
        ? 'Harcamalar biraz hızlanmış görünüyor.'
        : headlineTone === 'good'
          ? 'Genel tempo bugün iyi görünüyor.'
          : 'Finansal tablo okunabilir ve dengede.',
    subline: `${formatMoney(reportData.totalSpent, symbol)} harcandı. ${isMonthlyLower ? 'Geçen aya göre daha sakin bir çizgi var.' : 'Geçen aya göre farkı yaratan kalemleri izlemek iyi olur.'}`,
    heroTone: headlineTone,
    insights,
    action: {
      id: 'action',
      eyebrow: 'Bugünün Aksiyonu',
      title: actionTitle,
      body: budgetRisk?.actionText
        || topDriverReason
        || reportData.monthlyIntelligence?.narrative.actionFocus
        || 'Günün sonunda en büyük iki kategoriye bakmak yeterli olacak.',
      detail: 'Tek net adım',
      tone: budgetRisk?.riskLevel === 'high' ? 'bad' : 'accent',
    },
  };
};
