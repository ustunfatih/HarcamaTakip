import type {
  BudgetOverview,
  ReportBrief,
  ReportBriefBudgetRiskCategory,
  ReportBriefComparison,
  ReportBriefDirection,
  ReportBriefDriver,
  ReportBriefHighlight,
  ReportBriefRange,
  ReportBriefSmallLeak,
  ReportBriefTrendPoint,
  ReportData,
  YNABTransaction,
} from '../types';
import {
  classifyTransaction,
  getCategoryComparisonKey,
  normalizeReportTransactions as normalizeTransactionsShared,
  payeeIdentityKey,
} from './transactionSemantics.js';

const currencyFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const dateFormatterLong = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const dateFormatterShort = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
});

type SpendingGroup = {
  key: string;
  label: string;
  total: number;
};

type ReportBriefBuildInput = {
  reportData: ReportData;
  normalizedTransactions: YNABTransaction[];
  fixedWeeklyRange: {
    current: { startDate: string; endDate: string };
    previous: { startDate: string; endDate: string };
  };
  fixedMonthlyRange: {
    current: { startDate: string; endDate: string };
    previous: { startDate: string; endDate: string };
  };
};

const parseDate = (dateString: string): Date => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

export const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const clampDateToMonth = (year: number, monthIndex: number, day: number): Date => {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, daysInMonth));
};

const addDays = (dateString: string, days: number): string => {
  const next = parseDate(dateString);
  next.setDate(next.getDate() + days);
  return toLocalDateString(next);
};

const inclusiveDaysBetween = (startDate: string, endDate: string): number => {
  const diff = parseDate(endDate).getTime() - parseDate(startDate).getTime();
  return Math.max(1, Math.round(diff / 86400000) + 1);
};

const formatAmount = (amount: number, currencySymbol = '₺'): string =>
  `${currencySymbol}${currencyFormatter.format(Math.round(amount))}`;

const formatDateLabel = (dateString: string): string => dateFormatterLong.format(parseDate(dateString));

const formatRangeLong = (startDate: string, endDate: string): string =>
  `${formatDateLabel(startDate)} – ${formatDateLabel(endDate)}`;

const formatRangeShort = (startDate: string, endDate: string): string =>
  `${dateFormatterShort.format(parseDate(startDate))} – ${dateFormatterShort.format(parseDate(endDate))}`;

const buildRangeLabel = (startDate: string, endDate: string): ReportBriefRange => ({
  startDate,
  endDate,
  label: formatRangeLong(startDate, endDate),
  shortLabel: formatRangeShort(startDate, endDate),
});

export const buildPreviousEqualRange = (startDate: string, endDate: string) => {
  const rangeDays = inclusiveDaysBetween(startDate, endDate);
  const previousEnd = addDays(startDate, -1);
  const previousStart = addDays(previousEnd, -(rangeDays - 1));
  return { startDate: previousStart, endDate: previousEnd };
};

export const getFixedWeeklyComparisonRange = (referenceDate = new Date()) => {
  const currentEnd = toLocalDateString(referenceDate);
  const currentStart = addDays(currentEnd, -6);
  const previousEnd = addDays(currentStart, -1);
  const previousStart = addDays(previousEnd, -6);
  return {
    current: { startDate: currentStart, endDate: currentEnd },
    previous: { startDate: previousStart, endDate: previousEnd },
  };
};

export const getFixedMonthlyComparisonRange = (referenceDate = new Date()) => {
  const currentEnd = toLocalDateString(referenceDate);
  const today = parseDate(currentEnd);
  const currentStart = toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1));
  const previousStartDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const previousEndDate = clampDateToMonth(previousStartDate.getFullYear(), previousStartDate.getMonth(), today.getDate());

  return {
    current: { startDate: currentStart, endDate: currentEnd },
    previous: {
      startDate: toLocalDateString(previousStartDate),
      endDate: toLocalDateString(previousEndDate),
    },
  };
};

export const normalizeTransactionsForReport = (transactions: YNABTransaction[]): YNABTransaction[] => {
  return normalizeTransactionsShared(transactions);
};

const filterSpendingTransactions = (
  transactions: YNABTransaction[],
  startDate: string,
  endDate: string
): YNABTransaction[] =>
  transactions.filter((transaction) =>
    transaction.date >= startDate &&
    transaction.date <= endDate &&
    classifyTransaction(transaction) === 'expense'
  );

