import React, { memo, useCallback, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { useReducedMotion } from '../hooks/useAccessibility';
import { LazyRender } from './ui';

// Neo-Glass Bold Palette
export const PIE_COLORS = [
  '#2F6BFF', // Neo Blue
  '#20D9FF', // Neo Cyan
  '#7CFF6B', // Neo Lime
  '#FFB547', // Neo Amber
  '#FF6B6B', // Neo Coral
  '#FF5AB6', // Neo Magenta
  '#1E1B4B', // Deep Indigo (anchor)
  '#0F172A'  // Ink
];

interface PieChartSectionProps {
  categories: CategorySpending[];
  onCategoryClick?: (categoryName: string, categoryId: string) => void;
  chartColors?: string[];
}

const PieChartSectionInner: React.FC<PieChartSectionProps> = ({ categories, onCategoryClick, chartColors }) => {
  const colors = chartColors && chartColors.length > 0 ? chartColors : PIE_COLORS;
  const prefersReducedMotion = useReducedMotion();
  const total = useMemo(
    () => (categories?.reduce((sum, category) => sum + category.totalAmount, 0) || 0),
    [categories]
  );

  const sorted = useMemo(
    () => [...(categories || [])].sort((a, b) => b.totalAmount - a.totalAmount),
    [categories]
  );

  // Show top categories and group rest into "Diğer"
  const chartData = useMemo(() => {
    if (total <= 0) return [];

    const topCategories = sorted.slice(0, 5).map((category) => ({
      name: category.categoryName,
      value: category.totalAmount,
      percentage: ((category.totalAmount / total) * 100).toFixed(1),
      categoryId: category.categoryId
    }));

    const otherTotal = sorted.slice(5).reduce((sum, category) => sum + category.totalAmount, 0);
    if (otherTotal > 0) {
      topCategories.push({
        name: 'DİĞER',
        value: otherTotal,
        percentage: ((otherTotal / total) * 100).toFixed(1),
        categoryId: 'other'
      });
    }

    return topCategories;
  }, [sorted, total]);

  const handleCategoryClick = useCallback((categoryName: string, categoryId: string) => {
    if (onCategoryClick) {
      onCategoryClick(categoryName, categoryId);
    }
  }, [onCategoryClick]);

  return (
    <div className="fintech-card p-4 sm:p-6 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 shadow-sm">
      <div className="flex justify-between items-center mb-6 px-1">
        <h3 className="text-[17px] font-black tracking-tight text-[#191919] dark:text-white uppercase font-display">HARCAMA DAĞILIMI</h3>
      </div>

      <div className="flex flex-col items-center">
        {/* Donut Chart Container */}
        <div className="relative w-full h-48 sm:h-64 -mt-4">
          <LazyRender minHeight={192} fillParent>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                  cornerRadius={10}
                  startAngle={90}
                  endAngle={450}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={600}
                  onClick={(_, index) => {
                    const entry = chartData[index];
                    if (entry) {
                      handleCategoryClick(entry.name, entry.categoryId);
                    }
                  }}
                  style={{ cursor: onCategoryClick ? 'pointer' : 'default' }}
                >
                  {chartData.map((_, i) => (
                    <Cell
                      key={`cell-${i}`}
                      fill={colors[i % colors.length]}
                      className="hover:opacity-80 transition-opacity outline-none"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </LazyRender>

          {/* Center Text (Revolut Style) */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-base sm:text-xl font-black tracking-tighter text-[#191919] dark:text-white font-financial leading-none">
              {formatCurrency(total).split(',')[0]}
            </span>
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-1 text-center leading-tight">
              TOPLAM<br/>HARCAMA
            </span>
          </div>
        </div>

        {/* Legend List (Clickable) */}
        <div className="w-full space-y-2 mt-2">
          {chartData.map((e, i) => (
            <div
              key={i}
              onClick={() => handleCategoryClick(e.name, e.categoryId)}
              className={`flex justify-between items-center py-2.5 px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all group ${onCategoryClick ? 'cursor-pointer active:scale-[0.98]' : ''}`}
            >
              <div className="flex items-center min-w-0 flex-1">
                <div
                  className="w-3 h-3 rounded-full mr-4 shrink-0 transition-transform group-hover:scale-125"
                  style={{ backgroundColor: colors[i % colors.length] }}
                ></div>
                <span className="text-[14px] font-black text-[#191919] dark:text-white uppercase truncate tracking-tight">{e.name}</span>
              </div>
              <div className="flex items-center gap-4 shrink-0 pl-3">
                <span className="min-w-[4.2rem] text-right text-[14px] font-black text-gray-400 tabular-nums">%{e.percentage}</span>
                <span className="text-[14px] font-black text-[#191919] dark:text-white tabular-nums hidden sm:inline-block font-financial">
                  {formatCurrency(e.value)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PieChartSection = memo(PieChartSectionInner);

export default PieChartSection;
