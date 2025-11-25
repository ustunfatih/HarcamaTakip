
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';

interface PieChartSectionProps {
  categories: CategorySpending[];
}

const COLORS = ['#FCD34D', '#10B981', '#EC4899', '#3B82F6', '#8B5CF6', '#F97316'];

export const PieChartSection: React.FC<PieChartSectionProps> = ({ categories }) => {
  // Take top 5 and group others
  const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const topCategories = sorted.slice(0, 5);
  const otherCategories = sorted.slice(5);
  
  const otherTotal = otherCategories.reduce((sum, c) => sum + c.totalAmount, 0);
  
  const chartData = [...topCategories.map(c => ({
    name: c.categoryName,
    value: c.totalAmount
  }))];

  if (otherTotal > 0) {
    chartData.push({ name: 'Diğer', value: otherTotal });
  }

  // Custom label renderer to show percentage inside the slice
  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    // Only show label if the slice is larger than 5% to avoid clutter
    if (percent < 0.05) return null;

    const RADIAN = Math.PI / 180;
    // Position the label in the center of the slice width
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
        className="text-[11px] sm:text-sm font-bold drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.6)] pointer-events-none"
      >
        %{`${(percent * 100).toFixed(0)}`}
      </text>
    );
  };

  return (
    <div className="bg-white/65 backdrop-blur-xl border border-white/50 rounded-2xl p-6 text-slate-800 shadow-xl shadow-slate-200/50 mb-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-24 h-24 bg-blue-400/10 rounded-full blur-2xl -ml-10 -mt-10"></div>
      
      <div className="text-xs font-bold uppercase tracking-wider opacity-50 mb-4 relative z-10">Kategori Dağılımı</div>
      
      <div className="flex flex-col sm:flex-row items-center relative z-10">
        {/* Chart */}
        <div className="w-48 h-48 sm:w-56 sm:h-56 flex-shrink-0 mb-6 sm:mb-0 drop-shadow-xl">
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
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="sm:ml-8 flex-1 w-full">
           <ul className="space-y-2">
             {chartData.map((entry, index) => (
               <li key={index} className="flex justify-between items-center py-2 border-b border-black/5 last:border-0 text-sm sm:text-base group hover:bg-white/30 rounded-lg px-2 transition-colors">
                 <div className="flex items-center min-w-0 pr-2">
                   <span 
                      className="w-3 h-3 rounded-full mr-3 flex-shrink-0 shadow-sm" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                   ></span>
                   <span className="truncate font-semibold text-slate-700 text-xs sm:text-sm">{entry.name}</span>
                 </div>
                 <span className="font-bold flex-shrink-0 text-slate-900 tabular-nums text-sm sm:text-base">{formatCurrency(entry.value)}</span>
               </li>
             ))}
           </ul>
        </div>
      </div>
    </div>
  );
};