const totalSpentForTransactions = (transactions: YNABTransaction[]): number =>
  transactions.reduce((total, transaction) => total + Math.abs(transaction.amount) / 1000, 0);

const groupSpend = (
  transactions: YNABTransaction[],
  scope: 'category' | 'merchant'
): SpendingGroup[] => {
  const grouped = new Map<string, SpendingGroup>();

  transactions.forEach((transaction) => {
    const label = scope === 'category'
      ? transaction.category_name || 'Kategorisiz'
      : transaction.payee_name || 'Bilinmeyen Satıcı';
    const key = scope === 'category'
      ? getCategoryComparisonKey(transaction.category_id, label)
      : payeeIdentityKey(transaction);
    const total = (grouped.get(key)?.total || 0) + Math.abs(transaction.amount) / 1000;
    grouped.set(key, { key, label, total });
  });

  return Array.from(grouped.values());
};

const compareGroups = (
  currentTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  scope: 'category' | 'merchant'
): ReportBriefDriver[] => {
  const currentMap = new Map(groupSpend(currentTransactions, scope).map((group) => [group.key, group]));
  const previousMap = new Map(groupSpend(previousTransactions, scope).map((group) => [group.key, group]));
  const keys = new Set([...currentMap.keys(), ...previousMap.keys()]);

  return Array.from(keys)
    .map((key) => {
      const current = currentMap.get(key);
      const previous = previousMap.get(key);
      const currentAmount = current?.total || 0;
      const previousAmount = previous?.total || 0;
      const amountDelta = currentAmount - previousAmount;

      if (amountDelta === 0) return null;

      const label = current?.label || previous?.label || 'Bilinmeyen';
      return {
        id: `${scope}-${key}`,
        label,
        scope,
        amountDelta,
        currentAmount,
        previousAmount,
        direction: amountDelta >= 0 ? 'up' : 'down',
        reason:
          amountDelta >= 0
            ? `${label} tarafındaki artış farkı yukarı çekti.`
            : `${label} tarafındaki düşüş toplamı aşağı çekti.`,
      } satisfies ReportBriefDriver;
    })
    .filter((item): item is ReportBriefDriver => Boolean(item))
    .sort((left, right) => Math.abs(right.amountDelta) - Math.abs(left.amountDelta));
};

const describeDirection = (direction: ReportBriefDirection, amount: number, currencySymbol: string) => {
  if (direction === 'flat') return 'neredeyse aynı kaldı';
  if (direction === 'new') return `${formatAmount(amount, currencySymbol)} yeni harcama oluştu`;
  return direction === 'up'
    ? `${formatAmount(amount, currencySymbol)} arttı`
    : `${formatAmount(amount, currencySymbol)} azaldı`;
};

const toDirection = (currentTotal: number, previousTotal: number): ReportBriefDirection => {
  const delta = currentTotal - previousTotal;
  if (previousTotal === 0 && currentTotal > 0) return 'new';
  if (Math.abs(delta) < 1) return 'flat';
  return delta > 0 ? 'up' : 'down';
};

const buildDriverSummary = (drivers: ReportBriefDriver[], currencySymbol: string): string => {
  if (!drivers.length) {
    return 'Bu farkı belirgin biçimde taşıyan bir kategori görünmüyor.';
  }

  const topDrivers = drivers.slice(0, 2);
  return topDrivers
    .map((driver) => `${driver.label} (${describeDirection(driver.direction === 'up' ? 'up' : 'down', Math.abs(driver.amountDelta), currencySymbol)})`)
    .join(', ');
};

const buildActionText = (direction: ReportBriefDirection, drivers: ReportBriefDriver[]): string => {
  if (!drivers.length) {
    return direction === 'down'
      ? 'Toplam harcama önceki karşılaştırma döneminden düşük; bu özette düşüşün nedeni belirlenemiyor.'
      : 'Bir sonraki dönemde en büyük kategorileri ayrı izlemek fark yaratır.';
  }

  const primaryDriver = drivers[0];
  if (direction === 'down') {
    return `${primaryDriver.label} tarafındaki harcama düşüşü öne çıkıyor; nedenini doğrulamak için işlem detaylarını karşılaştırın.`;
  }
  return `Önce ${primaryDriver.label.toLowerCase()} harcamasına bakmak en hızlı etkiyi sağlar.`;
};

