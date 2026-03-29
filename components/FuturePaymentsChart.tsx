import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { FuturePaymentMonth, FutureCategoryBreakdown } from '../types';
import { formatCurrency } from '../utils';
import { ChevronDown, ChevronUp, RefreshCw, Calendar } from 'lucide-react';
import { getAdaptiveTextColorForBackground } from '../utils/ui/adaptiveSurface';
import { useReducedMotion } from '../hooks/useAccessibility';
import { LazyRender } from './ui';

interface FuturePaymentsChartProps { monthlyData: FuturePaymentMonth[]; onMonthSelect?: (month: FuturePaymentMonth | null) => void; selectedMonth?: FuturePaymentMonth | null; }

const COLORS = ['#007AFF', '#FF9500', '#34C759', '#FF3B30', '#AF52DE', '#5856D6', '#FF2D55', '#00C7BE', '#FFD60A', '#8E8E93'];

type CategoryColorMap = Record<string, string>;
type NormalizedFutureCategory = FutureCategoryBreakdown & { amount: number };
type NormalizedFuturePaymentMonth = FuturePaymentMonth & { categories: NormalizedFutureCategory[] };

export const FuturePaymentsChart: React.FC<FuturePaymentsChartProps> = ({ monthlyData, onMonthSelect, selectedMonth }) => {
  const prefersReducedMotion = useReducedMotion();
  const normalizedMonths = useMemo<NormalizedFuturePaymentMonth[]>(
    () => monthlyData.map(m => ({
      ...m,
      // Ensure category amounts are always positive for consistent chart + tooltip rendering
      categories: m.categories.map(c => ({ ...c, amount: Math.abs(c.amount) })),
    })),
    [monthlyData]
  );

  const allCats = useMemo(
    () => Array.from(new Set(normalizedMonths.flatMap(m => m.categories.map(c => c.categoryName)))),
    [normalizedMonths]
  );

  const cColorMap = useMemo<CategoryColorMap>(
    () => {
      const colorMap: CategoryColorMap = {};
      allCats.forEach((categoryName, index) => {
        colorMap[categoryName] = COLORS[index % COLORS.length];
      });
      return colorMap;
    },
    [allCats]
  );

  const chartData = useMemo(
    () =>
      normalizedMonths.map((month) => {
        const categoryAmounts: Record<string, number> = {};
        month.categories.forEach((category) => {
          categoryAmounts[category.categoryName] = category.amount;
        });

        return {
          month: month.month,
          label: month.label,
          total: month.total,
          _original: month,
          ...categoryAmounts,
        };
      }),
    [normalizedMonths]
  );

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: { _original: NormalizedFuturePaymentMonth } }> }) => {
    if (!active || !payload?.length) return null;
    const m = payload[0].payload._original as NormalizedFuturePaymentMonth;
    return (
      <div
        className="p-3 rounded-xl shadow-xl border min-w-[180px]"
        style={{
          background: 'var(--glass-tooltip-bg)',
          color: 'var(--glass-tooltip-text)',
          borderColor: 'var(--glass-tooltip-border)',
          boxShadow: 'var(--glass-shadow-md)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)'
        }}
      >
        <div className="text-[13px] font-bold mb-2">{m.label}</div>
        <div className="space-y-1">
          {m.categories.slice(0, 5).map(c => (
            <div key={c.categoryId} className="flex justify-between text-hig-caption2">
              <div className="flex items-center gap-1.5 text-hig-caption2 font-medium" style={{ color: 'var(--glass-tooltip-subtle)' }}>
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cColorMap[c.categoryName] }} />
                {c.categoryName}
              </div>
              <span className="font-financial">{formatCurrency(c.amount)}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 pt-2 flex justify-between font-bold text-[13px]" style={{ borderTop: '1px solid var(--glass-tooltip-border)' }}>
          <span>Toplam</span>
          <span className="font-financial">{formatCurrency(m.total)}</span>
        </div>
      </div>
    );
  };

  const getBarColor = (val: number, max: number) => {
    const perc = (val / max) * 100;
    if (perc < 30) return '#FFEDD5'; // Light Orange
    if (perc < 60) return '#FDB577'; // Medium Orange
    return '#EA580C'; // Deep Orange
  };

  const maxTotal = useMemo(() => Math.max(...normalizedMonths.map(m => m.total), 1), [normalizedMonths]);

  const handleChartClick = (state: any) => {
    const activeIndex = state?.activeTooltipIndex;
    if (typeof activeIndex !== 'number') {
      onMonthSelect?.(null);
      return;
    }
    onMonthSelect?.(normalizedMonths[activeIndex] ?? null);
  };

  if (!monthlyData.length) return (
    <div
      className="p-12 text-center rounded-[24px] border shadow-md"
      style={{
        background: 'var(--glass-bg-light)',
        color: 'var(--glass-tooltip-text)',
        borderColor: 'var(--glass-tooltip-border)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)'
      }}
    >
      <Calendar className="mx-auto text-gray-300 mb-2" size={32} />
      <p className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">ÖDENECEK İŞLEM BULUNAMADI</p>
    </div>
  );

  /* Custom tick renderer for two-line axis labels */
  const CustomXAxisTick = ({ x, y, payload }: any) => {
    const parts = payload.value.split(' ');
    const month = parts[0] || '';
    const year = parts[1] || '';
    return (
      <g transform={`translate(${x},${y})`}>
        <text x={0} y={0} dy={12} textAnchor="middle" fontSize={10} fontWeight={900} fill="#9CA3AF">
          {month}
        </text>
        <text x={0} y={0} dy={22} textAnchor="middle" fontSize={10} fontWeight={700} fill="#D1D5DB">
          {year}
        </text>
      </g>
    );
  };

  return (
    <div className="p-4 space-y-6">
      <div className="h-52">
        <LazyRender minHeight={208} fillParent>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} onClick={handleChartClick} margin={{ left: 10, right: 10, top: 10, bottom: 0 }}>
              <XAxis dataKey="label" tick={<CustomXAxisTick />} height={50} axisLine={false} tickLine={false} interval={0} />

              <YAxis hide />

              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'var(--glass-border-subtle-light, rgba(0,0,0,0.04))' }}
              />
              <Bar
                dataKey="total"
                radius={[20, 20, 20, 20]}
                barSize={24}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={600}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.total, maxTotal)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </LazyRender>
      </div>
    </div>
  );
};

