import { aggregateByCategory, aggregateByPayee, getRangeLengthInclusive } from './reportData.js';
import { compareCategories } from './analyzer.js';
import { getCategoryComparisonKey, payeeIdentityKey } from '../../utils/transactionSemantics.js';

const TURKISH_DATE_FORMATTER = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
});

const formatTRY = (amount, symbol = '₺') => {
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  return `${symbol}${formatted}`;
};

const formatDateRange = (range) => {
  if (!range) return '';
  const [start, end] = [range.start, range.end].map((dateStr) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  });

  const sameDay = range.start === range.end;
  if (sameDay) {
    return TURKISH_DATE_FORMATTER.format(start);
  }

  return `${TURKISH_DATE_FORMATTER.format(start)} - ${TURKISH_DATE_FORMATTER.format(end)}`;
};

const sliceTransactionsByRange = (transactions, range) => transactions.filter(t => t.date >= range.start && t.date <= range.end);

const mapTotalsByKey = (items, keyField) => {
  const map = new Map();
  for (const item of items) {
    const key = item[keyField];
    map.set(key, item);
  }
  return map;
};

const buildDeltaGroups = (currentItems, previousItems, kind, labelField) => {
  const previousMap = mapTotalsByKey(previousItems, kind === 'merchant' ? 'payeeId' : 'categoryId');
  const deltas = [];

  for (const item of currentItems) {
    const key = kind === 'merchant' ? item.payeeId : item.categoryId;
    const previous = previousMap.get(key);
    const previousAmount = previous?.totalAmount || 0;
    const differenceAmount = item.totalAmount - previousAmount;

    if (differenceAmount <= 0) continue;

    deltas.push({
      kind,
      label: item[labelField],
      currentAmount: item.totalAmount,
      previousAmount,
      differenceAmount,
      changePercent: previousAmount > 0 ? (differenceAmount / previousAmount) * 100 : null,
    });
  }

  return deltas.sort((a, b) => b.differenceAmount - a.differenceAmount);
};

const buildComparisonDrivers = (currentTx, previousTx) => {
  const currentCategories = aggregateByCategory(currentTx);
  const previousCategories = aggregateByCategory(previousTx);
  const currentMerchants = aggregateByPayee(currentTx);
  const previousMerchants = aggregateByPayee(previousTx);

  const categoryDrivers = buildDeltaGroups(currentCategories, previousCategories, 'category', 'categoryName').slice(0, 3);
  const merchantDrivers = buildDeltaGroups(currentMerchants, previousMerchants, 'merchant', 'payeeName').slice(0, 3);

  const combined = [...categoryDrivers, ...merchantDrivers]
    .sort((a, b) => b.differenceAmount - a.differenceAmount)
    .slice(0, 4);

  return { categoryDrivers, merchantDrivers, combined };
};

