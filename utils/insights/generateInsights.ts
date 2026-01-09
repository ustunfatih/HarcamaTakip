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
  | 'savings_opportunity';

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

export const generateInsights = (reportData: ReportData): Insight[] => {
  const insights: Insight[] = [];

  if (!reportData || !reportData.categories || reportData.categories.length === 0) {
    return insights;
  }

  const { categories, totalSpent, startDate, endDate, categoryTrends, recurringItems, historicalMonthlyAverage } = reportData;

  // Calculate date range
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const dailyAvg = totalSpent / days;

  // Sort categories by spending
  const sortedCategories = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);

  // 1. Top Spending Category Insight
  if (sortedCategories.length > 0) {
    const topCat = sortedCategories[0];
    const topPercentage = (topCat.totalAmount / totalSpent) * 100;

    if (topPercentage > 40) {
      insights.push({
        id: 'top_category_dominant',
        type: 'top_category',
        severity: 'warning',
        title: `${topCat.categoryName} Ağırlıklı`,
        description: `Harcamalarınızın %${topPercentage.toFixed(0)}'i ${topCat.categoryName} kategorisinde. Bu dengeyi gözden geçirmek isteyebilirsiniz.`,
        value: formatCurrency(topCat.totalAmount),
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
        description: `${topCat.categoryName} kategorisinde toplam ${formatCurrency(topCat.totalAmount)} harcadınız (%${topPercentage.toFixed(0)}).`,
        value: formatCurrency(topCat.totalAmount),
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
      if (!tx.date) return;
      const parts = tx.date.split('-').map(Number);
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        const day = d.getDay();
        const amt = Math.abs(-tx.amount / 1000);
        if (day === 0 || day === 6) weekendSpend += amt;
        else weekdaySpend += amt;
      }
    });
  });

  const weekendRatio = weekendSpend / totalSpent;
  if (weekendRatio > 0.45) {
    insights.push({
      id: 'weekend_heavy',
      type: 'weekend_pattern',
      severity: 'warning',
      title: 'Hafta Sonu Yoğunluğu',
      description: `Harcamalarınızın %${(weekendRatio * 100).toFixed(0)}'ı hafta sonları gerçekleşmiş. Hafta içi ${formatCurrency(weekdaySpend)}, hafta sonu ${formatCurrency(weekendSpend)} harcadınız.`,
      percentage: weekendRatio * 100,
      icon: 'Flame',
      color: 'red',
      actionable: true,
      action: 'Hafta sonu harcamalarını azaltın'
    });
  } else if (weekendRatio < 0.25 && weekdaySpend > 0) {
    insights.push({
      id: 'weekday_heavy',
      type: 'weekend_pattern',
      severity: 'info',
      title: 'Hafta İçi Aktif',
      description: `Harcamalarınızın %${((1 - weekendRatio) * 100).toFixed(0)}'ı hafta içinde. Hafta sonları daha tutumlusunuz.`,
      percentage: (1 - weekendRatio) * 100,
      icon: 'Calendar',
      color: 'green',
      actionable: false
    });
  }

  // 3. Daily Average Insight
  if (dailyAvg < 200) {
    insights.push({
      id: 'low_daily_average',
      type: 'daily_average',
      severity: 'success',
      title: 'Tutumlu Dönem',
      description: `Günlük ortalama ${formatCurrency(dailyAvg)} ile oldukça kontrollü harcama yaptınız. Harika gidiyorsunuz!`,
      value: formatCurrency(dailyAvg),
      icon: 'Award',
      color: 'green',
      actionable: false
    });
  } else if (dailyAvg > 500) {
    insights.push({
      id: 'high_daily_average',
      type: 'daily_average',
      severity: 'warning',
      title: 'Yüksek Günlük Ortalama',
      description: `Günlük ortalama ${formatCurrency(dailyAvg)}. Bu dönem normalden fazla harcama yaptınız.`,
      value: formatCurrency(dailyAvg),
      icon: 'TrendingUp',
      color: 'orange',
      actionable: true,
      action: 'Günlük harcamaları azaltmayı deneyin'
    });
  }

  // 4. Category Trends (if available)
  if (categoryTrends) {
    const significantIncreases = Object.entries(categoryTrends)
      .filter(([_, trend]) => trend.changePercentage > 50 && trend.previousAmount > 100)
      .sort((a, b) => b[1].changePercentage - a[1].changePercentage)
      .slice(0, 1);

    if (significantIncreases.length > 0) {
      const [categoryName, trend] = significantIncreases[0];
      insights.push({
        id: 'category_spike',
        type: 'category_spike',
        severity: 'warning',
        title: `${categoryName} Artışı`,
        description: `${categoryName} harcamanız geçen döneme göre %${trend.changePercentage.toFixed(0)} arttı. Önceki dönem: ${formatCurrency(trend.previousAmount)}`,
        percentage: trend.changePercentage,
        icon: 'TrendingUp',
        color: 'orange',
        actionable: true,
        action: 'Bu kategori için bütçe belirleyin',
        category: categoryName
      });
    }

    const significantDecreases = Object.entries(categoryTrends)
      .filter(([_, trend]) => trend.changePercentage < -30 && trend.previousAmount > 100)
      .sort((a, b) => a[1].changePercentage - b[1].changePercentage)
      .slice(0, 1);

    if (significantDecreases.length > 0) {
      const [categoryName, trend] = significantDecreases[0];
      insights.push({
        id: 'category_decrease',
        type: 'spending_trend',
        severity: 'success',
        title: `${categoryName} Azalışı`,
        description: `${categoryName} harcamanız geçen döneme göre %${Math.abs(trend.changePercentage).toFixed(0)} azaldı. Harika tasarruf!`,
        percentage: Math.abs(trend.changePercentage),
        icon: 'TrendingDown',
        color: 'green',
        actionable: false,
        category: categoryName
      });
    }
  }

  // 5. Recurring Charges Insight
  if (recurringItems && recurringItems.length > 0) {
    const totalRecurring = recurringItems.reduce((sum, item) => sum + item.averageAmount, 0);
    const recurringPercentage = (totalRecurring / totalSpent) * 100;

    insights.push({
      id: 'recurring_charges',
      type: 'recurring_charges',
      severity: 'info',
      title: `${recurringItems.length} Düzenli Ödeme`,
      description: `Toplam ${formatCurrency(totalRecurring)} tutarında ${recurringItems.length} adet düzenli ödemeniz var (harcamanızın %${recurringPercentage.toFixed(0)}'ı).`,
      value: formatCurrency(totalRecurring),
      percentage: recurringPercentage,
      icon: 'Repeat',
      color: 'purple',
      actionable: true,
      action: 'Düzenli ödemeleri gözden geçirin'
    });
  }

  // 6. Budget Pacing (if historical average available)
  if (historicalMonthlyAverage && historicalMonthlyAverage > 0) {
    const projectedMonthly = (totalSpent / days) * 30;
    const difference = projectedMonthly - historicalMonthlyAverage;
    const percentageDiff = (difference / historicalMonthlyAverage) * 100;

    if (percentageDiff > 20) {
      insights.push({
        id: 'budget_over_pace',
        type: 'budget_pacing',
        severity: 'critical',
        title: 'Bütçe Hedefinin Üzerinde',
        description: `Bu hızda devam ederseniz aylık ${formatCurrency(projectedMonthly)} harcayacaksınız. Ortalamanızdan ${formatCurrency(difference)} fazla (%${percentageDiff.toFixed(0)}).`,
        value: formatCurrency(difference),
        percentage: percentageDiff,
        icon: 'AlertTriangle',
        color: 'red',
        actionable: true,
        action: 'Harcamaları hemen kısın'
      });
    } else if (percentageDiff < -10) {
      insights.push({
        id: 'budget_under_pace',
        type: 'budget_pacing',
        severity: 'success',
        title: 'Bütçe Hedefinin Altında',
        description: `Bu ay ortalamanızdan ${formatCurrency(Math.abs(difference))} az harcıyorsunuz. Tasarruf yapıyorsunuz!`,
        value: formatCurrency(Math.abs(difference)),
        percentage: Math.abs(percentageDiff),
        icon: 'CheckCircle',
        color: 'green',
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
      const amt = Math.abs(-tx.amount / 1000);
      if (amt > dailyAvg * 3 && amt > 500) {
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
      description: `Günlük ortalamanızın 3 katından fazla ${unusualCount} işlem tespit edildi. En büyük: ${largestPayee} - ${formatCurrency(largestTransaction)}`,
      value: formatCurrency(largestTransaction),
      icon: 'AlertCircle',
      color: 'yellow',
      actionable: true,
      action: 'Büyük işlemleri gözden geçirin'
    });
  }

  // 8. Savings Opportunity
  if (sortedCategories.length >= 3) {
    const topThreeTotal = sortedCategories.slice(0, 3).reduce((sum, cat) => sum + cat.totalAmount, 0);
    const potentialSavings = topThreeTotal * 0.15; // Assume 15% reduction possible

    if (potentialSavings > 500) {
      insights.push({
        id: 'savings_opportunity',
        type: 'savings_opportunity',
        severity: 'info',
        title: 'Tasarruf Fırsatı',
        description: `En çok harcadığınız 3 kategoride %15 azaltma yaparsanız ${formatCurrency(potentialSavings)} tasarruf edebilirsiniz.`,
        value: formatCurrency(potentialSavings),
        icon: 'PiggyBank',
        color: 'blue',
        actionable: true,
        action: 'Tasarruf planı oluşturun'
      });
    }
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
    purple: {
      bg: 'bg-purple-50 dark:bg-purple-900/20',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-200 dark:border-purple-800'
    }
  };

  return colorMap[color] || colorMap.blue;
};