export const MonthDetail: React.FC<{ month: FuturePaymentMonth; categoryColorMap: any; onClose: () => void }> = ({ month, onClose }) => {
  return (
    <div className="fintech-card overflow-hidden animate-spring-in bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-2xl">
      <div className="p-6 bg-orange-600 text-white flex justify-between items-center">
        <div>
          <div className="text-hig-caption2 font-black uppercase opacity-60 tracking-[0.2em] mb-0.5">AY DETAYLARI</div>
          <div className="text-xl font-black uppercase tracking-tight">{month.label}</div>
        </div>
        <div className="text-right">
          <div className="text-hig-caption2 font-black uppercase opacity-60 tracking-[0.2em] mb-0.5">TOPLAM</div>
          <div className="text-xl font-black tracking-tight font-financial">{formatCurrency(month.total)}</div>
        </div>
      </div>

      <div className="p-4 max-h-[min(400px,60vh)] overflow-y-auto space-y-2 no-scrollbar">
        {month.categories.map((c, i) => (
          <div key={c.categoryId} className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 flex justify-between items-center transition-all">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: COLORS[i % COLORS.length],
                  color: getAdaptiveTextColorForBackground(COLORS[i % COLORS.length]),
                }}
              >
                <span className="text-hig-caption2 font-black">{c.categoryName.charAt(0)}</span>
              </div>
              <div className="text-[13px] font-black text-[#191919] dark:text-white uppercase truncate max-w-[150px] tracking-tight">{c.categoryName}</div>
            </div>
            <div className="text-[14px] font-black font-financial">{formatCurrency(c.amount)}</div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-gray-50 dark:bg-zinc-800/50">
        <button onClick={onClose} className="w-full py-4 bg-[#191919] dark:bg-white text-white dark:text-[#191919] rounded-2xl font-black text-xs uppercase tracking-widest active:scale-[0.98] transition-all">PENCEREYİ KAPAT</button>
      </div>
    </div>
  );
};
export default FuturePaymentsChart;
