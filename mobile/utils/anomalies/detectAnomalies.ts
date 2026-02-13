/**
 * Anomaly detection for spending patterns
 * Ported from /utils/anomalies/detectAnomalies.ts with React Native support
 */

import { ReportData, YNABTransaction } from '../../types/ynab';
import { formatCurrency } from '../index';

export type AnomalyType =
  | 'large_transaction'
  | 'spending_spike'
  | 'unusual_merchant'
  | 'duplicate_charge'
  | 'missing_recurring';

export type AnomalySeverity = 'low' | 'medium' | 'high' | 'critical';

export interface Anomaly {
  id: string;
  type: AnomalyType;
  severity: AnomalySeverity;
  title: string;
  description: string;
  amount?: number;
  transaction?: YNABTransaction;
  category?: string;
  merchant?: string;
  date?: string;
  actionable: boolean;
  action?: string;
}

export const detectAnomalies = (reportData: ReportData): Anomaly[] => {
  const anomalies: Anomaly[] = [];

  if (!reportData || !reportData.categories || reportData.categories.length === 0) {
    return anomalies;
  }

  const { categories, totalSpent, startDate, endDate, categoryTrends, recurringItems } = reportData;

  // Calculate baseline statistics
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const dailyAvg = totalSpent / days;

  // Category statistics for anomaly detection
  const categoryStats: Record<string, { mean: number; stdDev: number; transactions: number[] }> = {};

  categories.forEach(cat => {
    const amounts = cat.transactions.map(tx => Math.abs(-tx.amount / 1000));
    const mean = amounts.reduce((sum, amt) => sum + amt, 0) / amounts.length;
    const variance = amounts.reduce((sum, amt) => sum + Math.pow(amt - mean, 2), 0) / amounts.length;
    const stdDev = Math.sqrt(variance);

    categoryStats[cat.categoryName] = { mean, stdDev, transactions: amounts };
  });

  // 1. Detect Large Transactions (>3x daily average and >500)
  const largeTransactions: { tx: YNABTransaction; amt: number; catName: string }[] = [];

  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      const amt = Math.abs(-tx.amount / 1000);
      if (amt > dailyAvg * 3 && amt > 500) {
        largeTransactions.push({ tx, amt, catName: cat.categoryName });
      }
    });
  });

  largeTransactions
    .sort((a, b) => b.amt - a.amt)
    .slice(0, 3)
    .forEach((item, index) => {
      anomalies.push({
        id: `large_tx_${index}`,
        type: 'large_transaction',
        severity: item.amt > dailyAvg * 5 ? 'high' : 'medium',
        title: 'Olağandışı Büyük İşlem',
        description: `${item.tx.payee_name || 'Bilinmeyen'} - ${formatCurrency(item.amt)} tutarında işlem günlük ortalamanızın ${(item.amt / dailyAvg).toFixed(1)}x üzerinde.`,
        amount: item.amt,
        transaction: item.tx,
        merchant: item.tx.payee_name || 'Bilinmeyen',
        category: item.catName,
        date: item.tx.date,
        actionable: true,
        action: 'İşlemi inceleyin'
      });
    });

  // 2. Detect Spending Spikes in Categories
  if (categoryTrends) {
    Object.entries(categoryTrends).forEach(([categoryName, trend]) => {
      if (trend.changePercentage > 100 && trend.previousAmount > 200) {
        const category = categories.find(c => c.categoryName === categoryName);
        const severity: AnomalySeverity = trend.changePercentage > 200 ? 'high' : 'medium';

        anomalies.push({
          id: `spike_${categoryName}`,
          type: 'spending_spike',
          severity,
          title: `${categoryName} Harcama Patlaması`,
          description: `${categoryName} kategorisinde geçen döneme göre %${trend.changePercentage.toFixed(0)} artış var. Önceki: ${formatCurrency(trend.previousAmount)}, Şimdi: ${formatCurrency(category?.totalAmount || 0)}`,
          category: categoryName,
          amount: category?.totalAmount,
          actionable: true,
          action: 'Kategoriyi detaylı inceleyin'
        });
      }
    });
  }

  // 3. Detect Statistical Outliers (z-score > 2.5)
  categories.forEach(cat => {
    const stats = categoryStats[cat.categoryName];
    if (!stats || stats.stdDev === 0) return;

    cat.transactions?.forEach(tx => {
      const amt = Math.abs(-tx.amount / 1000);
      const zScore = (amt - stats.mean) / stats.stdDev;

      if (zScore > 2.5 && amt > 300) {
        anomalies.push({
          id: `outlier_${tx.id}`,
          type: 'unusual_merchant',
          severity: zScore > 3.5 ? 'high' : 'medium',
          title: 'İstatistiksel Sapma',
          description: `${tx.payee_name || 'Bilinmeyen'} - ${formatCurrency(amt)} bu kategori için normalin çok üzerinde (Z-score: ${zScore.toFixed(1)}).`,
          amount: amt,
          transaction: tx,
          merchant: tx.payee_name || 'Bilinmeyen',
          category: cat.categoryName,
          date: tx.date,
          actionable: true,
          action: 'İşlemi doğrulayın'
        });
      }
    });
  });

  // 4. Detect Potential Duplicates (already in reportData)
  if (reportData.potentialDuplicates && reportData.potentialDuplicates.length > 0) {
    reportData.potentialDuplicates.slice(0, 3).forEach((dup, index) => {
      anomalies.push({
        id: `duplicate_${index}`,
        type: 'duplicate_charge',
        severity: 'medium',
        title: 'Muhtemel Tekrar Eden İşlem',
        description: `${dup.payee} - ${formatCurrency(dup.amount)} tutarında ${dup.date} tarihinde birden fazla işlem tespit edildi.`,
        amount: dup.amount,
        merchant: dup.payee,
        date: dup.date,
        actionable: true,
        action: 'Tekrar eden işlemleri kontrol edin'
      });
    });
  }

  // 5. Detect Missing Recurring Payments
  if (recurringItems && recurringItems.length > 0) {
    const now = new Date();
    const daysSinceEnd = Math.ceil((now.getTime() - end.getTime()) / (1000 * 60 * 60 * 24));

    recurringItems.forEach(recurring => {
      const lastDate = new Date(recurring.lastDate);
      const daysSinceLast = Math.ceil((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      // If it's been more than 35 days since last payment (assuming monthly recurring)
      if (daysSinceLast > 35 && daysSinceLast < 60) {
        anomalies.push({
          id: `missing_recurring_${recurring.payee}`,
          type: 'missing_recurring',
          severity: 'low',
          title: 'Düzenli Ödeme Eksik Olabilir',
          description: `${recurring.payee} ödemesi normalden gecikmeli. Son ödeme: ${recurring.lastDate} (${daysSinceLast} gün önce). Ortalama tutar: ${formatCurrency(recurring.averageAmount)}`,
          amount: recurring.averageAmount,
          merchant: recurring.payee,
          date: recurring.lastDate,
          actionable: true,
          action: 'Ödemenin yapıldığını kontrol edin'
        });
      }
    });
  }

  // 6. Detect Unusual Spending Days (>2x daily average)
  const dailySpendingMap: Record<string, number> = {};

  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      if (!tx.date) return;
      const amt = Math.abs(-tx.amount / 1000);
      dailySpendingMap[tx.date] = (dailySpendingMap[tx.date] || 0) + amt;
    });
  });

  Object.entries(dailySpendingMap)
    .filter(([_, amt]) => amt > dailyAvg * 2 && amt > 1000)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .forEach(([date, amt], index) => {
      anomalies.push({
        id: `unusual_day_${index}`,
        type: 'spending_spike',
        severity: amt > dailyAvg * 3 ? 'high' : 'medium',
        title: 'Yoğun Harcama Günü',
        description: `${date} tarihinde ${formatCurrency(amt)} harcama yapıldı. Bu günlük ortalamanızın ${(amt / dailyAvg).toFixed(1)}x fazlası.`,
        amount: amt,
        date,
        actionable: false
      });
    });

  // Sort by severity (critical > high > medium > low)
  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  anomalies.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  // Return top 8 anomalies
  return anomalies.slice(0, 8);
};

/**
 * Get severity colors for React Native (hex values)
 * Replaces web's Tailwind classes
 */
export const getAnomalySeverityColor = (severity: AnomalySeverity) => {
  const colors = {
    critical: {
      bg: '#fee2e2',      // red-50 (light) / #7f1d1d (dark)
      text: '#dc2626',    // red-600 (light) / #f87171 (dark)
      border: '#fecaca'   // red-200 (light) / #991b1b (dark)
    },
    high: {
      bg: '#ffedd5',      // orange-50
      text: '#ea580c',    // orange-600
      border: '#fed7aa'   // orange-200
    },
    medium: {
      bg: '#fef3c7',      // yellow-50
      text: '#ca8a04',    // yellow-600
      border: '#fde68a'   // yellow-200
    },
    low: {
      bg: '#dbeafe',      // blue-50
      text: '#2563eb',    // blue-600
      border: '#bfdbfe'   // blue-200
    }
  };

  return colors[severity];
};
