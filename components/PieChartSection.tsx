import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';

interface PieChartSectionProps {
  categories: CategorySpending[];
}

const COLORS = ['#FCD34D', '#10B981', '#EC4899', '#007AFF', '#8B5CF6', '#F97316'];

export const PieChartSection: React.FC<PieChartSectionProps> = ({ categories }) => {
  const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const topCategories = sorted.slice(0, 5);
  const otherCategories = sorted.slice(5);
  const otherTotal = otherCategories.reduce((sum, c) => sum + c.totalAmount, 0);
  
  const chartData = [...topCategories.map(c => ({ name: c.categoryName, value: c.totalAmount }))];
  if (otherTotal > 0) {
    chartData.push({ name: 'Diğer', value: otherTotal });
  }

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null;
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" 
        className="text-[11px] sm:text-xs font-bold drop-shadow-md pointer-events-none font-sans"
      >
        %{`${(percent * 100).toFixed(0)}`}
      </text>
    );
  };

  return (
    <div className="glass-panel rounded-[16px] p-6 shadow-glass dark:shadow-glass-dark mb-4 relative overflow-hidden">
      {/* Decorative Blur */}
      <div className="absolute top-0 left-0 w-24 h-24 bg-dssPrimary/10 rounded-full blur-2xl -ml-10 -mt-10 pointer-events-none"></div>
      
      <div className="text-[13px] font-semibold text-dssSecondaryLabel uppercase tracking-wide mb-4 relative z-10">Kategori Dağılımı</div>
      
      <div className="flex flex-col items-center relative z-10">
        <div className="w-56 h-56 flex-shrink-0 mb-6 drop-shadow-xl">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData} cx="50%" cy="50%"
                innerRadius={55} outerRadius={85} paddingAngle={4}
                dataKey="value" stroke="none" cornerRadius={6}
                label={renderCustomizedLabel} labelLine={false}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="w-full">
           <ul className="space-y-0 divide-y divide-gray-200/50 dark:divide-white/10">
             {chartData.map((entry, index) => (
               <li key={index} className="flex justify-between items-center py-3 px-1 min-h-[44px]">
                 <div className="flex items-center min-w-0 pr-3">
                   <span 
                      className="w-3 h-3 rounded-full mr-3 flex-shrink-0 shadow-sm ring-1 ring-black/5 dark:ring-white/10" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                   ></span>
                   <span className="truncate font-medium text-dssLabel dark:text-white text-[15px]">{entry.name}</span>
                 </div>
                 <span className="font-semibold flex-shrink-0 text-dssLabel dark:text-white tabular-nums text-[15px]">
                    {formatCurrency(entry.value)}
                 </span>
               </li>
             ))}
           </ul>
        </div>
      </div>
    </div>
  );
};