const buildSmallLeaks = (transactions, selectedRange) => {
  const expenses = transactions.filter(t => t.amount < 0 && !t.transfer_account_id && !t.deleted);
  const periodDays = Math.max(1, getRangeLengthInclusive(selectedRange.start, selectedRange.end));
  const transactionAmounts = expenses.map((t) => Math.abs(t.amount) / 1000).sort((a, b) => a - b);
  if (periodDays < 14 || transactionAmounts.length < 3) return { threshold: 0, items: [] };
  const middleIndex = Math.floor(transactionAmounts.length / 2);
  const medianAmount = transactionAmounts.length % 2 === 0
    ? (transactionAmounts[middleIndex - 1] + transactionAmounts[middleIndex]) / 2
    : transactionAmounts[middleIndex];
  const smallTxnThreshold = medianAmount * 0.25;

  const groups = new Map();
  for (const tx of expenses) {
    const amount = Math.abs(tx.amount) / 1000;
    if (amount > smallTxnThreshold) continue;

    const label = tx.payee_name || 'Bilinmeyen Satıcı';
    const categoryName = tx.category_name || 'Kategorisiz';
    const key = `${payeeIdentityKey(tx)}::${getCategoryComparisonKey(tx.category_id, categoryName)}`;

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        label,
        categoryName,
        totalAmount: 0,
        transactionCount: 0,
      });
    }

    const group = groups.get(key);
    group.totalAmount += amount;
    group.transactionCount += 1;
  }

  const items = Array.from(groups.values())
    .map((item) => {
      const averageAmount = item.transactionCount > 0 ? item.totalAmount / item.transactionCount : 0;
      const monthlyProjection = (item.totalAmount / periodDays) * 30;
      const weeklyRate = (item.transactionCount / periodDays) * 7;
      const frequencyLabel = weeklyRate >= 5
        ? 'neredeyse her gün'
        : weeklyRate >= 2
          ? 'haftada birkaç kez'
          : weeklyRate >= 0.75
            ? 'haftada yaklaşık bir kez'
            : weeklyRate >= 0.3
              ? 'yaklaşık iki haftada bir'
              : 'seçili dönemde seyrek';
      return {
        ...item,
        averageAmount,
        monthlyProjection,
        frequencyLabel,
        actionText: `${item.transactionCount} işlem seçili dönemde ${frequencyLabel} gerçekleşti; her işlem seçili dönem ortancasının dörtte biri veya altında. Bu gözlenen örüntü, gereksiz harcama veya tasarruf tutarı anlamına gelmez. Aylık eşdeğer, seçili dönem hızının 30 güne uyarlanmış değeridir.`,
      };
    })
    .filter(item => item.transactionCount >= 3 || item.totalAmount >= smallTxnThreshold * 3)
    .sort((a, b) => b.monthlyProjection - a.monthlyProjection)
    .slice(0, 4);

  return {
    threshold: smallTxnThreshold,
    items,
  };
};