const buildComparison = (
  id: 'weekly' | 'monthly',
  title: string,
  currentRange: ReportBriefRange,
  previousRange: ReportBriefRange,
  currentTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  currencySymbol: string
): ReportBriefComparison => {
  const currentTotal = totalSpentForTransactions(currentTransactions);
  const previousTotal = totalSpentForTransactions(previousTransactions);
  const deltaAmount = currentTotal - previousTotal;
  const deltaPct = previousTotal > 0 ? (deltaAmount / previousTotal) * 100 : null;
  const direction = toDirection(currentTotal, previousTotal);
  const rankedDrivers = compareGroups(currentTransactions, previousTransactions, 'category');
  const categoryDrivers = rankedDrivers
    .filter((driver) => driver.amountDelta > 0)
    .slice(0, 3);
  const driverSummary = buildDriverSummary(categoryDrivers, currencySymbol);

  return {
    id,
    title,
    comparisonLabel: `${currentRange.label} ile ${previousRange.label} karşılaştırılıyor.`,
    currentRange,
    previousRange,
    currentTotal,
    previousTotal,
    deltaAmount,
    deltaPct,
    direction,
    summaryText:
      direction === 'flat'
        ? `${title} toplamı iki dönemde de benzer seviyede kaldı.`
        : `${title} toplamı ${describeDirection(direction, Math.abs(deltaAmount), currencySymbol)}.`,
    driverSummary,
    actionText: buildActionText(direction, categoryDrivers),
    topDrivers: categoryDrivers,
    topMovers: rankedDrivers.slice(0, 4),
    chart: [
      { label: 'Önceki', value: previousTotal, tone: 'previous' },
      { label: 'Şimdi', value: currentTotal, tone: 'current' },
    ],
  };
};

const buildDailyTrend = (
  transactions: YNABTransaction[],
  rangeStartDate: string,
  rangeEndDate: string,
  maxPoints = 12
): ReportBriefTrendPoint[] => {
  const totalDays = inclusiveDaysBetween(rangeStartDate, rangeEndDate);
  const bucketSize = Math.max(1, Math.ceil(totalDays / maxPoints));
  const totalsByDate = new Map<string, number>();

  transactions.forEach((transaction) => {
    const amount = Math.abs(transaction.amount) / 1000;
    totalsByDate.set(transaction.date, (totalsByDate.get(transaction.date) || 0) + amount);
  });

  const points: ReportBriefTrendPoint[] = [];
  for (let bucketIndex = 0; bucketIndex < totalDays; bucketIndex += bucketSize) {
    const bucketStart = addDays(rangeStartDate, bucketIndex);
    const bucketEnd = addDays(bucketStart, Math.min(bucketSize - 1, totalDays - bucketIndex - 1));
    let total = 0;

    for (let offset = 0; offset < bucketSize; offset += 1) {
      const date = addDays(bucketStart, offset);
      if (date > rangeEndDate) break;
      total += totalsByDate.get(date) || 0;
    }

    points.push({
      label: bucketStart === bucketEnd ? dateFormatterShort.format(parseDate(bucketStart)) : formatRangeShort(bucketStart, bucketEnd),
      value: total,
    });
  }

  return points;
};

