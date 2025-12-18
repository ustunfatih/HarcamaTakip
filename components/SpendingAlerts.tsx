import React, { useMemo } from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, Target, Zap, Info, CheckCircle, AlertCircle } from 'lucide-react';
import { ReportData, ComparisonDataPoint } from '../types';
import { formatCurrency } from '../utils';

interface SpendingAlertsProps {
  reportData: ReportData;
}

type AlertType = 'warning' | 'success' | 'info' | 'danger';

interface Alert {
  id: string;
  type: AlertType;
  title: string;
  message: string;
  icon: React.ElementType;
  value?: string;
}

export const SpendingAlerts: React.FC<SpendingAlertsProps> = ({ reportData }) => {
  const { totalSpent, categories, comparisonData, startDate, endDate } = reportData;

  const alerts = useMemo(() => {
    const alertsList: Alert[] = [];

    // Calculate current period stats
    const startDateObj = new Date(startDate);
    const endDateObj = new Date(endDate);
    const today = new Date();
    const totalDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const daysPassed = Math.max(1, Math.ceil((today.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)));
    const effectiveDays = Math.min(daysPassed, totalDays);
    const dailyAverage = totalSpent / effectiveDays;

    // Comparison with previous period
    if (comparisonData && comparisonData.length > 0) {
      const lastDataPoint = comparisonData[comparisonData.length - 1];
      const currentTotal = lastDataPoint?.current || 0;
      const previousTotal = lastDataPoint?.previous || 0;

      if (previousTotal > 0) {
        const percentChange = ((currentTotal - previousTotal) / previousTotal) * 100;

        if (percentChange > 20) {
          alertsList.push({
            id: 'spending_increase',
            type: 'danger',
            title: 'Harcama Artışı',
            message: `Geçen döneme göre %${Math.abs(percentChange).toFixed(0)} daha fazla harcadınız`,
            icon: TrendingUp,
            value: `+${formatCurrency(currentTotal - previousTotal)}`,
          });
        } else if (percentChange < -10) {
          alertsList.push({
            id: 'spending_decrease',
            type: 'success',
            title: 'Tasarruf',
            message: `Geçen döneme göre %${Math.abs(percentChange).toFixed(0)} daha az harcadınız`,
            icon: TrendingDown,
            value: formatCurrency(Math.abs(currentTotal - previousTotal)),
          });
        }
      }
    }

    // Top category dominance
    if (categories.length > 0) {
      const topCategory = categories[0];
      const topCategoryPercentage = (topCategory.totalAmount / totalSpent) * 100;

      if (topCategoryPercentage > 40) {
        alertsList.push({
          id: 'category_dominance',
          type: 'warning',
          title: 'Kategori Yoğunluğu',
          message: `"${topCategory.categoryName}" harcamalarınızın %${topCategoryPercentage.toFixed(0)}'ini oluşturuyor`,
          icon: Target,
          value: formatCurrency(topCategory.totalAmount),
        });
      }
    }

    // Daily spending pace
    const projectedMonthlySpend = dailyAverage * 30;
    if (projectedMonthlySpend > 50000) {
      alertsList.push({
        id: 'high_pace',
        type: 'info',
        title: 'Harcama Hızı',
        message: `Bu hızla aylık ${formatCurrency(projectedMonthlySpend)} harcama öngörülüyor`,
        icon: Zap,
      });
    }

    // If no alerts, add a positive message
    if (alertsList.length === 0) {
      alertsList.push({
        id: 'all_good',
        type: 'success',
        title: 'Her Şey Yolunda',
        message: 'Harcamalarınız normal görünüyor',
        icon: CheckCircle,
      });
    }

    return alertsList;
    // Check for Duplicates
    if (reportData.potentialDuplicates && reportData.potentialDuplicates.length > 0) {
      alertsList.push({
        id: 'duplicates_detected',
        type: 'danger',
        title: 'Mükerrer İşlem Şüphesi',
        message: `${reportData.potentialDuplicates.length} işlem mükerrer olabilir. Kontrol etmeniz önerilir.`,
        icon: AlertCircle,
        value: formatCurrency(reportData.potentialDuplicates.reduce((sum, item) => sum + item.amount, 0))
      });
    }

    return alertsList;
  }, [reportData]);

  const getAlertStyles = (type: AlertType) => {
    const styles = {
      warning: {
        bg: 'bg-ios-orange/10 dark:bg-ios-orange/20',
        border: 'border-ios-orange/20',
        icon: 'bg-ios-orange/20 text-ios-orange',
        title: 'text-ios-orange',
      },
      success: {
        bg: 'bg-ios-green/10 dark:bg-ios-green/20',
        border: 'border-ios-green/20',
        icon: 'bg-ios-green/20 text-ios-green',
        title: 'text-ios-green',
      },
      info: {
        bg: 'bg-ios-blue/10 dark:bg-ios-blue/20',
        border: 'border-ios-blue/20',
        icon: 'bg-ios-blue/20 text-ios-blue',
        title: 'text-ios-blue',
      },
      danger: {
        bg: 'bg-ios-red/10 dark:bg-ios-red/20',
        border: 'border-ios-red/20',
        icon: 'bg-ios-red/20 text-ios-red',
        title: 'text-ios-red',
      },
    };
    return styles[type];
  };

  return (
    <div className="space-y-3">
      {alerts.map((alert) => {
        const styles = getAlertStyles(alert.type);
        const IconComponent = alert.icon;

        return (
          <div
            key={alert.id}
            className={`${styles.bg} border ${styles.border} rounded-2xl p-4 transition-all hover:scale-[1.01]`}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div className={`${styles.icon} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0`}>
                <IconComponent className="w-5 h-5" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className={`text-[15px] font-semibold ${styles.title}`}>
                    {alert.title}
                  </h4>
                  {alert.value && (
                    <span className={`text-[15px] font-bold ${styles.title}`}>
                      {alert.value}
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                  {alert.message}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SpendingAlerts;
