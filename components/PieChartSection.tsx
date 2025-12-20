import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';

// Premium Fintech Palette (Vibrant and Professional)
const COLORS = [
  '#0075FF', // Revolut Blue
  '#5E5CE6', // Indigo
  '#FFD60A', // Yellow
  '#32D7CD', // Teal
  '#FF375F', // Rose
  '#BF5AF2', // Purple
  '#FF9F0A', // Orange
  '#8E8E93'  // Neutral Gray
];

interface PieChartSectionProps {
  categories: CategorySpending[];
  onCategoryClick?: (categoryName: string, categoryId: string) => void;
}

export const PieChartSection: React.FC<PieChartSectionProps> = ({ categories, onCategoryClick }) => {
  const total = categories?.reduce((s, c) => s + c.totalAmount, 0) || 0;
  const sorted = [...(categories || [])].sort((a, b) => b.totalAmount - a.totalAmount);

  // Show top categories and group rest into "Diğer"
  const chartData = total > 0 ? sorted.slice(0, 5).map(c => ({
    name: c.categoryName,
    value: c.totalAmount,
    percentage: ((c.totalAmount / total) * 100).toFixed(1),
    categoryId: c.categoryId
  })) : [];

  const otherTotal = total > 0 ? sorted.slice(5).reduce((s, c) => s + c.totalAmount, 0) : 0;
  if (otherTotal > 0 && total > 0) {
    chartData.push({
      name: 'DİĞER',
      value: otherTotal,
      percentage: ((otherTotal / total) * 100).toFixed(1),
      categoryId: 'other'
    });
  }

  const handleCategoryClick = (categoryName: string, categoryId: string) => {
    if (onCategoryClick) {
      onCategoryClick(categoryName, categoryId);
    }
  };

  return (
    <div className="fintech-card p-6 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 shadow-sm">
      <div className="flex justify-between items-center mb-6 px-1">
        <h3 className="text-[17px] font-black tracking-tight text-[#191919] dark:text-white uppercase">HARCAMA DAĞILIMI</h3>
      </div>

      <div className="flex flex-col items-center">
        {/* Donut Chart Container */}
        <div className="relative w-full h-64 -mt-4">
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
                onClick={(data) => handleCategoryClick(data.name, data.categoryId)}
                style={{ cursor: onCategoryClick ? 'pointer' : 'default' }}
              >
                {chartData.map((_, i) => (
                  <Cell
                    key={`cell-${i}`}
                    fill={COLORS[i % COLORS.length]}
                    className="hover:opacity-80 transition-opacity outline-none"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Center Text (Revolut Style) */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xl font-black tracking-tighter text-[#191919] dark:text-white">
              {formatCurrency(total).split(',')[0]}
            </span>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">TOPLAM HARCAMA</span>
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
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                ></div>
                <span className="text-[14px] font-black text-[#191919] dark:text-white uppercase truncate tracking-tight">{e.name}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-[14px] font-black text-gray-400 tabular-nums">%{e.percentage}</span>
                <span className="text-[14px] font-black text-[#191919] dark:text-white tabular-nums hidden sm:inline-block">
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

export default PieChartSection;