import { ReportData } from '../../types';
import { formatCurrency } from '../../utils';

export type InsightType =
  | 'top_category'
  | 'spending_trend'
  | 'weekend_pattern'
  | 'unusual_transaction'
  | 'recurring_charges'
  | 'budget_pacing'
  | 'category_spike'
  | 'daily_average'
  | 'spending_concentration';

export type InsightSeverity = 'info' | 'warning' | 'success' | 'critical';

export interface Insight {
  id: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  description: string;
  value?: string;
  percentage?: number;
  icon: string;
  color: string;
  actionable?: boolean;
  action?: string;
  category?: string;
}

const parseCalendarDay = (value: string): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / 86_400_000;
};

const getPeriodDayCounts = (startDate: string, endDate: string) => {
  const startDay = parseCalendarDay(startDate);
  const endDay = parseCalendarDay(endDate);
  if (startDay === null || endDay === null || endDay < startDay) return null;
  const result = { startDay, endDay, total: endDay - startDay + 1, weekdays: 0, weekends: 0 };
  const fullWeeks = Math.floor(result.total / 7);
  result.weekends = fullWeeks * 2;
  const remainder = result.total % 7;
  const startWeekday = new Date(startDay * 86_400_000).getUTCDay();
  for (let offset = 0; offset < remainder; offset += 1) {
    const dayOfWeek = (startWeekday + offset) % 7;
    if (dayOfWeek === 0 || dayOfWeek === 6) result.weekends += 1;
  }
  result.weekdays = result.total - result.weekends;
  return result;
};