const buildSmallLeaks = (
  transactions: YNABTransaction[],
  rangeDays: number,
  currencySymbol: string
): ReportBriefSmallLeak[] => {
  const transactionAmounts = transactions.map((transaction) => Math.abs(transaction.amount) / 1000).sort((a, b) => a - b);
  if (rangeDays < 14 || transactionAmounts.length < 3) return [];
  const middleIndex = Math.floor(transactionAmounts.length / 2);
  const medianAmount = transactionAmounts.length % 2 === 0
    ? (transactionAmounts[middleIndex - 1] + transactionAmounts[middleIndex]) / 2
    : transactionAmounts[middleIndex];
  const threshold = medianAmount * 0.25;
  const grouped = new Map<string, {
    merchantName: string;
    categoryName: string;
    occurrenceCount: number;
    totalAmount: number;
  }>();

  transactions.forEach((transaction) => {
    const amount = Math.abs(transaction.amount) / 1000;
    if (amount <= 0 || amount > threshold) return;
    const merchantName = transaction.payee_name || 'Bilinmeyen Satıcı';
    const categoryName = transaction.category_name || 'Kategorisiz';
    const key = `${payeeIdentityKey(transaction)}::${getCategoryComparisonKey(transaction.category_id, categoryName)}`;
    const current = grouped.get(key);
    grouped.set(key, {
      merchantName,
      categoryName,
      occurrenceCount: (current?.occurrenceCount || 0) + 1,
      totalAmount: (current?.totalAmount || 0) + amount,
    });
  });

  return Array.from(grouped.entries())
    .map(([key, group]) => {
      if (group.occurrenceCount < 3) return null;

      const averageAmount = group.totalAmount / group.occurrenceCount;
      const monthlyImpact = (group.totalAmount / Math.max(1, rangeDays)) * 30.4375;

      const weeklyRate = (group.occurrenceCount / Math.max(1, rangeDays)) * 7;
      const frequencyLabel =
        weeklyRate >= 5
          ? 'neredeyse her gün'
          : weeklyRate >= 2
            ? 'haftada birkaç kez'
            : weeklyRate >= 0.75
              ? 'haftada yaklaşık bir kez'
              : weeklyRate >= 0.3
                ? 'yaklaşık iki haftada bir'
                : 'seçili dönemde seyrek';

      return {
        id: key,
        merchantName: group.merchantName,
        categoryName: group.categoryName,
        occurrenceCount: group.occurrenceCount,
        averageAmount,
        totalAmount: group.totalAmount,
        monthlyImpact,
        frequencyLabel,
        actionText: `${group.occurrenceCount} işlem seçili dönemde ${frequencyLabel} gerçekleşti; her işlem seçili dönem ortancasının dörtte biri veya altında. Bu gözlenen gruptur, gereksiz harcama veya tasarruf tutarı anlamına gelmez. Aylık eşdeğer ${formatAmount(monthlyImpact, currencySymbol)} yalnızca seçili dönem hızının 30,4375 güne uyarlanmış değeridir.`,
      } satisfies ReportBriefSmallLeak;
    })
    .filter((item): item is ReportBriefSmallLeak => Boolean(item))
    .sort((left, right) => right.monthlyImpact - left.monthlyImpact)
    .slice(0, 5);
};

const buildBudgetRiskCategories = (
  budgetOverview: BudgetOverview | undefined,
  reportData: ReportData,
  rangeDays: number,
  currencySymbol: string
): ReportBriefBudgetRiskCategory[] => {
  if (!budgetOverview?.categories?.length || reportData.sharedMode || reportData.selectedFlag) return [];
  const budgetMonth = budgetOverview.month.slice(0, 7);
  if (
    reportData.startDate !== `${budgetMonth}-01` ||
    reportData.endDate.slice(0, 7) !== budgetMonth ||
    reportData.endDate > toLocalDateString(new Date())
  ) return [];
  const [budgetYear, budgetMonthNumber] = budgetMonth.split('-').map(Number);
  const monthDays = new Date(budgetYear, budgetMonthNumber, 0).getDate();

  const selectedCategoryMap = new Map(
    reportData.categories.map((category) => [
      getCategoryComparisonKey(category.categoryId === category.categoryName ? null : category.categoryId, category.categoryName),
      category.totalAmount,
    ])
  );

  return budgetOverview.categories
    .filter((category) => category.budgeted > 0)
    .map((category) => {
      const spentAmount = selectedCategoryMap.get(getCategoryComparisonKey(category.id, category.name)) || 0;
      const projectedAmount = (spentAmount / Math.max(1, rangeDays)) * monthDays;
      const currentUsagePct = (spentAmount / category.budgeted) * 100;
      const projectedUsagePct = (projectedAmount / category.budgeted) * 100;
      const riskLevel =
        projectedUsagePct >= 105
          ? 'high'
          : projectedUsagePct >= 85
            ? 'watch'
            : 'safe';

      return {
        id: category.id,
        categoryName: category.name,
        budgetedAmount: category.budgeted,
        spentAmount,
        currentUsagePct,
        projectedAmount,
        projectedUsagePct,
        riskLevel,
        actionText:
          riskLevel === 'high'
            ? `${category.name} temposu korunursa bütçe yaklaşık ${formatAmount(projectedAmount - category.budgeted, currencySymbol)} aşılabilir.`
            : riskLevel === 'watch'
              ? `${category.name} mevcut tempoda bütçenin yaklaşık %${Math.round(projectedUsagePct)} seviyesine gelebilir; bu bir dönem temposu projeksiyonudur.`
              : `${category.name} mevcut tempoda bütçenin yaklaşık %${Math.round(projectedUsagePct)} seviyesinde kalabilir; bu bir dönem temposu projeksiyonudur.`,
      } satisfies ReportBriefBudgetRiskCategory;
    })
    .filter((item) => item.spentAmount > 0 || item.riskLevel !== 'safe')
    .sort((left, right) => right.projectedUsagePct - left.projectedUsagePct)
    .slice(0, 5);
};

