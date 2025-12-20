import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { CATEGORY_CHART_COLORS } from './CategoryCard';

export const PieChartSection: React.FC<{ categories: CategorySpending[] }> = ({ categories }) => {
  const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const data = sorted.slice(0, 5).map(c => ({ name: c.categoryName, value: c.totalAmount }));
  const otherTotal = sorted.slice(5).reduce((s, c) => s + c.totalAmount, 0);
  if (otherTotal > 0) data.push({ name: 'DİĞER', value: otherTotal });

  return (
    <div className="fintech-card p-6">
      <div className="flex flex-col items-center">
        <div className="w-full h-56 -mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
                stroke="none"
                cornerRadius={8}
              >
                {data.map((_, i) => <Cell key={i} fill={CATEGORY_CHART_COLORS[i % CATEGORY_CHART_COLORS.length]} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="w-full space-y-1 mt-2">
          <div className="flex items-center gap-2 mb-4 text-gray-400">
            <span className="text-[10px] font-black uppercase tracking-widest">KATEGORİ DAĞILIMI</span>
          </div>
          {data.map((e, i) => (
            <div key={i} className="flex justify-between items-center py-2 px-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
              <div className="flex items-center min-w-0">
                <span className="w-2.5 h-2.5 rounded-full mr-3 shrink-0" style={{ backgroundColor: CATEGORY_CHART_COLORS[i % CATEGORY_CHART_COLORS.length] }}></span>
                <span className="text-[13px] font-black text-[#191919] dark:text-white uppercase truncate">{e.name}</span>
              </div>
              <span className="text-[13px] font-black tabular-nums">{formatCurrency(e.value)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default PieChartSection;