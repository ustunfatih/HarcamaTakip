import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, Zap } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

interface SpendingVelocityMeterProps {
  reportData: ReportData;
  monthlyBudget?: number;
}

export const SpendingVelocityMeter: React.FC<SpendingVelocityMeterProps> = ({
  reportData,
  monthlyBudget = 50000,
}) => {
  const { totalSpent, startDate, endDate } = reportData;

  const velocityData = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const today = new Date();

    // Calculate days in period
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const daysPassed = Math.max(1, Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const daysRemaining = Math.max(0, totalDays - daysPassed);

    // Calculate velocities
    const idealDailyRate = monthlyBudget / totalDays;
    const actualDailyRate = totalSpent / daysPassed;
    const velocityRatio = actualDailyRate / idealDailyRate;

    // Projected spending
    const projectedTotal = actualDailyRate * totalDays;
    const projectedOverUnder = projectedTotal - monthlyBudget;

    // Status determination
    let status: 'under' | 'on_track' | 'over' | 'danger';
    if (velocityRatio < 0.85) status = 'under';
    else if (velocityRatio <= 1.15) status = 'on_track';
    else if (velocityRatio <= 1.5) status = 'over';
    else status = 'danger';

    return {
      idealDailyRate,
      actualDailyRate,
      velocityRatio,
      projectedTotal,
      projectedOverUnder,
      daysPassed,
      daysRemaining,
      totalDays,
      status,
    };
  }, [reportData, monthlyBudget]);

  const getStatusConfig = () => {
    const configs = {
      under: {
        color: 'text-ios-green',
        bg: 'bg-ios-green/10',
        icon: TrendingDown,
        label: 'Bütçe Altında',
        description: 'Hedefin altında harcıyorsunuz',
      },
      on_track: {
        color: 'text-ios-blue',
        bg: 'bg-ios-blue/10',
        icon: Minus,
        label: 'Hedefe Uygun',
        description: 'Harcama hızınız ideal',
      },
      over: {
        color: 'text-ios-orange',
        bg: 'bg-ios-orange/10',
        icon: TrendingUp,
        label: 'Dikkat',
        description: 'Bütçeyi aşma riski var',
      },
      danger: {
        color: 'text-ios-red',
        bg: 'bg-ios-red/10',
        icon: Zap,
        label: 'Tehlike',
        description: 'Harcama hızı çok yüksek',
      },
    };
    return configs[velocityData.status];
  };

  const config = getStatusConfig();
  const StatusIcon = config.icon;

  // Calculate meter position (0-100)
  const meterPosition = Math.min(Math.max((velocityData.velocityRatio - 0.5) * 100, 0), 100);

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
          Harcama Hızı
        </span>
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${config.bg}`}>
          <StatusIcon className={`w-3 h-3 ${config.color}`} />
          <span className={`text-[11px] font-bold ${config.color}`}>{config.label}</span>
        </div>
      </div>

      {/* Velocity Meter */}
      <div className="relative h-8 mb-4">
        {/* Track */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 rounded-full bg-gradient-to-r from-ios-green via-ios-orange to-ios-red opacity-30" />

        {/* Indicator */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#1D1D1F] dark:bg-white shadow-lg transition-all duration-500"
          style={{ left: `calc(${meterPosition}% - 8px)` }}
        />

        {/* Labels */}
        <div className="absolute inset-x-0 bottom-0 flex justify-between text-[10px] text-[#8E8E93]">
          <span>Yavaş</span>
          <span>Normal</span>
          <span>Hızlı</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <div className="p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl">
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase mb-1">
            Günlük Hız
          </div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
            {formatCurrency(velocityData.actualDailyRate)}
          </div>
          <div className="text-[11px] text-[#8E8E93]">
            İdeal: {formatCurrency(velocityData.idealDailyRate)}
          </div>
        </div>

        <div className="p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl">
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase mb-1">
            Tahmini Toplam
          </div>
          <div className={`text-[17px] font-bold ${
            velocityData.projectedOverUnder > 0 ? 'text-ios-red' : 'text-ios-green'
          }`}>
            {formatCurrency(velocityData.projectedTotal)}
          </div>
          <div className="text-[11px] text-[#8E8E93]">
            {velocityData.projectedOverUnder > 0 ? '+' : ''}
            {formatCurrency(velocityData.projectedOverUnder)} fark
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4 pt-4 border-t border-black/5 dark:border-white/10">
        <div className="flex justify-between text-[11px] mb-2">
          <span className="text-[#6E6E73] dark:text-[#8E8E93]">
            Dönem İlerlemesi
          </span>
          <span className="font-semibold text-[#1D1D1F] dark:text-white">
            {velocityData.daysPassed} / {velocityData.totalDays} gün
          </span>
        </div>
        <div className="h-2 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
          <div
            className="h-full bg-ios-blue rounded-full transition-all duration-500"
            style={{ width: `${(velocityData.daysPassed / velocityData.totalDays) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default SpendingVelocityMeter;
