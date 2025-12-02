import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ComparisonDataPoint, ComparisonConfig } from '../types';
import { formatCurrency } from '../utils';

interface MonthComparisonChartProps {
  data: ComparisonDataPoint[];
  config?: ComparisonConfig;
  type?: 'daily' | 'monthly'; // Fallback
}

export const MonthComparisonChart: React.FC<MonthComparisonChartProps> = ({ data, config, type }) => {
  // Determine chart configuration
  const chartType = config?.type || type || 'daily';
  const title = config?.title || (chartType === 'daily' ? 'Aylık Kümülatif Karşılaştırma' : 'Yıllık Kümülatif Karşılaştırma');
  const subtitle = config?.subtitle || (chartType === 'daily' ? 'Bu Ay vs Geçen Ay' : 'Bu Yıl vs Geçen Yıl');
  const currentLabel = config?.currentLabel || (chartType === 'daily' ? 'Bu Ay' : 'Bu Yıl');
  const previousLabel = config?.previousLabel || (chartType === 'daily' ? 'Geçen Ay' : 'Geçen Yıl');

  // Logic to calculate difference correctly based on context
  // If we are looking at 'This Month' (daily), we should only compare up to TODAY's date
  // to avoid showing massive false savings at the start of a month.
  let currentTotal = 0;
  let prevTotal = 0;

  if (chartType === 'daily' && currentLabel === 'Bu Ay') {
    // Find the index corresponding to today's day number
    const todayDay = new Date().getDate();
    
    const todayData = data.find(d => d.index === todayDay);
    
    // If we found today's data, use it. Otherwise (e.g., today is 31st but Feb has 28), use last available.
    if (todayData) {
        currentTotal = todayData.current;
        prevTotal = todayData.previous;
    } else {
        // Fallback to last point if something is off
        const last = data[data.length - 1];
        currentTotal = last?.current || 0;
        prevTotal = last?.previous || 0;
    }
  } else {
    // For 'Prev Month', 'This Year', etc., we usually compare the total totals
    // OR if 'This Year', we might also want to compare 'Month to Date'.
    // For simplicity, let's use the last available data point which contains the cumulative total.
    const lastPoint = data[data.length - 1];
    currentTotal = lastPoint ? lastPoint.current : 0;
    prevTotal = lastPoint ? lastPoint.previous : 0;
  }
  
  const diff = currentTotal - prevTotal;
  const isLess = diff < 0;
  const diffAmount = Math.abs(diff);

  // Custom Dot Renderer for Today's Marker
  const renderTodayMarker = (props: any) => {
    const { cx, cy, payload } = props;
    const today = new Date().getDate();

    // Only render the marker if:
    // 1. It is a daily chart (monthly view)
    // 2. We are looking at "Bu Ay" (This Month)
    // 3. The data point index matches today's day number
    if (chartType === 'daily' && currentLabel === 'Bu Ay' && payload.index === today) {
       return (
         <g key="today-marker">
            {/* Pulsing Ring Animation */}
            <circle cx={cx} cy={cy} r={8} fill="#10B981" fillOpacity="0.3">
                 <animate attributeName="r" from="4" to="12" dur="2s" repeatCount="indefinite" />
                 <animate attributeName="opacity" from="0.6" to="0" dur="2s" repeatCount="indefinite" />
            </circle>
            {/* Solid Center Dot */}
            <circle cx={cx} cy={cy} r={3.5} fill="#ffffff" stroke="#10B981" strokeWidth={2} />
         </g>
       );
    }
    return <></>;
  };

  return (
    <div className="bg-white/65 dark:bg-zinc-900/50 backdrop-blur-xl border border-white/50 dark:border-white/5 rounded-2xl p-6 text-slate-800 dark:text-white shadow-xl shadow-slate-200/50 dark:shadow-black/50 mb-4 relative overflow-hidden">
      {/* Decorative Blob */}
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl -mr-10 -mt-10 ${isLess ? 'bg-emerald-400/10' : 'bg-red-400/10'}`}></div>
      
      <div className="flex justify-between items-end mb-6 relative z-10">
        <div>
            <div className="text-xs font-bold uppercase tracking-wider opacity-50 mb-1">{title}</div>
            <div className="flex items-baseline space-x-2">
                <span className="text-lg font-bold text-slate-700 dark:text-white">{subtitle}</span>
            </div>
        </div>
        <div className={`text-xs font-bold px-2 py-1 rounded-lg backdrop-blur-md border ${isLess ? 'bg-green-100/50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800' : 'bg-red-100/50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'}`}>
            {isLess 
                ? `▼ ${formatCurrency(diffAmount)} daha az harcama` 
                : `▲ ${formatCurrency(diffAmount)} daha fazla harcama`
            }
        </div>
      </div>

      <div className="h-48 w-full relative z-10">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorCurrent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} />
            <XAxis 
                dataKey="label" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#888' }} 
                interval={chartType === 'daily' ? 4 : 0} 
            />
            <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#888' }}
                tickFormatter={(val) => `₺${val/1000}k`}
            />
            <Tooltip 
                contentStyle={{ 
                    backgroundColor: 'rgba(30, 30, 30, 0.9)', 
                    backdropFilter: 'blur(8px)', 
                    borderRadius: '12px', 
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#fff',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                }}
                itemStyle={{ color: '#fff' }}
                formatter={(value: number) => formatCurrency(value)}
                labelStyle={{ fontWeight: 'bold', color: '#ccc', marginBottom: '0.25rem' }}
            />
            
            {/* Previous Period - Dark Grey Line */}
            <Area 
                type="monotone" 
                dataKey="previous" 
                name={previousLabel}
                stroke="#6b7280" 
                strokeWidth={2}
                strokeDasharray="4 4" 
                fill="none" 
                activeDot={{ r: 4 }}
                animationDuration={1500}
            />

            {/* Current Period - Green Line with Gradient Fill */}
            <Area 
                type="monotone" 
                dataKey="current" 
                name={currentLabel}
                stroke="#10B981" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorCurrent)" 
                activeDot={{ r: 6, strokeWidth: 0 }}
                dot={renderTodayMarker}
                animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      {/* Legend */}
      <div className="flex justify-center space-x-6 mt-2 text-[10px] font-semibold text-slate-500 dark:text-zinc-500">
        <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500 dark:bg-slate-600 mr-1.5 opacity-50"></span>
            {previousLabel} (Kümülatif)
        </div>
        <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5 shadow-sm shadow-emerald-500/50"></span>
            {currentLabel} (Kümülatif)
        </div>
      </div>
    </div>
  );
};