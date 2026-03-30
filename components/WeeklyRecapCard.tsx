import React, { useMemo } from 'react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { CalendarDays, TrendingUp, TrendingDown, Sparkles } from 'lucide-react';

interface WeeklyRecapCardProps {
  reportData: ReportData;
}

export const WeeklyRecapCard: React.FC<WeeklyRecapCardProps> = ({ reportData }) => {
  const recap = useMemo(() => {
    const data = reportData.comparisonData || [];
    if (data.length < 2) return null;

    const lastIndex = data.length - 1;
    const weekStartIndex = Math.max(0, lastIndex - 7);
    const daysWindow = Math.max(1, Math.min(7, lastIndex - weekStartIndex));
    const currentLast = data[lastIndex]?.current ?? 0;
    const currentWeekStart = data[weekStartIndex]?.current ?? 0;
    const previousLast = data[lastIndex]?.previous ?? 0;
    const previousWeekStart = data[weekStartIndex]?.previous ?? 0;

    const currentWeekSpend = Math.max(0, currentLast - currentWeekStart);
    const previousWeekSpend = Math.max(0, previousLast - previousWeekStart);
    const delta = currentWeekSpend - previousWeekSpend;
    const percent = previousWeekSpend > 0 ? (delta / previousWeekSpend) * 100 : 0;

    const dayStats = reportData.dayOfWeekStats || [];
    const maxDayIndex = dayStats.length === 7 ? dayStats.reduce((maxIndex, value, idx, arr) => (value > arr[maxIndex] ? idx : maxIndex), 0) : null;
    const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const topDay = maxDayIndex !== null ? dayNames[maxDayIndex] : null;

    return {
      currentWeekSpend,
      delta,
      percent,
      topDay,
      daysWindow,
    };
  }, [reportData]);

  if (!recap) return null;

  const isUp = recap.delta >= 0;

  return (
    <div className="fintech-card p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl bg-[color:var(--neo-amber)]/20" />
      <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full blur-3xl bg-[color:var(--neo-cyan)]/20" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-hig-caption2 font-black uppercase tracking-[0.25em] text-gray-400">
            <CalendarDays size={12} /> SON 7 GÜN
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-black text-[#191919] dark:text-white font-financial">
            {formatCurrency(recap.currentWeekSpend)}
          </div>
          <div className="text-hig-caption2 font-semibold text-gray-500 dark:text-gray-400 mt-1">
            Günlük ortalama <span className="font-financial">{formatCurrency(recap.currentWeekSpend / recap.daysWindow)}</span>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-3 py-2 rounded-full border text-hig-caption2 font-black ${isUp ? 'bg-rose-100/70 text-rose-600 border-rose-200/60 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/50' : 'bg-emerald-100/70 text-emerald-700 border-emerald-200/60 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50'}`}>
          {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          {recap.percent >= 0 ? '+' : ''}{recap.percent.toFixed(0)}%
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-hig-caption2 text-gray-500 dark:text-gray-400">
        {recap.topDay ? (
          <span>En yoğun gün: <span className="font-semibold text-[#191919] dark:text-white">{recap.topDay}</span></span>
        ) : (
          <span>Günlük dağılım verisi sınırlı.</span>
        )}
        <span className="flex items-center gap-1">
          <Sparkles size={12} /> Haftalık özet
        </span>
      </div>
    </div>
  );
};

export default WeeklyRecapCard;
