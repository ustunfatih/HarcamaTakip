import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { ReportData } from '../../types';
import { generateDailyProjection } from '../../utils/forecasting/spendingForecast';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { LazyRender } from '../ui';
import { TrendingUp, Calendar } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface ForecastChartProps {
  reportData: ReportData;
  monthlyBudget?: number;
}

export const ForecastChart: React.FC<ForecastChartProps> = ({ reportData, monthlyBudget }) => {
  const prefersReducedMotion = useReducedMotion();
  const chartData = useMemo(() => {
    const { actual, projected } = generateDailyProjection(reportData);
    const actualByDay = new Map(actual.map((point) => [point.day, point]));
    const projectedByDay = new Map(projected.map((point) => [point.day, point]));

    // Merge actual and projected data
    const merged: any[] = [];
    const maxDay = Math.max(
      ...actual.map((point) => point.day),
      ...projected.map((point) => point.day),
      0
    );

    for (let day = 1; day <= maxDay; day++) {
      const actualPoint = actualByDay.get(day);
      const projectedPoint = projectedByDay.get(day);

      merged.push({
        day,
        actual: actualPoint?.amount || null,
        projected: projectedPoint?.amount || null,
        budget: monthlyBudget || null
      });
    }

    return merged;
  }, [reportData, monthlyBudget]);

  const daysElapsed = useMemo(() => {
    const now = new Date();
    const start = new Date(reportData.startDate);
    return Math.min(
      Math.ceil((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
      chartData.length
    );
  }, [reportData, chartData]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;

    return (
      <GlassEffect className="p-3 border border-black/10 dark:border-white/10">
        <div className="text-xs font-bold text-gray-900 dark:text-white mb-2">
          Gün {data.day}
        </div>
        {data.actual !== null && (
          <div className="flex items-center gap-2 mb-1">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span className="text-xs text-gray-600 dark:text-gray-400">Gerçekleşen:</span>
            <span className="text-xs font-bold text-gray-900 dark:text-white font-financial">
              {formatCurrency(data.actual)}
            </span>
          </div>
        )}
        {data.projected !== null && (
          <div className="flex items-center gap-2 mb-1">
            <div className="w-3 h-3 rounded-full bg-teal-500 border-2 border-white dark:border-gray-900" />
            <span className="text-xs text-gray-600 dark:text-gray-400">Tahmini:</span>
            <span className="text-xs font-bold text-gray-900 dark:text-white font-financial">
              {formatCurrency(data.projected)}
            </span>
          </div>
        )}
        {data.budget !== null && (
          <div className="flex items-center gap-2">
            <div className="w-3 h-1 bg-red-500" />
            <span className="text-xs text-gray-600 dark:text-gray-400">Bütçe:</span>
            <span className="text-xs font-bold text-gray-900 dark:text-white font-financial">
              {formatCurrency(data.budget)}
            </span>
          </div>
        )}
      </GlassEffect>
    );
  };

  return (
    <GlassEffect className="p-5 border border-black/5 dark:border-white/10">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h3 className="text-base font-black text-gray-900 dark:text-white uppercase tracking-tight">
              Harcama Tahmini
            </h3>
          </div>
          <p className="text-hig-caption2 font-bold text-gray-400 uppercase tracking-widest">
            GÜNLÜK PROJEKSİYON
          </p>
        </div>
        <div className="text-right">
          <div className="text-hig-caption2 font-bold text-gray-400 mb-1">BUGÜN</div>
          <div className="flex items-center gap-1 text-sm font-black text-teal-600 dark:text-teal-400">
            <Calendar className="w-4 h-4" />
            Gün {daysElapsed}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64 -mx-2">
        <LazyRender minHeight={256} fillParent>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }}
                tickLine={false}
                axisLine={false}
                label={{ value: 'Gün', position: 'insideBottom', offset: -5, fontSize: 10, opacity: 0.6 }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: 'currentColor', opacity: 0.6 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `₺${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 10 }}
                iconType="line"
              />

            {/* Budget line */}
            {monthlyBudget && (
              <ReferenceLine
                y={monthlyBudget}
                stroke="#EF4444"
                strokeDasharray="3 3"
                strokeWidth={2}
                label={{
                  value: 'Bütçe',
                  position: 'right',
                  fontSize: 10,
                  fill: '#EF4444'
                }}
              />
            )}

            {/* Current day marker */}
            <ReferenceLine
              x={daysElapsed}
              stroke="#9333EA"
              strokeDasharray="5 5"
              strokeWidth={1}
              label={{
                value: 'Bugün',
                position: 'top',
                fontSize: 10,
                fill: '#9333EA'
              }}
            />

              {/* Actual spending line */}
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#3B82F6"
                strokeWidth={3}
                dot={false}
                name="Gerçekleşen"
                connectNulls={false}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={600}
              />

              {/* Projected spending line */}
              <Line
                type="monotone"
                dataKey="projected"
                stroke="#9333EA"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Tahmini"
                isAnimationActive={!prefersReducedMotion}
                animationDuration={600}
              />
            </LineChart>
          </ResponsiveContainer>
        </LazyRender>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-6 h-0.5 bg-blue-500" />
          <span className="text-hig-caption2 font-bold text-gray-600 dark:text-gray-400">Gerçekleşen</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-0.5 bg-teal-500 border-t-2 border-dashed" />
          <span className="text-hig-caption2 font-bold text-gray-600 dark:text-gray-400">Tahmini</span>
        </div>
        {monthlyBudget && (
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-red-500 border-t-2 border-dashed" />
            <span className="text-hig-caption2 font-bold text-gray-600 dark:text-gray-400">Bütçe</span>
          </div>
        )}
      </div>
    </GlassEffect>
  );
};