const buildPositiveHighlights = (
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  budgetRiskCategories: ReportBriefBudgetRiskCategory[],
  currencySymbol: string
): ReportBriefHighlight[] => {
  const highlights: ReportBriefHighlight[] = [];
  const categoryDrops = compareGroups(selectedTransactions, previousTransactions, 'category')
    .filter((driver) => driver.amountDelta < -100)
    .slice(0, 2);

  categoryDrops.forEach((driver) => {
    highlights.push({
      id: `drop-${driver.id}`,
      tone: 'info',
      title: `${driver.label} harcaması azaldı`,
      description: `${driver.label} harcaması önceki eş döneme göre ${formatAmount(Math.abs(driver.amountDelta), currencySymbol)} daha düşük; fark tek başına nedeni veya tasarrufu göstermez.`,
      amount: Math.abs(driver.amountDelta),
    });
  });

  budgetRiskCategories
    .filter((category) => category.riskLevel === 'safe')
    .slice(0, 2)
    .forEach((category) => {
      highlights.push({
        id: `budget-${category.id}`,
        tone: 'info',
        title: `${category.categoryName} bütçe hız göstergesi`,
        description: `${category.categoryName} için seçili dönem hızından hesaplanan aylık eşdeğer bütçenin yaklaşık %${Math.round(category.projectedUsagePct)}'i. Bu bir projeksiyondur.`,
      });
    });

  if (!highlights.length) {
    highlights.push({
      id: 'steady',
      tone: 'info',
      title: 'Bu eşiklerde belirgin sinyal yok',
      description: 'Bu özetin eşikleriyle belirgin kategori düşüşü veya bütçe projeksiyonu bulunmadı.',
    });
  }

  return highlights.slice(0, 4);
};

const buildSelectedRangeSummary = (
  reportData: ReportData,
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  currencySymbol: string
) => {
  const rangeDays = inclusiveDaysBetween(reportData.startDate, reportData.endDate);
  const previousRange = buildPreviousEqualRange(reportData.startDate, reportData.endDate);
  const transactionCount = selectedTransactions.length;
  const totalSpent = totalSpentForTransactions(selectedTransactions);
  const previousTotal = totalSpentForTransactions(previousTransactions);
  const comparisonAmount = totalSpent - previousTotal;
  const comparisonPct = previousTotal > 0 ? (comparisonAmount / previousTotal) * 100 : null;
  const comparisonDirection = toDirection(totalSpent, previousTotal);
  const topCategory = reportData.categories[0];

  return {
    title: 'Yönetici Özeti',
    periodLabel: formatRangeLong(reportData.startDate, reportData.endDate),
    totalSpent,
    dailyAverage: totalSpent / Math.max(1, rangeDays),
    transactionCount,
    topCategoryName: topCategory?.categoryName || null,
    topCategoryAmount: topCategory?.totalAmount || 0,
    comparisonLabel: `${formatRangeLong(reportData.startDate, reportData.endDate)} ile ${formatRangeLong(
      previousRange.startDate,
      previousRange.endDate
    )} karşılaştırılıyor.`,
    comparisonAmount,
    comparisonPct,
    comparisonDirection,
    summaryText:
      transactionCount === 0
        ? 'Seçili dönemde harcama görünmüyor.'
        : `${formatRangeLong(reportData.startDate, reportData.endDate)} döneminde toplam ${formatAmount(totalSpent, currencySymbol)} harcandı. Günlük ortalama ${formatAmount(totalSpent / Math.max(1, rangeDays), currencySymbol)} seviyesinde. ${
            topCategory ? `En büyük pay ${topCategory.categoryName} kategorisinde.` : ''
          }`,
    dailyTrend: buildDailyTrend(selectedTransactions, reportData.startDate, reportData.endDate),
  };
};

