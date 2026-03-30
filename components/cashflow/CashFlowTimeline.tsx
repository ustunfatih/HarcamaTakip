import React, { useMemo } from 'react';
import {
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart
} from 'recharts';
import { CashFlowForecast } from '../../types';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { LazyRender } from '../ui';
import { TrendingUp, Shield, Wallet } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useAccessibility';

interface CashFlowTimelineProps {
  forecast?: CashFlowForecast;
}

export const CashFlowTimeline: React.FC<CashFlowTimelineProps> = ({ forecast }) => {
  const prefersReducedMotion = useReducedMotion();
  const chartData = useMemo(() => {
    if (!forecast) return [];
    return forecast.points.map((point, index) => ({
      ...point,
      day: index,
      label: point.date.slice(5)
    }));
  }, [forecast]);

  if (!forecast) {
    return (
      <GlassEffect className="p-6 text-center border border-black/5 dark:border-white/10">
        <Wallet className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-1">
          Nakit Akisi Hazir Degil
        </p>
        <p className="text-xs text-gray-400">
          Zamanlanmis islemler ile hesap bakiyeleri gereklidir.
        </p>
      </GlassEffect>
    );
  }

  const isBelowZero = forecast.minimumBalance < 0;

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const data = payload[0].payload;
    return (
      <GlassEffect className="p-3 border border-black/10 dark:border-white/10">
        <div className="text-xs font-bold text-gray-900 dark:text-white mb-1">
          {data.date}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          Bakiye: <span className="font-bold text-gray-900 dark:text-white font-financial">{formatCurrency(data.balance)}</span>
        </div>
        {data.inflow > 0 && (
          <div className="text-xs text-emerald-600">
            Giris: <span className="font-financial">{formatCurrency(data.inflow)}</span>
          </div>
        )}
        {data.outflow > 0 && (
          <div className="text-xs text-rose-600">
            Cikis: <span className="font-financial">{formatCurrency(data.outflow)}</span>
          </div>
        )}
      </GlassEffect>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
              GUVENLI HARCAMA
            </span>
          </div>
          <div className={`text-xl font-black tracking-tight font-financial ${forecast.safeToSpend >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
            {formatCurrency(forecast.safeToSpend)}
          </div>
          <div className="text-hig-caption2 text-gray-400 font-bold mt-1">
            Gunluk: <span className="font-financial">{formatCurrency(forecast.safeToSpendPerDay)}</span>
          </div>
        </GlassEffect>

        <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
              ONUMUZDEKI {forecast.horizonDays} GUN
            </span>
          </div>
          <div className="text-xl font-black tracking-tight text-gray-900 dark:text-white font-financial">
            {formatCurrency(forecast.endingBalance)}
          </div>
          <div className="text-hig-caption2 text-gray-400 font-bold mt-1">
            Min: <span className="font-financial">{formatCurrency(forecast.minimumBalance)}</span>
          </div>
        </GlassEffect>
      </div>

      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
              NAKIT AKISI CIZGISI
            </div>
            <div className="text-sm font-bold text-gray-900 dark:text-white">
              Baslangic: <span className="font-financial">{formatCurrency(forecast.startingBalance)}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-hig-caption2 text-gray-400 font-bold">Beklenen</div>
            <div className="text-xs font-black text-emerald-600">
              +<span className="font-financial">{formatCurrency(forecast.upcomingInflows)}</span>
            </div>
            <div className="text-xs font-black text-rose-500">
              -<span className="font-financial">{formatCurrency(forecast.upcomingOutflows)}</span>
            </div>
          </div>
        </div>

        <div className="h-40">
          <LazyRender minHeight={160} fillParent>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="cashFlowGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} />
                {isBelowZero && <ReferenceLine y={0} stroke="#f43f5e" strokeDasharray="4 4" />}
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fill="url(#cashFlowGradient)"
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={600}
                />
                <Line
                  type="monotone"
                  dataKey="balance"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={600}
                />
              </AreaChart>
            </ResponsiveContainer>
          </LazyRender>
        </div>
      </GlassEffect>
    </div>
  );
};

export default CashFlowTimeline;
