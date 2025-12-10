import React, { useMemo } from 'react';
import {
  Bell,
  TrendingUp,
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

/**
 * SpendingAlerts - iOS Design System
 *
 * Design principles applied:
 * - iOS Color Palette: System red, orange, green, blue
 * - Fitts's Law: 44pt minimum touch targets
 * - Typography: 13px caption, 15px body, 17px headline
 * - Gestalt Proximity: Related alerts grouped together
 * - Hick's Law: Limited to 6 alerts max
 * - Liquid Glass: Translucent cards with backdrop blur
 */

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

// iOS Color System for alerts
const ALERT_STYLES = {
  danger: {
    bg: 'bg-[#FF3B30]/10 dark:bg-[#FF3B30]/15',
    border: 'border-[#FF3B30]/20 dark:border-[#FF3B30]/20',
    icon: 'bg-[#FF3B30]/15 text-[#FF3B30]',
    title: 'text-[#FF3B30]',
    accent: '#FF3B30',
  },
  warning: {
    bg: 'bg-[#FF9500]/10 dark:bg-[#FF9500]/15',
    border: 'border-[#FF9500]/20 dark:border-[#FF9500]/20',
    icon: 'bg-[#FF9500]/15 text-[#FF9500]',
    title: 'text-[#FF9500]',
    accent: '#FF9500',
  },
  success: {
    bg: 'bg-[#34C759]/10 dark:bg-[#34C759]/15',
    border: 'border-[#34C759]/20 dark:border-[#34C759]/20',
    icon: 'bg-[#34C759]/15 text-[#34C759]',
    title: 'text-[#34C759]',
    accent: '#34C759',
  },
  info: {
    bg: 'bg-[#007AFF]/10 dark:bg-[#007AFF]/15',
    border: 'border-[#007AFF]/20 dark:border-[#007AFF]/20',
    icon: 'bg-[#007AFF]/15 text-[#007AFF]',
    title: 'text-[#007AFF]',
    accent: '#007AFF',
  },
};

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
    const largeThreshold = avgTransactionSize * 3;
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
    const dailySpending: Record<string, number> = {};
    allTransactions.forEach(t => {
      dailySpending[t.date] = (dailySpending[t.date] || 0) + (-t.amount / 1000);
    });

    const dailyValues = Object.entries(dailySpending)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const spikeDays = dailyValues.filter(d => d.amount > dailyAverage * 2);

    if (spikeDays.length > 0) {
      const highestSpike = spikeDays.reduce((max, d) => d.amount > max.amount ? d : max);
      alertList.push({
        id: 'spending-spike',
        type: 'danger',
        icon: TrendingUp,
        title: `${spikeDays.length} Gün Yüksek Harcama`,
        description: `En yoğun: ${new Date(highestSpike.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} - ${formatCurrency(highestSpike.amount)}`,
        value: `+${Math.round((highestSpike.amount / dailyAverage - 1) * 100)}%`,
        data: { spikeDays, type: 'spike' },
        priority: 2,
      });
    }

    // ============================================
    // 3. UNUSUAL CATEGORY SPENDING
    // ============================================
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

    const potentialRecurring = Object.entries(merchantCounts)
      .filter(([_, data]) => {
        if (data.count < 3) return false;
        const avg = data.amounts.reduce((a, b) => a + b, 0) / data.amounts.length;
        const variance = data.amounts.reduce((sum, a) => sum + Math.pow(a - avg, 2), 0) / data.amounts.length;
        const stdDev = Math.sqrt(variance);
        return (stdDev / avg) < 0.3;
      })
      .map(([name, data]) => ({ name, ...data }));

    if (potentialRecurring.length > 0) {
      alertList.push({
        id: 'recurring-detected',
        type: 'success',
        icon: Repeat,
        title: `${potentialRecurring.length} Düzenli Harcama`,
        description: potentialRecurring.slice(0, 2).map(r => r.name).join(', ') +
          (potentialRecurring.length > 2 ? ` +${potentialRecurring.length - 2}` : ''),
        value: formatCurrency(potentialRecurring.reduce((sum, r) =>
          sum + r.amounts.reduce((a, b) => a + b, 0), 0)),
        data: { recurring: potentialRecurring, type: 'recurring' },
        priority: 4,
      });
    }

    // ============================================
    // 5. NEW MERCHANT ALERT
    // ============================================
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

    allTransactions.forEach(t => {
      const dayOfWeek = new Date(t.date).getDay();
      const amount = -t.amount / 1000;
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendSpending += amount;
      } else {
        weekdaySpending += amount;
      }
    });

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
          value: `${formatCurrency(pace)}/gün`,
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
        title: 'Harika Kontrol!',
        description: `${lowSpendingDays} gün düşük harcama ile geçirdiniz`,
        value: `%${Math.round((lowSpendingDays / daysDiff) * 100)}`,
        data: { lowSpendingDays, type: 'control' },
        priority: 7,
      });
    }

    return alertList.sort((a, b) => a.priority - b.priority);
  }, [reportData]);

  if (alerts.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      {/* Section Header - iOS style */}
      <div className="flex items-center gap-2 mb-3 px-1">
        <Bell className="w-4 h-4 text-[#FF9500]" />
        <h2 className="text-[13px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
          Uyarılar & Bildirimler
        </h2>
        <span className="text-[11px] font-bold bg-[#FF9500]/15 text-[#FF9500] px-2 py-0.5 rounded-full">
          {alerts.length}
        </span>
      </div>

      {/* Alerts Grid - Miller's Law: max 6 items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {alerts.slice(0, 6).map((alert) => {
          const styles = ALERT_STYLES[alert.type];
          const Icon = alert.icon;

          return (
            <div
              key={alert.id}
              onClick={() => onAlertClick?.(alert.id, alert.data)}
              className={`${styles.bg} border ${styles.border} rounded-2xl p-4 cursor-pointer active:scale-[0.98] transition-all duration-200 group relative overflow-hidden min-h-[80px]`}
            >
              {/* Subtle accent glow */}
              <div
                className="absolute top-0 right-0 w-20 h-20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none opacity-30"
                style={{ backgroundColor: styles.accent }}
              />

              <div className="flex items-start gap-3 relative z-10">
                {/* Icon - 40pt container */}
                <div className={`${styles.icon} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    {/* Title - 15px semibold */}
                    <h3 className={`text-[15px] font-semibold ${styles.title} leading-tight`}>
                      {alert.title}
                    </h3>
                    {/* Value badge */}
                    {alert.value && (
                      <span className={`text-[12px] font-bold ${styles.title} whitespace-nowrap bg-white/50 dark:bg-white/10 px-2 py-0.5 rounded-md`}>
                        {alert.value}
                      </span>
                    )}
                  </div>
                  {/* Description - 13px */}
                  <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] mt-1 line-clamp-2 leading-snug">
                    {alert.description}
                  </p>
                </div>

                {/* Chevron - shows on hover */}
                <ChevronRight className="w-4 h-4 text-[#AEAEB2] dark:text-[#636366] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
