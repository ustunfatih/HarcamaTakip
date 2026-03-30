import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Sparkles } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

interface SpendingTrendCardProps {
  reportData: ReportData;
}

const buildSparkline = (values: number[], width = 140, height = 48) => {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
};

export const SpendingTrendCard: React.FC<SpendingTrendCardProps> = ({ reportData }) => {
  const trend = useMemo(() => {
    const data = reportData.comparisonData || [];
    if (data.length === 0) return null;

    const last = data[data.length - 1];
    const current = last?.current ?? 0;
    const previous = last?.previous ?? 0;
    const delta = current - previous;
    const percent = previous > 0 ? (delta / previous) * 100 : 0;

    const trendEntries = Object.entries(reportData.categoryTrends || {});
    const increase = trendEntries
      .map(([name, t]) => ({ name, change: t.changePercentage, previous: t.previousAmount }))
      .filter((t) => t.change > 6)
      .sort((a, b) => b.change - a.change)[0];

    const decrease = trendEntries
      .map(([name, t]) => ({ name, change: t.changePercentage, previous: t.previousAmount }))
      .filter((t) => t.change < -6)
      .sort((a, b) => a.change - b.change)[0];

    const sparkValues = data
      .map((point) => point.current)
      .filter((value): value is number => typeof value === 'number' && !Number.isNaN(value));

    return {
      current,
      previous,
      delta,
      percent,
      sparkline: sparkValues,
      increase,
      decrease,
    };
  }, [reportData]);

  if (!trend) return null;

  const isUp = trend.delta >= 0;
  const badgeClasses = isUp
    ? 'bg-rose-100/70 text-rose-600 border-rose-200/60 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/50'
    : 'bg-emerald-100/70 text-emerald-700 border-emerald-200/60 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50';
  const badgeIcon = isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />;
  const sparklinePoints = buildSparkline(trend.sparkline);

  return (
    <div className="fintech-card p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl bg-[color:var(--neo-cyan)]/20" />
      <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full blur-3xl bg-[color:var(--neo-magenta)]/15" />

      <div className="relative flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="text-hig-caption2 font-black uppercase tracking-[0.25em] text-gray-400">HARCAMA TRENDİ</div>
          <div className="mt-2 text-lg sm:text-2xl font-black text-[#191919] dark:text-white font-financial">
            {formatCurrency(trend.current)}
          </div>
          <div className="text-hig-caption2 font-semibold text-gray-500 dark:text-gray-400 mt-1">
            Önceki dönem: <span className="font-financial">{formatCurrency(trend.previous)}</span>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-3 py-2 rounded-full border text-[12px] font-black ${badgeClasses}`}>
          {badgeIcon}
          <span>{trend.percent >= 0 ? '+' : ''}{trend.percent.toFixed(0)}%</span>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)] lg:items-end">
        <div className="flex-1">
          {sparklinePoints ? (
            <svg viewBox="0 0 140 48" className="h-16 w-full overflow-visible">
              <polyline
                points={sparklinePoints}
                fill="none"
                stroke="var(--neo-blue)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <div className="text-hig-caption2 text-gray-400">Trend verisi yeterli değil.</div>
          )}
        </div>
        <div className="space-y-2 text-left lg:text-right">
          {trend.increase && (
            <div>
              <div className="text-hig-caption2 uppercase tracking-widest text-gray-400">En hızlı artış</div>
              <div className="text-[12px] font-black text-[#191919] dark:text-white">
                {trend.increase.name}
              </div>
            </div>
          )}
          {trend.decrease && (
            <div>
              <div className="text-hig-caption2 uppercase tracking-widest text-gray-400">En hızlı düşüş</div>
              <div className="text-[12px] font-black text-[#191919] dark:text-white">
                {trend.decrease.name}
              </div>
            </div>
          )}
          {!trend.increase && !trend.decrease && (
            <div className="flex items-center gap-2 text-hig-caption2 text-gray-400">
              <Sparkles size={12} /> Dengeli trend
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SpendingTrendCard;