const buildPdfSections = (
  brief: Omit<ReportBrief, 'pdfSections'>,
  currencySymbol: string
) => [
  {
    id: 'executive-summary',
    title: 'Yönetici Özeti',
    eyebrow: brief.selectedRangeSummary.periodLabel,
    summary: brief.selectedRangeSummary.summaryText,
    bullets: [
      `Toplam harcama: ${formatAmount(brief.selectedRangeSummary.totalSpent, currencySymbol)}`,
      `Günlük ortalama: ${formatAmount(brief.selectedRangeSummary.dailyAverage, currencySymbol)}`,
      `İşlem sayısı: ${brief.selectedRangeSummary.transactionCount}`,
    ],
  },
  {
    id: 'weekly-comparison',
    title: 'Haftalık Karşılaştırma',
    eyebrow: brief.fixedWeeklyComparison.comparisonLabel,
    summary: brief.fixedWeeklyComparison.summaryText,
    bullets: [
      `Toplam fark: ${describeDirection(brief.fixedWeeklyComparison.direction, Math.abs(brief.fixedWeeklyComparison.deltaAmount), currencySymbol)}`,
      `Ana nedenler: ${brief.fixedWeeklyComparison.driverSummary}`,
      `Öneri: ${brief.fixedWeeklyComparison.actionText}`,
    ],
  },
  {
    id: 'monthly-comparison',
    title: 'Aylık Karşılaştırma',
    eyebrow: brief.fixedMonthlyComparison.comparisonLabel,
    summary: brief.fixedMonthlyComparison.summaryText,
    bullets: [
      `Toplam fark: ${describeDirection(brief.fixedMonthlyComparison.direction, Math.abs(brief.fixedMonthlyComparison.deltaAmount), currencySymbol)}`,
      `Ana nedenler: ${brief.fixedMonthlyComparison.driverSummary}`,
      `Öneri: ${brief.fixedMonthlyComparison.actionText}`,
    ],
  },
  {
    id: 'deep-analysis',
    title: 'Detaylı Analiz',
    eyebrow: 'En çok etki eden alanlar',
    summary: brief.monthlyNarrative?.keyTakeaway || 'Harcama değişimleri, sık küçük tutarlı işlemler ve uygun olduğunda bütçe hızı birlikte gösterilir.',
    bullets: [
      ...brief.growthDrivers.slice(0, 3).map((driver) => `${driver.label}: ${formatAmount(Math.abs(driver.amountDelta), currencySymbol)} fark`),
      ...brief.smallLeaks.slice(0, 2).map((leak) => `${leak.merchantName}: aylık yaklaşık ${formatAmount(leak.monthlyImpact, currencySymbol)}`),
      ...brief.budgetRiskCategories.slice(0, 2).map((risk) => `${risk.categoryName}: tahmini kullanım %${Math.round(risk.projectedUsagePct)}`),
    ].slice(0, 6),
  },
  {
    id: 'monthly-intelligence',
    title: 'Dönem Zekası Raporu',
    eyebrow: brief.monthlyNarrative?.periodLabel || brief.selectedRangeSummary.periodLabel,
    summary: brief.monthlyNarrative?.executiveSummary || brief.selectedRangeSummary.summaryText,
    bullets: [
      ...(brief.monthlyNarrative?.bulletHighlights || []),
      ...(brief.monthlyNarrative ? [brief.monthlyNarrative.spendingStory, brief.monthlyNarrative.actionFocus] : []),
    ].slice(0, 6),
  },
  {
    id: 'merchant-and-tempo',
    title: 'Satıcı ve Tempo Analizi',
    eyebrow: 'Davranış değişimi',
    summary: brief.monthlyNarrative?.spendingStory || 'Satıcı davranışı ve harcama temposu birlikte değerlendirildi.',
    bullets: [
      ...(brief.monthlyNarrative ? [brief.monthlyNarrative.keyTakeaway] : []),
      ...brief.growthDrivers.filter((driver) => driver.scope === 'merchant').slice(0, 4).map((driver) => `${driver.label}: ${formatAmount(Math.abs(driver.amountDelta), currencySymbol)} değişim`),
    ].slice(0, 6),
  },
  {
    id: 'positive-highlights',
    title: 'Dönem Sinyalleri',
    eyebrow: 'Ölçülen değişimler ve bütçe projeksiyonları',
    summary: brief.positiveHighlights[0]?.description || 'Bu dönem için ölçülen sinyaller bulunmuyor.',
    bullets: brief.positiveHighlights.map((highlight) => highlight.description).slice(0, 4),
  },
];

