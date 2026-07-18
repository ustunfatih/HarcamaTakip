import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ComparisonDataPoint, ComparisonConfig } from '../types';
import { formatCurrency } from '../utils';
import { useReducedMotion } from '../hooks/useAccessibility';
import { LazyRender } from './ui';

interface MonthComparisonChartProps {
  data: ComparisonDataPoint[];
  config?: ComparisonConfig;
  type?: 'daily' | 'monthly';
}

export const MonthComparisonChart: React.FC<MonthComparisonChartProps> = ({ data, config, type }) => {
  const prefersReducedMotion = useReducedMotion();
  const chartType = config?.type || type || 'daily';
  const title = config?.title || (chartType === 'daily' ? 'Aylık Kümülatif Karşılaştırma' : 'Yıllık Kümülatif Karşılaştırma');
  const subtitle = config?.subtitle || (chartType === 'daily' ? 'Bu Ay vs Geçen Ay' : 'Bu Yıl vs Geçen Yıl');
  const currentLabel = config?.currentLabel || (chartType === 'daily' ? 'Bu Ay' : 'Bu Yıl');
  const previousLabel = config?.previousLabel || (chartType === 'daily' ? 'Geçen Ay' : 'Geçen Yıl');

  let currentTotal = 0;
  let prevTotal = 0;
  if (data && data.length > 0) {
    if (chartType === 'daily' && currentLabel === 'Bu Ay') {
      const todayDay = new Date().getDate();
      const todayData = data.find(d => d.index === todayDay);
      if (todayData) {
        currentTotal = todayData.current ?? 0;
        prevTotal = todayData.previous;
      } else {
        const last = data[data.length - 1];
        currentTotal = last?.current ?? 0;
        prevTotal = last?.previous || 0;
      }
    } else if (chartType === 'monthly' && currentLabel === 'Bu Yıl') {
      const lastNonNull = [...data].reverse().find(d => d.current !== null);
      if (lastNonNull) {
        currentTotal = lastNonNull.current ?? 0;
        prevTotal = lastNonNull.previous;
      }
    } else {
      const lastPoint = data[data.length - 1];
      currentTotal = lastPoint ? lastPoint.current ?? 0 : 0;
      prevTotal = lastPoint ? lastPoint.previous : 0;
    }
  }
  const diff = currentTotal - prevTotal;
  const isLess = diff < 0;
  const diffAmount = Math.abs(diff);

  const chartData = useMemo(() => {
    if (chartType === 'daily' && currentLabel === 'Bu Ay') {
      const today = new Date().getDate();
      return data.map(d => ({
        ...d,
        current: d.index > today ? null : d.current
      }));
    }
    return data;
  }, [data, chartType, currentLabel]);

  const tooltipStyle = {
    backgroundColor: 'var(--glass-tooltip-bg)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    borderRadius: '12px',
    border: '1px solid var(--glass-tooltip-border)',
    color: 'var(--glass-tooltip-text)',
    boxShadow: 'var(--glass-shadow-md)',
    padding: '8px 12px'
  } satisfies React.CSSProperties;

  const tooltipLabelStyle = {
    fontWeight: 600,
    color: 'var(--glass-tooltip-subtle)',
    fontSize: '11px',
    marginBottom: '4px'
  } satisfies React.CSSProperties;

  const renderTodayMarker = (props: any) => {
    const { cx, cy, payload } = props;
    const today = new Date().getDate();
    if (chartType === 'daily' && currentLabel === 'Bu Ay' && payload.index === today) {
      if (prefersReducedMotion) {
        return (
          <g key="today-marker">
            <circle cx={cx} cy={cy} r={4} fill="var(--glass-tooltip-bg, #ffffff)" stroke="var(--chart-current, #34C759)" strokeWidth={2} />
          </g>
        );
      }
      return (
        <g key="today-marker">
          <circle cx={cx} cy={cy} r={8} fill="var(--chart-current, #34C759)" fillOpacity="0.3">
            <animate attributeName="r" from="4" to="12" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" from="0.6" to="0" dur="2s" repeatCount="indefinite" />
          </circle>
          <circle cx={cx} cy={cy} r={4} fill="var(--glass-tooltip-bg, #ffffff)" stroke="var(--chart-current, #34C759)" strokeWidth={2} />
        </g>
      );
    }
    return <></>;
  };

  return (
    <div className="fintech-card p-4 sm:p-6 relative overflow-hidden border border-black/5 dark:border-white/10 shadow-sm mb-4">
      {/* Dynamic Background Blob */}
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none transition-colors duration-500 ${isLess ? 'bg-green-500/10' : 'bg-red-500/10'}`}></div>

      <div className="flex justify-between items-end mb-6 relative z-10">
        <div>
          <div className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-1">{title}</div>
          <div className="text-[15px] font-black text-[#191919] dark:text-white uppercase font-display">{subtitle}</div>
        </div>
        <div className={`text-[12px] font-bold px-2 py-1 rounded-[8px] backdrop-blur-md border ${isLess ? 'bg-green-100/50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200/50 dark:border-green-800' : 'bg-red-100/50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200/50 dark:border-red-800'}`}>
          {isLess
            ? <>▼ <span className="font-financial">{formatCurrency(diffAmount)}</span> daha az</>
            : <>▲ <span className="font-financial">{formatCurrency(diffAmount)}</span> daha fazla</>
          }
        </div>
      </div>

      <div className="h-48 w-full relative z-10">
        <LazyRender minHeight={192} fillParent>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorCurrent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--chart-current, #34C759)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="var(--chart-current, #34C759)" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--chart-axis, #8E8E93)" strokeOpacity={0.14} />
            <XAxis
              dataKey="label" axisLine={false} tickLine={false}
              tick={{ fontSize: 11, fill: 'var(--chart-axis, #8E8E93)' }}
              interval={chartType === 'daily' ? 4 : 0}
              padding={{ right: 12 }}
            />
            <YAxis
              axisLine={false} tickLine={false}
              tick={{ fontSize: 11, fill: 'var(--chart-axis, #8E8E93)' }}
              tickFormatter={(val) => `₺${val / 1000}k`}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={{ color: 'var(--chart-text, #1c1c1e)', fontSize: '12px', padding: 0 }}
              formatter={(value: any) => (
                typeof value === 'number'
                  ? <span className="font-financial">{formatCurrency(value)}</span>
                  : ''
              )}
              labelStyle={tooltipLabelStyle}
              cursor={{ stroke: 'var(--glass-tooltip-border, rgba(0,0,0,0.08))', strokeWidth: 1, strokeDasharray: '4 4', opacity: 0.35 }}
            />

              <Area
                type="monotone" dataKey="previous" name={previousLabel}
                stroke="var(--chart-previous, #8E8E93)" strokeWidth={2} strokeDasharray="4 4"
                fill="none" activeDot={false} isAnimationActive={!prefersReducedMotion} animationDuration={600} animationBegin={350}
              />
              <Area
                type="monotone" dataKey="current" name={currentLabel}
                stroke="var(--chart-current, #34C759)" strokeWidth={3} fillOpacity={1}
                fill="url(#colorCurrent)" activeDot={{ r: 6, strokeWidth: 0, fill: 'var(--glass-tooltip-bg, #ffffff)' }}
                dot={renderTodayMarker} isAnimationActive={!prefersReducedMotion} animationDuration={600} animationBegin={350} connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </LazyRender>
      </div>
    </div>
  );
};