const buildBudgetRiskCategories = ({ budgetMonthCategories, currentTransactions, selectedRange, referenceDate }) => {
  if (!Array.isArray(budgetMonthCategories) || budgetMonthCategories.length === 0) {
    return [];
  }

  const periodDays = Math.max(1, getRangeLengthInclusive(selectedRange.start, selectedRange.end));
  const monthIndex = referenceDate.getMonth();
  const monthDays = new Date(referenceDate.getFullYear(), monthIndex + 1, 0).getDate();
  const currentTotals = mapTotalsByKey(aggregateByCategory(currentTransactions), 'categoryId');

  const risks = budgetMonthCategories
    .map((category) => {
      const budgetedAmount = (category.budgeted || 0) / 1000;
      if (budgetedAmount <= 0) return null;

      const totals = currentTotals.get(category.category_id || category.category_name);
      const spentThisPeriod = totals?.totalAmount || 0;
      const projectedMonthSpend = (spentThisPeriod / periodDays) * monthDays;
      const remainingBudget = budgetedAmount - projectedMonthSpend;
      const riskRatio = budgetedAmount > 0 ? projectedMonthSpend / budgetedAmount : 0;

      if (projectedMonthSpend < budgetedAmount * 0.8) {
        return {
          categoryId: category.category_id,
          categoryName: category.category_name || 'Kategorisiz',
          budgetedAmount,
          spentThisPeriod,
          projectedMonthSpend,
          remainingBudget,
          riskLevel: 'safe',
          riskRatio,
        };
      }

      return {
        categoryId: category.category_id,
        categoryName: category.category_name || 'Kategorisiz',
        budgetedAmount,
        spentThisPeriod,
        projectedMonthSpend,
        remainingBudget,
        riskLevel: projectedMonthSpend > budgetedAmount ? 'high' : 'watch',
        riskRatio,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b.projectedMonthSpend - b.budgetedAmount) - (a.projectedMonthSpend - a.budgetedAmount));

  return risks.slice(0, 4);
};

const buildPositiveHighlights = ({
  selectedComparison,
  fixedWeeklyComparison,
  fixedMonthlyComparison,
  budgetRiskCategories,
  currencySymbol,
}) => {
  const highlights = [];

  const categoryDrops = selectedComparison.categoryChanges
    .filter(item => item.direction === 'down' && item.previousAmount > 0)
    .slice(0, 3)
    .map(item => ({
      type: 'info',
      title: `${item.categoryName} harcaması azaldı`,
      description: `${item.categoryName} harcaması karşılaştırılan dönemlerde ${formatTRY(item.previousAmount, currencySymbol)} seviyesinden ${formatTRY(item.currentAmount, currencySymbol)} seviyesine indi; bu fark tek başına nedeni veya tasarrufu göstermez.`,
    }));

  const weeklyImprovement = fixedWeeklyComparison.categoryChanges
    .filter(item => item.direction === 'down' && item.previousAmount > 0)
    .slice(0, 1)
    .map(item => ({
      type: 'info',
      title: `Son 7 günde düşüş: ${item.categoryName}`,
      description: `${item.categoryName} kategorisinde önceki 7 güne göre harcama düşüşü ölçüldü.`,
    }));

  const monthlyImprovement = fixedMonthlyComparison.categoryChanges
    .filter(item => item.direction === 'down' && item.previousAmount > 0)
    .slice(0, 1)
    .map(item => ({
      type: 'info',
      title: `Bu ay harcaması azalan kategori: ${item.categoryName}`,
      description: `${item.categoryName} harcaması geçen ayın aynı günlerine göre daha düşük. Bu fark tek başına tasarrufun nedenini göstermez.`,
    }));

  const underBudget = budgetRiskCategories
    .filter(item => item.riskLevel === 'safe')
    .slice(0, 2)
    .map(item => ({
      type: 'info',
      title: `${item.categoryName} bütçe içinde`,
      description: `${item.categoryName} için ay sonu tahmini ${formatTRY(item.projectedMonthSpend, currencySymbol)} ve bütçenin altında kalıyor.`,
    }));

  highlights.push(...categoryDrops, ...weeklyImprovement, ...monthlyImprovement, ...underBudget);

  return highlights.slice(0, 6);
};

const buildSelectedRangeSummary = ({ reportData, selectedRange, selectedComparison, currencySymbol }) => {
  const periodDays = Math.max(1, getRangeLengthInclusive(selectedRange.start, selectedRange.end));
  const transactionCount = reportData.transactions.length;
  const categoryCount = reportData.categories.length;
  const dailyAverage = reportData.totalSpent / periodDays;
  const topCategory = reportData.categories[0];
  const changePercent = selectedComparison.overallChange;

  const comparisonText = changePercent === null
    ? 'Önceki aynı uzunluktaki dönemle karşılaştırmak için yeterli veri yok.'
    : `Önceki aynı uzunluktaki döneme göre %${Math.abs(changePercent).toFixed(0)} ${changePercent > 0 ? 'arttı' : 'azaldı'}.`;

  const headline = changePercent === null
    ? `Seçili dönemde toplam harcaman ${formatTRY(reportData.totalSpent, currencySymbol)}.`
    : `Seçili dönemde toplam harcaman ${formatTRY(reportData.totalSpent, currencySymbol)} ve önceki aynı döneme göre %${Math.abs(changePercent).toFixed(0)} ${changePercent > 0 ? 'artış' : 'düşüş'} var.`;

  const support = topCategory
    ? `${topCategory.categoryName} en büyük payı aldı. Günlük ortalama ${formatTRY(dailyAverage, currencySymbol)}.`
    : `Günlük ortalama ${formatTRY(dailyAverage, currencySymbol)}.`;

  return {
    headline,
    comparisonText,
    support,
    dateRangeLabel: formatDateRange(selectedRange),
    metrics: {
      totalSpent: reportData.totalSpent,
      transactionCount,
      categoryCount,
      dailyAverage,
      periodDays,
    },
    topCategory: topCategory
      ? {
          categoryName: topCategory.categoryName,
          totalAmount: topCategory.totalAmount,
        }
      : null,
  };
};

const attachNarrative = (comparison, label, range, previousRange, currencySymbol) => {
  const topDrivers = comparison.drivers.combined.map((item) => ({
    label: item.label,
    kind: item.kind,
    amount: item.differenceAmount,
    differenceAmount: item.differenceAmount,
    previousAmount: item.previousAmount,
    currentAmount: item.currentAmount,
    changePercent: item.changePercent,
  }));

  const totalDifference = comparison.currentTotal - comparison.previousTotal;
  const directionText = totalDifference >= 0 ? 'daha fazla' : 'daha az';
  const actionText = totalDifference >= 0
    ? 'Artışı taşıyan kategori ve satıcı değişimlerini tarih aralığı ve işlem sınıflandırmasıyla birlikte kontrol edin.'
    : 'Harcamadaki düşüşü izleyin; tek bir dönem farkı nedeni veya sürdürülebilirliği göstermez.';

  return {
    ...comparison,
    label,
    range,
    previousRange,
    totalDifference,
    totalDifferenceAbs: Math.abs(totalDifference),
    totalDifferenceText: `${formatTRY(Math.abs(totalDifference), currencySymbol)} ${directionText}`,
    topDrivers,
    explanation: `Bu kart ${formatDateRange(previousRange)} ile ${formatDateRange(range)} arasını karşılaştırır.`,
    actionText,
    currentLabel: formatDateRange(range),
    previousLabel: formatDateRange(previousRange),
  };
};

/**
 * Build the shared report brief used by preview and weekly reports.
 */
export const buildReportBrief = ({
  reportData,
  allTransactions,
  rangePlan,
  budgetMonthCategories = [],
  ytdComparison = null,
}) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const selectedTx = reportData.transactions;
  const selectedPreviousTx = sliceTransactionsByRange(allTransactions, rangePlan.previousSelected);
  const fixedWeeklyTx = sliceTransactionsByRange(allTransactions, rangePlan.fixedWeeklyCurrent);
  const fixedWeeklyPreviousTx = sliceTransactionsByRange(allTransactions, rangePlan.fixedWeeklyPrevious);
  const fixedMonthlyTx = sliceTransactionsByRange(allTransactions, rangePlan.fixedMonthlyCurrent);
  const fixedMonthlyPreviousTx = sliceTransactionsByRange(allTransactions, rangePlan.fixedMonthlyPrevious);
  const referenceDate = new Date(`${rangePlan.selected.end}T00:00:00`);

  const selectedComparisonBase = compareCategories(aggregateByCategory(selectedTx), aggregateByCategory(selectedPreviousTx));
  const weeklyComparisonBase = compareCategories(aggregateByCategory(fixedWeeklyTx), aggregateByCategory(fixedWeeklyPreviousTx));
  const monthlyComparisonBase = compareCategories(aggregateByCategory(fixedMonthlyTx), aggregateByCategory(fixedMonthlyPreviousTx));

  const selectedComparison = attachNarrative(
    {
      ...selectedComparisonBase,
      drivers: buildComparisonDrivers(selectedTx, selectedPreviousTx),
    },
    'Seçili Dönem',
    rangePlan.selected,
    rangePlan.previousSelected,
    currencySymbol,
  );

  const fixedWeeklyComparison = attachNarrative(
    {
      ...weeklyComparisonBase,
      drivers: buildComparisonDrivers(fixedWeeklyTx, fixedWeeklyPreviousTx),
    },
    'Son 7 Gün',
    rangePlan.fixedWeeklyCurrent,
    rangePlan.fixedWeeklyPrevious,
    currencySymbol,
  );

  const fixedMonthlyComparison = attachNarrative(
    {
      ...monthlyComparisonBase,
      drivers: buildComparisonDrivers(fixedMonthlyTx, fixedMonthlyPreviousTx),
    },
    'Bu Ay Bugüne Kadar',
    rangePlan.fixedMonthlyCurrent,
    rangePlan.fixedMonthlyPrevious,
    currencySymbol,
  );

  const selectedRangeSummary = buildSelectedRangeSummary({
    reportData,
    selectedRange: rangePlan.selected,
    selectedComparison,
    currencySymbol,
  });

  const smallLeaks = buildSmallLeaks(selectedTx, rangePlan.selected);
  const budgetRiskCategories = buildBudgetRiskCategories({
    budgetMonthCategories,
    currentTransactions: fixedMonthlyTx,
    selectedRange: rangePlan.fixedMonthlyCurrent,
    referenceDate,
  });
  const positiveHighlights = buildPositiveHighlights({
    selectedComparison,
    fixedWeeklyComparison,
    fixedMonthlyComparison,
    budgetRiskCategories,
    currencySymbol,
  });

  const monthlyBudgetTotal = budgetMonthCategories.reduce((sum, c) => sum + Math.max(0, (c.budgeted || 0) / 1000), 0);
  const monthlyBudget = monthlyBudgetTotal > 0
    ? {
        budgetedAmount: monthlyBudgetTotal,
        spentAmount: fixedMonthlyComparison.currentTotal,
        remainingAmount: monthlyBudgetTotal - fixedMonthlyComparison.currentTotal,
        usageRatio: fixedMonthlyComparison.currentTotal / monthlyBudgetTotal,
      }
    : null;

  const monthToDateDaysElapsed = getRangeLengthInclusive(rangePlan.fixedMonthlyCurrent.start, rangePlan.fixedMonthlyCurrent.end);
  const monthToDate = {
    topCategories: [...fixedMonthlyComparison.categoryChanges]
      .sort((a, b) => b.currentAmount - a.currentAmount)
      .slice(0, 3)
      .map((c) => ({ categoryId: c.categoryId, categoryName: c.categoryName, totalAmount: c.currentAmount })),
    topPayees: aggregateByPayee(fixedMonthlyTx)
      .slice(0, 3)
      .map((p) => ({ payeeName: p.payeeName, totalAmount: p.totalAmount })),
    progress: {
      daysElapsed: monthToDateDaysElapsed,
      daysInMonth: new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0).getDate(),
      dailyAverage: fixedMonthlyComparison.currentTotal / Math.max(1, monthToDateDaysElapsed),
    },
  };

  const pdfSections = [
    {
      id: 'summary',
      title: 'Yönetici Özeti',
      subtitle: 'Seçili dönem ve ana değişim özeti',
    },
    {
      id: 'weekly',
      title: 'Son 7 Gün',
      subtitle: 'Önceki 7 gün ile kıyas',
    },
    {
      id: 'monthly',
      title: 'Bu Ay Bugüne Kadar',
      subtitle: 'Geçen ayın aynı günleri ile kıyas',
    },
    {
      id: 'drivers',
      title: 'En Büyük Artış Sürücüleri',
      subtitle: 'Kategori ve satıcı bazlı katkı',
    },
    {
      id: 'leaks',
      title: 'Sık Küçük Tutarlı İşlemler',
      subtitle: 'Seçili dönem ortancasına göre küçük tutarlı örüntüler',
    },
    {
      id: 'risk',
      title: 'Bütçe Riski',
      subtitle: 'Ay sonu aşım ihtimali',
    },
    {
      id: 'positives',
      title: 'Dönem Sinyalleri',
      subtitle: 'Ölçülen dönem değişimleri ve bütçe projeksiyonları',
    },
  ];

  return {
    selectedRangeSummary,
    selectedComparison,
    fixedWeeklyComparison,
    fixedMonthlyComparison,
    growthDrivers: {
      categoryDrivers: selectedComparison.drivers.categoryDrivers,
      merchantDrivers: selectedComparison.drivers.merchantDrivers,
      combined: selectedComparison.drivers.combined,
    },
    smallLeaks,
    budgetRiskCategories,
    positiveHighlights,
    monthlyBudget,
    monthToDate,
    ytdComparison,
    aiSummary: {
      status: 'pending',
      text: null,
    },
    pdfSections,
  };
};