export const buildReportBriefPrompt = (brief: ReportBrief): string => {
  const currencySymbol = brief.currencySymbol || '₺';
  const growthLines = brief.growthDrivers
    .slice(0, 4)
    .map((driver) => `- ${driver.label}: ${formatAmount(Math.abs(driver.amountDelta), currencySymbol)} artış`)
    .join('\n');
  const smallTransactionLines = brief.smallLeaks
    .slice(0, 3)
    .map((item) => `- ${item.merchantName} / ${item.categoryName}: ${item.occurrenceCount} küçük tutarlı işlem; dönem hızı aylık eşdeğeri ${formatAmount(item.monthlyImpact, currencySymbol)}`)
    .join('\n');
  const riskLines = brief.budgetRiskCategories
    .slice(0, 3)
    .map((risk) => `- ${risk.categoryName}: tahmini kullanım %${Math.round(risk.projectedUsagePct)}`)
    .join('\n');
  const positiveLines = brief.positiveHighlights
    .slice(0, 3)
    .map((highlight) => `- ${highlight.title}: ${highlight.description}`)
    .join('\n');
  const intelligenceLines = brief.monthlyNarrative
    ? [
        brief.monthlyNarrative.executiveSummary,
        brief.monthlyNarrative.keyTakeaway,
        brief.monthlyNarrative.spendingStory,
        brief.monthlyNarrative.actionFocus,
      ].map((line) => `- ${line}`).join('\n')
    : '- Aylık anlatı henüz hazırlanmadı.';

  return `Sen kişisel finans verisini açıklayan bir asistansın. Aşağıdaki rapor özetine bakarak Türkçe 3 kısa cümlelik yönetici özeti yaz. Dil sade, net ve yapıcı olsun. İlk cümle ölçülen durumu, ikinci cümle en belirgin değişimi, üçüncü cümle veriye dayalı bir kontrol adımı söylesin.
Kurallar: neden, alışkanlık, gereksiz harcama, tasarruf tutarı veya finansal hedef uydurma. Bir düşüşü tasarruf diye adlandırma. Aylık eşdeğerleri seçili dönem hızının matematiksel uyarlaması olarak adlandır; tahmin/garanti gibi sunma. Bütçe verisi yoksa bütçe hakkında hüküm verme.

Seçili dönem: ${brief.selectedRangeSummary.periodLabel}
Toplam harcama: ${formatAmount(brief.selectedRangeSummary.totalSpent, currencySymbol)}
Günlük ortalama: ${formatAmount(brief.selectedRangeSummary.dailyAverage, currencySymbol)}

Haftalık karşılaştırma:
- ${brief.fixedWeeklyComparison.summaryText}
- Ana nedenler: ${brief.fixedWeeklyComparison.driverSummary}

Aylık karşılaştırma:
- ${brief.fixedMonthlyComparison.summaryText}
- Ana nedenler: ${brief.fixedMonthlyComparison.driverSummary}

En büyük artış sürücüleri:
${growthLines || '- Belirgin bir artış sürücüsü yok.'}

Sık küçük tutarlı işlem örüntüleri:
${smallTransactionLines || '- Bu ölçüte uyan işlem grubu yok.'}

Bütçe riski:
${riskLines || '- Belirgin bir bütçe riski görünmüyor.'}

Diğer gözlenen sinyaller:
${positiveLines || '- Ek sinyal bulunmuyor.'}

Aylık anlatı:
${intelligenceLines}`;
};