export const generateInsights = (reportData: ReportData): Insight[] => {
  const insights: Insight[] = [];
  const formatReportCurrency = (amount: number) => formatCurrency(amount, reportData.currencySymbol);

  if (!reportData || !reportData.categories || reportData.categories.length === 0) {
    return insights;
  }

  const { categories, totalSpent, startDate, endDate, categoryTrends, recurringItems, historicalMonthlyAverage } = reportData;

  const period = getPeriodDayCounts(startDate, endDate);
  if (!period) return insights;
  const days = period.total;
  const dailyAvg = totalSpent > 0 ? totalSpent / days : 0;

  // Sort categories by spending
  const sortedCategories = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const categoryTotal = sortedCategories.reduce((sum, category) => sum + Math.max(0, category.totalAmount), 0);

  // 1. Top Spending Category Insight
  if (sortedCategories.length > 0) {
    const topCat = sortedCategories[0];
    const topPercentage = categoryTotal > 0 ? (topCat.totalAmount / categoryTotal) * 100 : 0;

    if (topPercentage > 40) {
      insights.push({
        id: 'top_category_dominant',
        type: 'top_category',
        severity: 'warning',
        title: `${topCat.categoryName} Ağırlıklı`,
        description: `Harcamalarınızın %${topPercentage.toFixed(0)}'i ${topCat.categoryName} kategorisinde. Bu dengeyi gözden geçirmek isteyebilirsiniz.`,
        value: formatReportCurrency(topCat.totalAmount),
        percentage: topPercentage,
        icon: 'AlertCircle',
        color: 'orange',
        actionable: true,
        action: 'Bu kategorideki harcamaları detaylı inceleyin',
        category: topCat.categoryName
      });
    } else if (topPercentage > 25) {
      insights.push({
        id: 'top_category_normal',
        type: 'top_category',
        severity: 'info',
        title: `En Çok: ${topCat.categoryName}`,
        description: `${topCat.categoryName} kategorisinde toplam ${formatReportCurrency(topCat.totalAmount)} harcadınız (%${topPercentage.toFixed(0)}).`,
        value: formatReportCurrency(topCat.totalAmount),
        percentage: topPercentage,
        icon: 'TrendingUp',
        color: 'blue',
        actionable: false,
        category: topCat.categoryName
      });
    }
  }

  // 2. Weekend vs Weekday Pattern
  let weekendSpend = 0, weekdaySpend = 0;
  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      const transactionDay = tx.date ? parseCalendarDay(tx.date) : null;
      if (transactionDay === null || transactionDay < period.startDay || transactionDay > period.endDay) return;
      const day = new Date(transactionDay * 86_400_000).getUTCDay();
      const amount = Math.abs(tx.amount) / 1000;
      if (day === 0 || day === 6) weekendSpend += amount;
      else weekdaySpend += amount;
    });
  });

  const weekendDailyAverage = period.weekends > 0 ? weekendSpend / period.weekends : 0;
  const weekdayDailyAverage = period.weekdays > 0 ? weekdaySpend / period.weekdays : 0;
  if (period.weekends >= 2 && period.weekdays >= 5 && weekendDailyAverage > weekdayDailyAverage * 1.5) {
    insights.push({
      id: 'weekend_heavy',
      type: 'weekend_pattern',
      severity: 'info',
      title: 'Hafta sonu günlük harcama ortalaması daha yüksek',
      description: `Seçili dönemde hafta sonu günlük ortalaması ${formatReportCurrency(weekendDailyAverage)}, hafta içi günlük ortalaması ${formatReportCurrency(weekdayDailyAverage)}. Bu karşılaştırma ${period.weekends} hafta sonu ve ${period.weekdays} hafta içi gününü kapsıyor; tek başına sorun veya tasarruf fırsatı göstermez.`,
      percentage: weekdayDailyAverage > 0 ? ((weekendDailyAverage / weekdayDailyAverage) - 1) * 100 : undefined,
      icon: 'Flame',
      color: 'blue',
      actionable: true,
      action: 'İşlem detaylarını gözden geçirin'
    });
  }

  // 3. Daily average: show the observed statistic without currency-specific
  // “high/low” thresholds or a judgment about what is normal.
  if (totalSpent > 0) {
    insights.push({
      id: 'period_daily_average',
      type: 'daily_average',
      severity: 'info',
      title: 'Seçili dönem günlük ortalaması',
      description: `${days} takvim günündeki ${formatReportCurrency(totalSpent)} brüt harcama, günlük ${formatReportCurrency(dailyAvg)} ortalamaya karşılık geliyor.`,
      value: formatReportCurrency(dailyAvg),
      icon: 'Calendar',
      color: 'blue',
      actionable: false
    });
  }

  // 4. Category Trends (if available)
  if (categoryTrends) {
    const significantIncreases = Object.entries(categoryTrends)
      .filter((entry): entry is [string, { previousAmount: number; changePercentage: number }] => (
        typeof entry[1].changePercentage === 'number' &&
        entry[1].changePercentage > 50 &&
        entry[1].previousAmount > 100
      ))
      .sort((a, b) => b[1].changePercentage - a[1].changePercentage)
      .slice(0, 1);

    if (significantIncreases.length > 0) {
      const [categoryName, trend] = significantIncreases[0];
      insights.push({
        id: 'category_spike',
        type: 'category_spike',
        severity: 'warning',
        title: `${categoryName} Artışı`,
        description: `${categoryName} harcamanız geçen döneme göre %${trend.changePercentage.toFixed(0)} arttı. Önceki dönem: ${formatReportCurrency(trend.previousAmount)}`,
        percentage: trend.changePercentage,
        icon: 'TrendingUp',
        color: 'orange',
        actionable: true,
        action: 'Bu kategori için bütçe belirleyin',
        category: categoryName
      });
    }

    const significantDecreases = Object.entries(categoryTrends)
      .filter((entry): entry is [string, { previousAmount: number; changePercentage: number }] => (
        typeof entry[1].changePercentage === 'number' &&
        entry[1].changePercentage < -30 &&
        entry[1].previousAmount > 100
      ))
      .sort((a, b) => a[1].changePercentage - b[1].changePercentage)
      .slice(0, 1);

    if (significantDecreases.length > 0) {
      const [categoryName, trend] = significantDecreases[0];
      insights.push({
        id: 'category_decrease',
        type: 'spending_trend',
        severity: 'info',
        title: `${categoryName} Azalışı`,
        description: `${categoryName} harcamanız geçen karşılaştırma dönemine göre %${Math.abs(trend.changePercentage).toFixed(0)} azaldı. Bu değişim tek başına tasarrufun nedenini göstermez.`,
        percentage: Math.abs(trend.changePercentage),
        icon: 'TrendingDown',
        color: 'blue',
        actionable: false,
        category: categoryName
      });
    }
  }

  // 5. Recurring Charges Insight
  if (recurringItems && recurringItems.length > 0) {
    insights.push({
      id: 'recurring_charges',
      type: 'recurring_charges',
      severity: 'info',
      title: `${recurringItems.length} olası düzenli ödeme örüntüsü`,
      description: `Bu satıcılar için tekrarlayan işlem örüntüsü bulundu. Ödeme sıklığı ve abonelik durumu doğrulanmadığı için tutarlar toplanıp aylık gider olarak sunulmuyor.`,
      icon: 'Repeat',
      color: 'purple',
      actionable: true,
      action: 'Düzenli ödemeleri gözden geçirin'
    });
  }

  // 6. Budget Pacing (if historical average available)
  if (days >= 14 && historicalMonthlyAverage && historicalMonthlyAverage > 0) {
    const monthlyEquivalent = dailyAvg * 30.4375;
    const difference = monthlyEquivalent - historicalMonthlyAverage;
    const percentageDiff = (difference / historicalMonthlyAverage) * 100;

    if (percentageDiff > 20) {
      insights.push({
        id: 'budget_over_pace',
        type: 'budget_pacing',
        severity: 'critical',
        title: 'Geçmiş aylık ortalamadan daha yüksek harcama hızı',
        description: `Seçili dönem günlük ortalaması, 30,4375 günlük aya uyarlandığında ${formatReportCurrency(monthlyEquivalent)} / ay karşılığı veriyor. Bu, raporlanan tarihsel ortalamanızdan ${formatReportCurrency(difference)} (%${percentageDiff.toFixed(0)}) yüksek; ay sonu tahmini değildir.`,
        value: formatReportCurrency(difference),
        percentage: percentageDiff,
        icon: 'AlertTriangle',
        color: 'red',
        actionable: true,
        action: 'Tarih aralığını ve işlem detaylarını karşılaştırın'
      });
    } else if (percentageDiff < -10) {
      insights.push({
        id: 'budget_under_pace',
        type: 'budget_pacing',
        severity: 'info',
        title: 'Geçmiş aylık ortalamadan daha düşük harcama hızı',
        description: `Seçili dönem günlük ortalaması, 30,4375 günlük aya uyarlandığında ${formatReportCurrency(monthlyEquivalent)} / ay karşılığı veriyor. Bu, raporlanan tarihsel ortalamanızdan ${formatReportCurrency(Math.abs(difference))} (%${Math.abs(percentageDiff).toFixed(0)}) düşük; nedenini veya tasarrufu tek başına kanıtlamaz.`,
        value: formatReportCurrency(Math.abs(difference)),
        percentage: Math.abs(percentageDiff),
        icon: 'CheckCircle',
        color: 'blue',
        actionable: false
      });
    }
  }

  // 7. Unusual Transactions (very large transactions)
  let unusualCount = 0;
  let largestTransaction = 0;
  let largestPayee = '';

  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      const amt = Math.abs(tx.amount) / 1000;
      if (dailyAvg > 0 && amt > dailyAvg * 3) {
        unusualCount++;
      }
      if (amt > largestTransaction) {
        largestTransaction = amt;
        largestPayee = tx.payee_name || 'Bilinmeyen';
      }
    });
  });

  if (unusualCount > 0) {
    insights.push({
      id: 'unusual_transactions',
      type: 'unusual_transaction',
      severity: 'warning',
      title: `${unusualCount} Olağandışı İşlem`,
      description: `Seçili dönem günlük harcama ortalamasının 3 katını aşan ${unusualCount} işlem var. En büyük: ${largestPayee} - ${formatReportCurrency(largestTransaction)}. Bu eşik yalnızca inceleme işaretidir.`,
      value: formatReportCurrency(largestTransaction),
      icon: 'AlertCircle',
      color: 'yellow',
      actionable: true,
      action: 'Büyük işlemleri gözden geçirin'
    });
  }

  // 8. Measured category concentration; no assumed reduction or savings amount.
  if (sortedCategories.length >= 3 && categoryTotal > 0) {
    const topThree = sortedCategories.slice(0, 3);
    const topThreeTotal = topThree.reduce((sum, cat) => sum + Math.max(0, cat.totalAmount), 0);
    const topThreeShare = (topThreeTotal / categoryTotal) * 100;
    insights.push({
      id: 'spending_concentration',
      type: 'spending_concentration',
      severity: 'info',
      title: 'Harcamalarınızın yoğunlaştığı kategoriler',
      description: `En yüksek üç kategori (${topThree.map((category) => category.categoryName).join(', ')}) seçili dönem kategori harcamasının %${topThreeShare.toFixed(0)}'ini oluşturuyor. Bu oran yalnızca dağılımı gösterir; tasarruf potansiyelini ölçmez.`,
      value: `%${topThreeShare.toFixed(1)}`,
      percentage: topThreeShare,
      icon: 'PieChart',
      color: 'blue',
      actionable: true,
      action: 'Bu kategorilerdeki işlemleri ve bütçe hedeflerini gözden geçirin',
    });
  }

  // Sort insights by severity (critical > warning > info > success)
  const severityOrder = { critical: 0, warning: 1, info: 2, success: 3 };
  insights.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return insights.slice(0, 6); // Return top 6 insights
};

