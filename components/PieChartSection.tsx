import React, { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { MousePointer2 } from 'lucide-react';

interface PieChartSectionProps {
  categories: CategorySpending[];
  onCategoryClick?: (category: CategorySpending) => void;
}

const COLORS = ['#FCD34D', '#10B981', '#EC4899', '#3B82F6', '#8B5CF6', '#F97316'];

// Active shape renderer for hover effect
const renderActiveShape = (props: any) => {
  const {
    cx, cy, innerRadius, outerRadius, startAngle, endAngle,
    fill, payload, percent, value
  } = props;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 4}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.25))' }}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 12}
        outerRadius={outerRadius + 14}
        fill={fill}
      />
      {/* Center text */}
      <text x={cx} y={cy - 8} textAnchor="middle" fill="#888" className="text-[10px] font-bold">
        {payload.name}
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" fill="#333" className="text-sm font-bold dark:fill-white">
        {formatCurrency(value)}
      </text>
      <text x={cx} y={cy + 26} textAnchor="middle" fill="#888" className="text-[10px]">
        {`${(percent * 100).toFixed(1)}%`}
      </text>
    </g>
  );
};

export const PieChartSection: React.FC<PieChartSectionProps> = ({ categories, onCategoryClick }) => {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  // Take top 5 and group others
  const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const topCategories = sorted.slice(0, 5);
  const otherCategories = sorted.slice(5);

  const otherTotal = otherCategories.reduce((sum, c) => sum + c.totalAmount, 0);

  const chartData = [...topCategories.map(c => ({
    name: c.categoryName,
    value: c.totalAmount,
    category: c, // Keep reference to original category
  }))];

  if (otherTotal > 0) {
    // Create a combined "Other" category
    const otherCategory: CategorySpending = {
      categoryId: 'other',
      categoryName: 'Diğer',
      totalAmount: otherTotal,
      transactions: otherCategories.flatMap(c => c.transactions),
      color: COLORS[5],
    };
    chartData.push({ name: 'Diğer', value: otherTotal, category: otherCategory });
  }

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }: any) => {
    if (percent < 0.05 || activeIndex === index) return null;

    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        className="text-[11px] sm:text-sm font-bold drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.8)] pointer-events-none"
      >
        %{`${(percent * 100).toFixed(0)}`}
      </text>
    );
  };

  const handlePieClick = (data: any, index: number) => {
    if (onCategoryClick && chartData[index]?.category) {
      onCategoryClick(chartData[index].category);
    }
  };

  const handleLegendClick = (index: number) => {
    if (onCategoryClick && chartData[index]?.category) {
      onCategoryClick(chartData[index].category);
    }
  };

  return (
    <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 text-slate-800 dark:text-white shadow-xl shadow-slate-200/50 dark:shadow-black/50 mb-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-24 h-24 bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-2xl -ml-10 -mt-10"></div>

      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="text-xs font-bold uppercase tracking-wider opacity-50">Kategori Dağılımı</div>
        {onCategoryClick && (
          <div className="flex items-center gap-1 text-[10px] text-blue-500 dark:text-blue-400">
            <MousePointer2 className="w-3 h-3" />
            <span>Detay için tıklayın</span>
          </div>
        )}
      </div>

      {/* Responsive layout: column on mobile, row on desktop */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-center lg:gap-12 items-center relative z-10">
        {/* Chart */}
        <div className="w-48 h-48 sm:w-56 sm:h-56 lg:w-72 lg:h-72 flex-shrink-0 mb-6 lg:mb-0 drop-shadow-xl">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
                stroke="none"
                cornerRadius={6}
                label={renderCustomizedLabel}
                labelLine={false}
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(undefined)}
                onClick={handlePieClick}
                style={{ cursor: onCategoryClick ? 'pointer' : 'default' }}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex-1 w-full lg:max-w-md">
           <ul className="space-y-2">
             {chartData.map((entry, index) => (
               <li
                 key={index}
                 onClick={() => handleLegendClick(index)}
                 onMouseEnter={() => setActiveIndex(index)}
                 onMouseLeave={() => setActiveIndex(undefined)}
                 className={`flex justify-between items-center py-2 border-b border-black/5 dark:border-white/5 last:border-0 text-sm sm:text-base group rounded-lg px-2 transition-all ${
                   onCategoryClick ? 'cursor-pointer hover:bg-white/50 dark:hover:bg-white/10 hover:scale-[1.02]' : 'hover:bg-white/30 dark:hover:bg-white/5'
                 } ${activeIndex === index ? 'bg-white/50 dark:bg-white/10 scale-[1.02]' : ''}`}
               >
                 <div className="flex items-center min-w-0 pr-2">
                   <span
                      className={`w-3 h-3 rounded-full mr-3 flex-shrink-0 shadow-sm transition-transform ${activeIndex === index ? 'scale-125' : ''}`}
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                   ></span>
                   <span className="truncate font-semibold text-slate-700 dark:text-zinc-200 text-xs sm:text-sm">{entry.name}</span>
                 </div>
                 <div className="flex items-center gap-2">
                   <span className="font-bold flex-shrink-0 text-slate-900 dark:text-white tabular-nums text-sm sm:text-base">{formatCurrency(entry.value)}</span>
                   {onCategoryClick && (
                     <span className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                   )}
                 </div>
               </li>
             ))}
           </ul>
        </div>
      </div>
    </div>
  );
};