export const buildReportBrief = ({
  reportData,
  normalizedTransactions,
  fixedWeeklyRange,
  fixedMonthlyRange,
}: ReportBriefBuildInput): ReportBrief => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const selectedPreviousRange = buildPreviousEqualRange(reportData.startDate, reportData.endDate);
  const selectedTransactions = filterSpendingTransactions(normalizedTransactions, reportData.startDate, reportData.endDate);
  const previousSelectedTransactions = filterSpendingTransactions(
    normalizedTransactions,
    selectedPreviousRange.startDate,
    selectedPreviousRange.endDate
  );
  const weeklyCurrentTransactions = filterSpendingTransactions(
    normalizedTransactions,
    fixedWeeklyRange.current.startDate,
    fixedWeeklyRange.current.endDate
  );
  const weeklyPreviousTransactions = filterSpendingTransactions(
    normalizedTransactions,
    fixedWeeklyRange.previous.startDate,
    fixedWeeklyRange.previous.endDate
  );
  const monthlyCurrentTransactions = filterSpendingTransactions(
    normalizedTransactions,
    fixedMonthlyRange.current.startDate,
    fixedMonthlyRange.current.endDate
  );
  const monthlyPreviousTransactions = filterSpendingTransactions(
    normalizedTransactions,
    fixedMonthlyRange.previous.startDate,
    fixedMonthlyRange.previous.endDate
  );
  const rangeDays = inclusiveDaysBetween(reportData.startDate, reportData.endDate);

  const baseBrief = {
    generatedAt: new Date().toISOString(),
    cacheKey: '',
    currencySymbol,
    selectedRangeSummary: buildSelectedRangeSummary(
      reportData,
      selectedTransactions,
      previousSelectedTransactions,
      currencySymbol
    ),
    monthlyNarrative: reportData.monthlyIntelligence?.narrative,
    fixedWeeklyComparison: buildComparison(
      'weekly',
      'Sabit haftalık görünüm',
      buildRangeLabel(fixedWeeklyRange.current.startDate, fixedWeeklyRange.current.endDate),
      buildRangeLabel(fixedWeeklyRange.previous.startDate, fixedWeeklyRange.previous.endDate),
      weeklyCurrentTransactions,
      weeklyPreviousTransactions,
      currencySymbol
    ),
    fixedMonthlyComparison: buildComparison(
      'monthly',
      'Sabit aylık görünüm',
      buildRangeLabel(fixedMonthlyRange.current.startDate, fixedMonthlyRange.current.endDate),
      buildRangeLabel(fixedMonthlyRange.previous.startDate, fixedMonthlyRange.previous.endDate),
      monthlyCurrentTransactions,
      monthlyPreviousTransactions,
      currencySymbol
    ),
    growthDrivers: [
      ...compareGroups(selectedTransactions, previousSelectedTransactions, 'category'),
      ...compareGroups(selectedTransactions, previousSelectedTransactions, 'merchant'),
    ]
      .filter((driver) => driver.amountDelta > 0)
      .sort((left, right) => right.amountDelta - left.amountDelta)
      .slice(0, 6),
    smallLeaks: buildSmallLeaks(selectedTransactions, rangeDays, currencySymbol),
    budgetRiskCategories: buildBudgetRiskCategories(reportData.budgetOverview, reportData, rangeDays, currencySymbol),
    positiveHighlights: [] as ReportBriefHighlight[],
    aiSummary: {
      cacheKey: [
        reportData.startDate,
        reportData.endDate,
        Math.round(reportData.totalSpent),
        reportData.categories[0]?.categoryName || 'none',
      ].join(':'),
      fallbackText: 'AI özeti hazırlanıyor. Özet, ölçülen dönem değişimlerini ve veriye dayalı kontrol adımlarını gösterecek.',
    },
  };

  baseBrief.positiveHighlights = buildPositiveHighlights(
    selectedTransactions,
    previousSelectedTransactions,
    baseBrief.budgetRiskCategories,
    currencySymbol
  );

  const analysisFingerprint = JSON.stringify({
    startDate: reportData.startDate,
    endDate: reportData.endDate,
    selectedFlag: reportData.selectedFlag || '',
    currencyCode: reportData.currencyCode,
    currencySymbol,
    totalSpent: reportData.totalSpent,
    categorizedInflow: reportData.categorizedInflow ?? reportData.totalRefund,
    unclassifiedInflow: reportData.unclassifiedInflow,
    categories: reportData.categories.map((category) => [
      category.categoryId,
      category.categoryName,
      category.totalAmount,
      category.previousAmount,
      category.trendPct,
      category.transactions.length,
    ]),
    growthDrivers: baseBrief.growthDrivers.map((driver) => [driver.id, driver.amountDelta]),
    smallTransactions: baseBrief.smallLeaks.map((item) => [item.id, item.totalAmount, item.occurrenceCount]),
    budgetRiskCategories: baseBrief.budgetRiskCategories.map((item) => [item.id, item.projectedUsagePct]),
    comparisons: [
      baseBrief.fixedWeeklyComparison.currentTotal,
      baseBrief.fixedWeeklyComparison.previousTotal,
      baseBrief.fixedMonthlyComparison.currentTotal,
      baseBrief.fixedMonthlyComparison.previousTotal,
    ],
    monthlyNarrative: baseBrief.monthlyNarrative
      ? [baseBrief.monthlyNarrative.executiveSummary, baseBrief.monthlyNarrative.keyTakeaway, baseBrief.monthlyNarrative.actionFocus]
      : [],
  });
  baseBrief.cacheKey = analysisFingerprint;
  baseBrief.aiSummary.cacheKey = analysisFingerprint;

  return {
    ...baseBrief,
    pdfSections: buildPdfSections(baseBrief, currencySymbol),
  };
};
