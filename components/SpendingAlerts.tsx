import React, { useMemo } from 'react';
import {
  Bell,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Zap,
  Calendar,
  Repeat,
  ShoppingBag,
  Target,
  ChevronRight,
  Sparkles,
  Flame
} from 'lucide-react';
import { ReportData, YNABTransaction } from '../types';
import { formatCurrency } from '../utils';

interface SpendingAlertsProps {
  reportData: ReportData;
  onAlertClick?: (alertType: string, data: any) => void;
}

interface Alert {
  id: string;
  type: 'warning' | 'info' | 'success' | 'danger';
  icon: React.ElementType;
  title: string;
  description: string;
  value?: string;
  data?: any;
  priority: number;
}

export const SpendingAlerts: React.FC<SpendingAlertsProps> = ({ reportData, onAlertClick }) => {
  const alerts = useMemo(() => {
    const allTransactions = reportData.categories.flatMap(c => c.transactions);
    const alertList: Alert[] = [];

    // Calculate basic stats
    const startDate = new Date(reportData.startDate);
    const endDate = new Date(reportData.endDate);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const dailyAverage = reportData.totalSpent / daysDiff;
    const transactionCount = allTransactions.length;

    // Calculate average transaction size
    const avgTransactionSize = transactionCount > 0 ? reportData.totalSpent / transactionCount : 0;

    // ============================================
    // 1. LARGE TRANSACTION ALERTS
    // ============================================
    const largeThreshold = avgTransactionSize * 3; // 3x average is considered large
    const largeTransactions = allTransactions.filter(t => (-t.amount / 1000) > largeThreshold);

    if (largeTransactions.length > 0) {
      const largest = largeTransactions.reduce((max, t) =>
        (-t.amount / 1000) > (-max.amount / 1000) ? t : max
      );
      alertList.push({
        id: 'large-transactions',
        type: 'warning',
        icon: Zap,
        title: `${largeTransactions.length} Büyük İşlem Tespit Edildi`,
        description: `En büyüğü: ${largest.payee_name || 'Bilinmeyen'} - ${formatCurrency(-largest.amount / 1000)}`,
        value: formatCurrency(largeTransactions.reduce((sum, t) => sum + (-t.amount / 1000), 0)),
        data: { transactions: largeTransactions, type: 'large' },
        priority: 1,
      });
    }

    // ============================================
    // 2. SPENDING SPIKE DETECTION
    // ============================================
    // Group transactions by date
    const dailySpending: Record<string, number> = {};
    allTransactions.forEach(t => {
      dailySpending[t.date] = (dailySpending[t.date] || 0) + (-t.amount / 1000);
    });

    const dailyValues = Object.entries(dailySpending)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Find days with spending > 2x daily average
    const spikeDays = dailyValues.filter(d => d.amount > dailyAverage * 2);

    if (spikeDays.length > 0) {
      const highestSpike = spikeDays.reduce((max, d) => d.amount > max.amount ? d : max);
      alertList.push({
        id: 'spending-spike',
        type: 'danger',
        icon: TrendingUp,
        title: `${spikeDays.length} Gün Yüksek Harcama`,
        description: `En yoğun: ${new Date(highestSpike.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} - ${formatCurrency(highestSpike.amount)}`,
        value: `${Math.round((highestSpike.amount / dailyAverage) * 100)}% ortalamanın üstünde`,
        data: { spikeDays, type: 'spike' },
        priority: 2,
      });
    }

    // ============================================
    // 3. UNUSUAL CATEGORY SPENDING
    // ============================================
    // If a category is > 40% of total spending, flag it
    const topCategory = reportData.categories[0];
    if (topCategory && (topCategory.totalAmount / reportData.totalSpent) > 0.4) {
      alertList.push({
        id: 'category-concentration',
        type: 'info',
        icon: Target,
        title: `${topCategory.categoryName} Kategorisi Baskın`,
        description: `Toplam harcamanın %${Math.round((topCategory.totalAmount / reportData.totalSpent) * 100)}'ini oluşturuyor`,
        value: formatCurrency(topCategory.totalAmount),
        data: { category: topCategory, type: 'category' },
        priority: 3,
      });
    }

    // ============================================
    // 4. RECURRING TRANSACTION DETECTION
    // ============================================
    const merchantCounts: Record<string, { count: number; amounts: number[]; transactions: YNABTransaction[] }> = {};
    allTransactions.forEach(t => {
      const merchant = t.payee_name || 'Bilinmeyen';
      if (!merchantCounts[merchant]) {
        merchantCounts[merchant] = { count: 0, amounts: [], transactions: [] };
      }
      merchantCounts[merchant].count++;
      merchantCounts[merchant].amounts.push(-t.amount / 1000);
      merchantCounts[merchant].transactions.push(t);
    });

    // Find potential recurring (same merchant, 3+ times, similar amounts)
    const potentialRecurring = Object.entries(merchantCounts)
      .filter(([_, data]) => {
        if (data.count < 3) return false;
        const avg = data.amounts.reduce((a, b) => a + b, 0) / data.amounts.length;
        const variance = data.amounts.reduce((sum, a) => sum + Math.pow(a - avg, 2), 0) / data.amounts.length;
        const stdDev = Math.sqrt(variance);
        // Low variance relative to mean suggests recurring
        return (stdDev / avg) < 0.3;
      })
      .map(([name, data]) => ({ name, ...data }));

    if (potentialRecurring.length > 0) {
      alertList.push({
        id: 'recurring-detected',
        type: 'success',
        icon: Repeat,
        title: `${potentialRecurring.length} Düzenli Harcama Tespit Edildi`,
        description: potentialRecurring.slice(0, 2).map(r => r.name).join(', ') +
          (potentialRecurring.length > 2 ? ` ve ${potentialRecurring.length - 2} diğer` : ''),
        value: formatCurrency(potentialRecurring.reduce((sum, r) =>
          sum + r.amounts.reduce((a, b) => a + b, 0), 0)),
        data: { recurring: potentialRecurring, type: 'recurring' },
        priority: 4,
      });
    }

    // ============================================
    // 5. NEW MERCHANT ALERT
    // ============================================
    const uniqueMerchants = Object.keys(merchantCounts);
    const newMerchants = Object.entries(merchantCounts)
      .filter(([_, data]) => data.count === 1)
      .map(([name, data]) => ({ name, amount: data.amounts[0], transaction: data.transactions[0] }));

    if (newMerchants.length > 3) {
      alertList.push({
        id: 'new-merchants',
        type: 'info',
        icon: ShoppingBag,
        title: `${newMerchants.length} Yeni Satıcı`,
        description: `Bu dönemde ${newMerchants.length} yeni yerde harcama yaptınız`,
        value: formatCurrency(newMerchants.reduce((sum, m) => sum + m.amount, 0)),
        data: { merchants: newMerchants, type: 'newMerchant' },
        priority: 5,
      });
    }

    // ============================================
    // 6. WEEKEND VS WEEKDAY ANALYSIS
    // ============================================
    let weekdaySpending = 0;
    let weekendSpending = 0;
    let weekdayCount = 0;
    let weekendCount = 0;

    allTransactions.forEach(t => {
      const dayOfWeek = new Date(t.date).getDay();
      const amount = -t.amount / 1000;
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendSpending += amount;
        weekendCount++;
      } else {
        weekdaySpending += amount;
        weekdayCount++;
      }
    });

    // Calculate averages (5 weekdays vs 2 weekend days)
    const weekdayDays = Math.ceil(daysDiff * (5/7));
    const weekendDays = Math.ceil(daysDiff * (2/7));
    const weekdayDailyAvg = weekdayDays > 0 ? weekdaySpending / weekdayDays : 0;
    const weekendDailyAvg = weekendDays > 0 ? weekendSpending / weekendDays : 0;

    if (weekendDailyAvg > weekdayDailyAvg * 1.5) {
      alertList.push({
        id: 'weekend-spending',
        type: 'info',
        icon: Calendar,
        title: 'Hafta Sonu Harcamaları Yüksek',
        description: `Hafta sonu günlük ortalamanız hafta içinden %${Math.round(((weekendDailyAvg / weekdayDailyAvg) - 1) * 100)} daha fazla`,
        value: formatCurrency(weekendSpending),
        data: { weekendSpending, weekdaySpending, type: 'weekend' },
        priority: 6,
      });
    }

    // ============================================
    // 7. SPENDING PACE ALERT
    // ============================================
    const today = new Date();
    const daysElapsed = Math.ceil((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const expectedSpending = (reportData.totalSpent / daysElapsed) * daysDiff;

    if (daysElapsed < daysDiff && daysElapsed > 0) {
      const pace = reportData.totalSpent / daysElapsed;
      const projectedTotal = pace * daysDiff;
      const paceRatio = projectedTotal / reportData.totalSpent;

      if (paceRatio > 1.2) {
        alertList.push({
          id: 'spending-pace',
          type: 'warning',
          icon: Flame,
          title: 'Harcama Hızı Yüksek',
          description: `Bu hızla devam ederseniz ay sonunda ${formatCurrency(projectedTotal)} harcamış olacaksınız`,
          value: `Günlük: ${formatCurrency(pace)}`,
          data: { pace, projectedTotal, type: 'pace' },
          priority: 2,
        });
      }
    }

    // ============================================
    // 8. POSITIVE ALERT - SPENDING CONTROL
    // ============================================
    const lowSpendingDays = dailyValues.filter(d => d.amount < dailyAverage * 0.5).length;
    if (lowSpendingDays > daysDiff * 0.3) {
      alertList.push({
        id: 'good-control',
        type: 'success',
        icon: Sparkles,
        title: 'İyi Kontrol!',
        description: `${lowSpendingDays} gün düşük harcama ile geçirdiniz`,
        value: `Günlerin %${Math.round((lowSpendingDays / daysDiff) * 100)}'i`,
        data: { lowSpendingDays, type: 'control' },
        priority: 7,
      });
    }

    // Sort by priority
    return alertList.sort((a, b) => a.priority - b.priority);
  }, [reportData]);

  if (alerts.length === 0) {
    return null;
  }

  const getAlertStyles = (type: Alert['type']) => {
    switch (type) {
      case 'danger':
        return {
          bg: 'bg-red-50 dark:bg-red-900/20',
          border: 'border-red-200 dark:border-red-800/30',
          icon: 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400',
          title: 'text-red-800 dark:text-red-300',
          value: 'text-red-600 dark:text-red-400',
        };
      case 'warning':
        return {
          bg: 'bg-amber-50 dark:bg-amber-900/20',
          border: 'border-amber-200 dark:border-amber-800/30',
          icon: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400',
          title: 'text-amber-800 dark:text-amber-300',
          value: 'text-amber-600 dark:text-amber-400',
        };
      case 'success':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-900/20',
          border: 'border-emerald-200 dark:border-emerald-800/30',
          icon: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400',
          title: 'text-emerald-800 dark:text-emerald-300',
          value: 'text-emerald-600 dark:text-emerald-400',
        };
      default:
        return {
          bg: 'bg-blue-50 dark:bg-blue-900/20',
          border: 'border-blue-200 dark:border-blue-800/30',
          icon: 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400',
          title: 'text-blue-800 dark:text-blue-300',
          value: 'text-blue-600 dark:text-blue-400',
        };
    }
  };

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3 px-1">
        <Bell className="w-4 h-4 text-amber-500" />
        <h2 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
          Uyarılar & Bildirimler
        </h2>
        <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full">
          {alerts.length}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {alerts.slice(0, 6).map((alert) => {
          const styles = getAlertStyles(alert.type);
          const Icon = alert.icon;

          return (
            <div
              key={alert.id}
              onClick={() => onAlertClick?.(alert.id, alert.data)}
              className={`${styles.bg} ${styles.border} border rounded-xl p-4 cursor-pointer hover:scale-[1.01] transition-all group relative overflow-hidden`}
            >
              {/* Background decoration */}
              <div className="absolute top-0 right-0 w-20 h-20 bg-white/30 dark:bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />

              <div className="flex items-start gap-3 relative z-10">
                <div className={`${styles.icon} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`text-sm font-bold ${styles.title}`}>
                      {alert.title}
                    </h3>
                    {alert.value && (
                      <span className={`text-xs font-bold ${styles.value} whitespace-nowrap`}>
                        {alert.value}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 line-clamp-2">
                    {alert.description}
                  </p>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 dark:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