// Helper to get icon component name for rendering
export const getInsightIconName = (iconString: string): string => {
  return iconString;
};

// Helper to get color classes for styling
export const getInsightColorClasses = (color: string) => {
  const colorMap: Record<string, { bg: string; text: string; border: string }> = {
    blue: {
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-200 dark:border-blue-800'
    },
    green: {
      bg: 'bg-green-50 dark:bg-green-900/20',
      text: 'text-green-600 dark:text-green-400',
      border: 'border-green-200 dark:border-green-800'
    },
    orange: {
      bg: 'bg-orange-50 dark:bg-orange-900/20',
      text: 'text-orange-600 dark:text-orange-400',
      border: 'border-orange-200 dark:border-orange-800'
    },
    red: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      text: 'text-red-600 dark:text-red-400',
      border: 'border-red-200 dark:border-red-800'
    },
    yellow: {
      bg: 'bg-yellow-50 dark:bg-yellow-900/20',
      text: 'text-yellow-600 dark:text-yellow-400',
      border: 'border-yellow-200 dark:border-yellow-800'
    },
    teal: {
      bg: 'bg-teal-50 dark:bg-teal-900/20',
      text: 'text-teal-600 dark:text-teal-400',
      border: 'border-teal-200 dark:border-teal-800'
    }
  };

  return colorMap[color] || colorMap.blue;
};
