import React, { useMemo } from 'react';
import { FuturePaymentMonth, FutureCategoryBreakdown } from '../types';
import { formatCurrency } from '../utils';
import { RefreshCw, Calendar } from 'lucide-react';
import { getAdaptiveTextColorForBackground } from '../utils/ui/adaptiveSurface';
import { useReducedMotion } from '../hooks/useAccessibility';
import { LazyRender } from './ui';

interface FuturePaymentsChartProps {
  monthlyData: FuturePaymentMonth[];
  onMonthSelect?: (month: FuturePaymentMonth | null) => void;
  selectedMonth?: FuturePaymentMonth | null;
}

const COLORS = ['#007AFF', '#FF9500', '#34C759', '#FF3B30', '#AF52DE', '#5856D6', '#FF2D55', '#00C7BE', '#FFD60A', '#8E8E93'];

const getBarColor = (perc: number, selected: boolean): string => {
  if (selected) return '#C2410C';
  if (perc < 25) return 'rgba(249,115,22,0.18)';
  if (perc < 50) return 'rgba(249,115,22,0.42)';
  if (perc < 75) return 'rgba(249,115,22,0.70)';
  return 'rgba(249,115,22,0.95)';
};

const abbreviate = (amount: number): string => {
  if (amount >= 1_000_000) return `₺${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `₺${(amount / 1_000).toFixed(1)}K`;
  return `₺${Math.round(amount)}`;
};

export const FuturePaymentsChart: React.FC<FuturePaymentsChartProps> = ({
  monthlyData,
  onMonthSelect,
  selectedMonth,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const normalizedMonths = useMemo(
    () =>
      monthlyData.map(m => ({
        ...m,
        categories: m.categories.map(c => ({ ...c, amount: Math.abs(c.amount) })),
      })),
    [monthlyData]
  );

  const maxTotal = useMemo(
    () => Math.max(...normalizedMonths.map(m => m.total), 1),
    [normalizedMonths]
  );

  const handleSelect = (month: FuturePaymentMonth) => {
    onMonthSelect?.(selectedMonth?.month === month.month ? null : month);
  };

  if (!monthlyData.length) {
    return (
      <div
        className="p-12 text-center rounded-[24px] border"
        style={{
          background: 'var(--glass-bg-light)',
          color: 'var(--glass-tooltip-text)',
          borderColor: 'var(--glass-tooltip-border)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        }}
      >
        <Calendar className="mx-auto text-gray-300 mb-2" size={32} />
        <p className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">
          ÖDENECEK İŞLEM BULUNAMADI
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 pt-6 space-y-4">
      <LazyRender minHeight={192} fillParent>
        {/* Bar chart */}
        <div className="flex items-end gap-2 h-36 px-1 overflow-x-auto no-scrollbar">
          {normalizedMonths.map(month => {
            const perc = (month.total / maxTotal) * 100;
            const isSelected = selectedMonth?.month === month.month;
            const [monthName, year] = month.label.split(' ');

            return (
              <button
                key={month.month}
                onClick={() => handleSelect(month)}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${month.label}: ${formatCurrency(month.total)}`}
                className="flex-1 min-w-[44px] flex flex-col items-center group relative transition-all duration-300 focus:outline-none"
              >
                {/* Value label — visible on hover or selection */}
                <div
                  className={`absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap transition-opacity duration-300 pointer-events-none ${
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  <span className="text-hig-caption2 font-black text-orange-600 font-financial">
                    {abbreviate(month.total)}
                  </span>
                </div>

                {/* Bar */}
                <div className="w-full flex items-end justify-center h-28">
                  <div
                    className={[
                      'w-full max-w-[28px] rounded-full shadow-sm',
                      isSelected
                        ? 'ring-2 ring-orange-500 ring-offset-2 dark:ring-offset-zinc-900 scale-x-[1.15]'
                        : '',
                      prefersReducedMotion ? '' : 'transition-all duration-500',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      height: `${Math.max(perc, 8)}%`,
                      backgroundColor: getBarColor(perc, isSelected),
                    }}
                  />
                </div>

                {/* Month label */}
                <span
                  className={`text-[10px] font-black mt-2 uppercase leading-none transition-colors ${
                    isSelected ? 'text-orange-600' : 'text-gray-400'
                  }`}
                >
                  {monthName}
                </span>
                <span
                  className={`text-[9px] font-bold mt-0.5 leading-none transition-colors ${
                    isSelected ? 'text-orange-500' : 'text-gray-300 dark:text-gray-600'
                  }`}
                >
                  {year}
                </span>
              </button>
            );
          })}
        </div>
      </LazyRender>
    </div>
  );
};

export const MonthDetail: React.FC<{
  month: FuturePaymentMonth;
  categoryColorMap: Record<string, string>;
  onClose: () => void;
}> = ({ month, onClose }) => {
  return (
    <div className="fintech-card overflow-hidden animate-spring-in bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-2xl">
      <div className="p-6 bg-orange-600 text-white flex justify-between items-center">
        <div>
          <div className="text-hig-caption2 font-black uppercase opacity-60 tracking-[0.2em] mb-0.5">
            AY DETAYLARI
          </div>
          <div className="text-xl font-black uppercase tracking-tight">{month.label}</div>
        </div>
        <div className="text-right">
          <div className="text-hig-caption2 font-black uppercase opacity-60 tracking-[0.2em] mb-0.5">
            TOPLAM
          </div>
          <div className="text-xl font-black tracking-tight font-financial">
            {formatCurrency(month.total)}
          </div>
        </div>
      </div>

      <div className="p-4 max-h-[min(400px,60vh)] overflow-y-auto space-y-2 no-scrollbar">
        {month.categories.map((c, i) => (
          <div
            key={c.categoryId}
            className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 flex justify-between items-center transition-all"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{
                  backgroundColor: COLORS[i % COLORS.length],
                  color: getAdaptiveTextColorForBackground(COLORS[i % COLORS.length]),
                }}
              >
                <span className="text-hig-caption2 font-black">{c.categoryName.charAt(0)}</span>
              </div>
              <div className="text-[13px] font-black text-[#191919] dark:text-white uppercase truncate max-w-[150px] tracking-tight">
                {c.categoryName}
              </div>
            </div>
            <div className="text-[14px] font-black font-financial">{formatCurrency(c.amount)}</div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-gray-50 dark:bg-zinc-800/50">
        <button
          onClick={onClose}
          className="w-full py-4 bg-[#191919] dark:bg-white text-white dark:text-[#191919] rounded-2xl font-black text-xs uppercase tracking-widest active:scale-[0.98] transition-all"
        >
          PENCEREYİ KAPAT
        </button>
      </div>
    </div>
  );
};

export default FuturePaymentsChart;
