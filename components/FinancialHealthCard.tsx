import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, CalendarDays } from 'lucide-react';
import { ReportData } from '../types';
import { AnimatedCounter } from './AnimatedCounter';

interface FinancialHealthCardProps {
  reportData: ReportData;
}

type HealthStatus = 'good' | 'warning' | 'over';

interface HealthMetrics {
  status: HealthStatus;
  budgetUsedPct: number;
  hasBudgetData: boolean;
  trendPct: number;
  hasTrendData: boolean;
  daysLeft: number;
}

function computeHealth(reportData: ReportData): HealthMetrics {
  // Budget utilization
  const totalBudgeted = reportData.budgetOverview?.totalBudgeted ?? 0;
  const hasBudgetData = totalBudgeted > 0;
  const budgetUsedPct = hasBudgetData ? (reportData.totalSpent / totalBudgeted) * 100 : 0;

  // Status based on utilization (or trend if no budget data)
  let status: HealthStatus = 'good';
  if (hasBudgetData) {
    if (budgetUsedPct > 100) status = 'over';
    else if (budgetUsedPct > 80) status = 'warning';
    else status = 'good';
  }

  // Trend vs previous period
  const compData = reportData.comparisonData;
  const hasTrendData = Boolean(compData && compData.length > 0 && compData[compData.length - 1].previous > 0);
  let trendPct = 0;
  if (hasTrendData && compData) {
    const last = compData[compData.length - 1];
    if (last.previous > 0) {
      trendPct = (((last.current ?? 0) - last.previous) / last.previous) * 100;
    }
    // If no budget data, derive status from trend
    if (!hasBudgetData) {
      if (trendPct > 20) status = 'over';
      else if (trendPct > 5) status = 'warning';
      else status = 'good';
    }
  }

  // Days left in period
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(reportData.endDate);
  end.setHours(0, 0, 0, 0);
  const daysLeft = Math.max(0, Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));

  return { status, budgetUsedPct, hasBudgetData, trendPct, hasTrendData, daysLeft };
}

const STATUS_CONFIG = {
  good: {
    bg: 'bg-[rgba(124,255,107,0.12)] dark:bg-[rgba(124,255,107,0.08)]',
    border: 'border-[rgba(124,255,107,0.3)] dark:border-[rgba(124,255,107,0.15)]',
    bar: 'bg-gradient-to-r from-[#4ade80] to-[#7CFF6B]',
    label: 'Finansal Durumunuz İyi',
    labelColor: 'text-[#22c55e]',
  },
  warning: {
    bg: 'bg-[rgba(255,181,71,0.12)] dark:bg-[rgba(255,181,71,0.08)]',
    border: 'border-[rgba(255,181,71,0.3)] dark:border-[rgba(255,181,71,0.15)]',
    bar: 'bg-gradient-to-r from-[#f59e0b] to-[#FFB547]',
    label: 'Bütçe Limitine Yaklaşıyorsunuz',
    labelColor: 'text-[#f59e0b]',
  },
  over: {
    bg: 'bg-[rgba(255,107,107,0.12)] dark:bg-[rgba(255,107,107,0.08)]',
    border: 'border-[rgba(255,107,107,0.3)] dark:border-[rgba(255,107,107,0.15)]',
    bar: 'bg-gradient-to-r from-[#ef4444] to-[#FF6B6B]',
    label: 'Bütçe Aşıldı',
    labelColor: 'text-[#ef4444]',
  },
};

export const FinancialHealthCard: React.FC<FinancialHealthCardProps> = ({ reportData }) => {
  const metrics = useMemo(() => computeHealth(reportData), [
    reportData.totalSpent,
    reportData.budgetOverview?.totalBudgeted,
    reportData.comparisonData,
    reportData.endDate,
  ]);

  const config = STATUS_CONFIG[metrics.status];
  const barWidth = Math.min(100, Math.max(0, metrics.hasBudgetData ? metrics.budgetUsedPct : 0));

  const TrendIcon = metrics.trendPct > 2 ? TrendingUp : metrics.trendPct < -2 ? TrendingDown : Minus;
  const trendColor = metrics.trendPct > 2 ? 'text-red-500' : metrics.trendPct < -2 ? 'text-green-500' : 'text-gray-400';

  return (
    <div
      className={`rounded-[24px] border ${config.bg} ${config.border} p-4 space-y-3 transition-all duration-500`}
      role="region"
      aria-label="Finansal sağlık özeti"
    >
      {/* Header row */}
      <div className="flex items-center justify-between">
        <span className={`text-hig-caption2 font-black uppercase tracking-widest ${config.labelColor}`}>
          {config.label}
        </span>
        {metrics.daysLeft > 0 && (
          <div className="flex items-center gap-1 text-gray-400 text-hig-caption2 font-semibold">
            <CalendarDays size={12} />
            <span>{metrics.daysLeft} gün kaldı</span>
          </div>
        )}
      </div>

      {/* Budget bar */}
      {metrics.hasBudgetData && (
        <div className="space-y-1">
          <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${config.bar}`}
              style={{ width: `${barWidth}%` }}
              role="progressbar"
              aria-valuenow={Math.round(metrics.budgetUsedPct)}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-gray-400">
            <span>
              <AnimatedCounter value={reportData.totalSpent} format="currency" duration={600} className="text-[10px] font-bold" />
              {' harcandı'}
            </span>
            <span>
              {'% '}
              <AnimatedCounter value={metrics.budgetUsedPct} format="decimal" duration={600} className="text-[10px] font-bold" />
              {' kullanıldı'}
            </span>
          </div>
        </div>
      )}

      {/* Trend badge */}
      {metrics.hasTrendData && (
        <div className="flex items-center gap-1.5">
          <TrendIcon size={13} className={trendColor} aria-hidden="true" />
          <span className={`text-hig-caption2 font-bold ${trendColor}`}>
            {metrics.trendPct > 0 ? '+' : ''}
            {metrics.trendPct.toFixed(1)}%
          </span>
          <span className="text-hig-caption2 text-gray-400 font-medium">
            önceki döneme göre
          </span>
        </div>
      )}
    </div>
  );
};

export default FinancialHealthCard;
