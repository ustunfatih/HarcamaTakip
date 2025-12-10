import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatCurrency } from '../utils';

/**
 * RadialBudgetGauge - iOS Design System
 *
 * Circular progress indicator showing spending pace.
 * Inspired by Apple Watch activity rings.
 *
 * Design principles:
 * - Doherty Threshold: Animated fill creates engagement
 * - Color transitions: Green → Yellow → Orange → Red
 * - Progressive disclosure: Shows more detail on interaction
 */

interface RadialBudgetGaugeProps {
  currentSpending: number;
  comparisonSpending?: number; // Previous period spending for comparison
  daysElapsed: number;
  totalDays: number;
  comparisonLabel?: string;
}

// iOS System Colors
const COLORS = {
  green: '#34C759',
  yellow: '#FFCC00',
  orange: '#FF9500',
  red: '#FF3B30',
  blue: '#007AFF',
  gray: '#8E8E93',
};

// Get color based on percentage (0-100+)
const getColorForPercentage = (percentage: number): string => {
  if (percentage <= 70) return COLORS.green;
  if (percentage <= 90) return COLORS.yellow;
  if (percentage <= 100) return COLORS.orange;
  return COLORS.red;
};

export const RadialBudgetGauge: React.FC<RadialBudgetGaugeProps> = ({
  currentSpending,
  comparisonSpending,
  daysElapsed,
  totalDays,
  comparisonLabel = 'Geçen Dönem',
}) => {
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Calculate pace percentage
  // If we're X% through the month, what % of comparison spending have we used?
  const timeProgress = totalDays > 0 ? (daysElapsed / totalDays) * 100 : 0;

  // Calculate spending pace
  const dailyPace = daysElapsed > 0 ? currentSpending / daysElapsed : 0;
  const projectedTotal = dailyPace * totalDays;

  // Compare to previous period or projected spending
  const comparisonBase = comparisonSpending || projectedTotal;
  const spendingPercentage = comparisonBase > 0
    ? (currentSpending / comparisonBase) * 100
    : 0;

  // For the ring: show spending vs time progress
  // If spending % > time %, we're ahead (bad)
  // If spending % < time %, we're behind (good)
  const paceRatio = timeProgress > 0 ? spendingPercentage / timeProgress : 0;

  // Ring shows how much of "expected" spending we've used
  // Capped at 150% for visual purposes
  const ringProgress = Math.min(spendingPercentage, 150);
  const ringColor = getColorForPercentage(paceRatio * 100);

  // Animate on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedProgress(ringProgress);
    }, 100);
    return () => clearTimeout(timer);
  }, [ringProgress]);

  // SVG parameters
  const size = 160;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedProgress / 100) * circumference;

  // Calculate trend
  const trend = comparisonSpending
    ? ((currentSpending - comparisonSpending) / comparisonSpending) * 100
    : 0;

  const getTrendIcon = () => {
    if (Math.abs(trend) < 5) return <Minus className="w-4 h-4" />;
    if (trend > 0) return <TrendingUp className="w-4 h-4" />;
    return <TrendingDown className="w-4 h-4" />;
  };

  const getTrendColor = () => {
    if (Math.abs(trend) < 5) return COLORS.gray;
    if (trend > 0) return COLORS.red;
    return COLORS.green;
  };

  return (
    <div
      className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 mb-4"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Header */}
      <div className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-4">
        Harcama Hızı
      </div>

      <div className="flex items-center gap-6">
        {/* Radial Gauge */}
        <div className="relative flex-shrink-0">
          <svg
            width={size}
            height={size}
            className="transform -rotate-90"
          >
            {/* Background ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-[#F5F5F7] dark:text-[#2C2C2E]"
            />

            {/* Time progress ring (thin, behind) */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius - strokeWidth - 4}
              fill="none"
              stroke={COLORS.blue}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * (radius - strokeWidth - 4)}
              strokeDashoffset={2 * Math.PI * (radius - strokeWidth - 4) * (1 - timeProgress / 100)}
              className="opacity-30"
              style={{
                transition: 'stroke-dashoffset 1s ease-out',
              }}
            />

            {/* Spending progress ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{
                transition: 'stroke-dashoffset 1s ease-out, stroke 0.3s ease',
                filter: `drop-shadow(0 0 8px ${ringColor}40)`,
              }}
            />
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div
              className="text-[28px] font-bold tabular-nums"
              style={{ color: ringColor }}
            >
              {Math.round(spendingPercentage)}%
            </div>
            <div className="text-[11px] text-[#8E8E93] font-medium">
              {comparisonSpending ? 'vs geçen dönem' : 'harcandı'}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="flex-1 space-y-3">
          {/* Current spending */}
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mb-0.5">
              Şu ana kadar
            </div>
            <div className="text-[20px] font-bold text-[#1D1D1F] dark:text-white">
              {formatCurrency(currentSpending)}
            </div>
          </div>

          {/* Comparison */}
          {comparisonSpending && (
            <div>
              <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mb-0.5">
                {comparisonLabel}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                  {formatCurrency(comparisonSpending)}
                </span>
                <span
                  className="flex items-center gap-0.5 text-[13px] font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    color: getTrendColor(),
                    backgroundColor: `${getTrendColor()}15`,
                  }}
                >
                  {getTrendIcon()}
                  {trend > 0 ? '+' : ''}{trend.toFixed(0)}%
                </span>
              </div>
            </div>
          )}

          {/* Daily pace */}
          <div>
            <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mb-0.5">
              Günlük ortalama
            </div>
            <div className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
              {formatCurrency(dailyPace)}
              <span className="text-[13px] text-[#8E8E93] font-normal"> /gün</span>
            </div>
          </div>

          {/* Projected */}
          {daysElapsed < totalDays && (
            <div className="pt-2 border-t border-black/5 dark:border-white/10">
              <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mb-0.5">
                Tahmini ay sonu
              </div>
              <div
                className="text-[15px] font-semibold"
                style={{ color: getColorForPercentage((projectedTotal / (comparisonSpending || projectedTotal)) * 100) }}
              >
                {formatCurrency(projectedTotal)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Progress bar showing time elapsed */}
      <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/10">
        <div className="flex items-center justify-between text-[12px] text-[#6E6E73] dark:text-[#8E8E93] mb-2">
          <span>Dönem ilerlemesi</span>
          <span className="font-semibold">{daysElapsed}/{totalDays} gün</span>
        </div>
        <div className="h-2 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{
              width: `${timeProgress}%`,
              backgroundColor: COLORS.blue,
            }}
          />
        </div>
      </div>
    </div>
  );
};
