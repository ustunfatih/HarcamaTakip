import React, { useMemo, useState, useEffect } from 'react';
import { Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCurrency } from '../utils';
import { ReportData } from '../types';

/**
 * DayOfWeekChart - iOS Design System
 *
 * Shows spending patterns by day of week with animated bars.
 * Helps users identify when they spend the most.
 *
 * Design principles:
 * - Doherty Threshold: Animated bar growth
 * - Gestalt Proximity: Related days grouped (weekdays vs weekend)
 * - Progressive disclosure: Tap bar for more details
 */

interface DayOfWeekChartProps {
  reportData: ReportData;
}

// Turkish day names
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const DAY_ABBREV = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

// iOS Colors
const COLORS = {
  blue: '#007AFF',
  green: '#34C759',
  orange: '#FF9500',
  purple: '#5856D6',
  red: '#FF3B30',
  gray: '#8E8E93',
  weekend: '#FF9500',
  weekday: '#007AFF',
};

interface DayData {
  dayIndex: number;
  dayName: string;
  dayAbbrev: string;
  totalSpending: number;
  transactionCount: number;
  avgTransaction: number;
  isWeekend: boolean;
  percentage: number;
}

export const DayOfWeekChart: React.FC<DayOfWeekChartProps> = ({ reportData }) => {
  const [animatedHeights, setAnimatedHeights] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  // Calculate spending by day of week
  const dayStats = useMemo(() => {
    const allTransactions = reportData.categories.flatMap(c => c.transactions);

    // Initialize stats for each day
    const stats: DayData[] = DAY_NAMES.map((name, index) => ({
      dayIndex: index,
      dayName: name,
      dayAbbrev: DAY_ABBREV[index],
      totalSpending: 0,
      transactionCount: 0,
      avgTransaction: 0,
      isWeekend: index === 0 || index === 6,
      percentage: 0,
    }));

    // Count days for each day of week in the period
    const dayOccurrences: number[] = [0, 0, 0, 0, 0, 0, 0];
    const startDate = new Date(reportData.startDate);
    const endDate = new Date(reportData.endDate);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      dayOccurrences[d.getDay()]++;
    }

    // Aggregate transactions by day of week
    allTransactions.forEach(t => {
      const dayOfWeek = new Date(t.date).getDay();
      const amount = -t.amount / 1000;
      stats[dayOfWeek].totalSpending += amount;
      stats[dayOfWeek].transactionCount++;
    });

    // Calculate averages and percentages
    const maxSpending = Math.max(...stats.map(s => s.totalSpending));

    stats.forEach((stat, index) => {
      if (stat.transactionCount > 0) {
        stat.avgTransaction = stat.totalSpending / stat.transactionCount;
      }
      // Calculate average per day occurrence
      if (dayOccurrences[index] > 0) {
        stat.totalSpending = stat.totalSpending; // Keep total, but we could divide by occurrences for average
      }
      stat.percentage = maxSpending > 0 ? (stat.totalSpending / maxSpending) * 100 : 0;
    });

    return stats;
  }, [reportData]);

  // Reorder to start from Monday (more intuitive for Turkish users)
  const orderedStats = useMemo(() => {
    // Monday = 1, so we want [1,2,3,4,5,6,0]
    return [
      dayStats[1], // Monday
      dayStats[2], // Tuesday
      dayStats[3], // Wednesday
      dayStats[4], // Thursday
      dayStats[5], // Friday
      dayStats[6], // Saturday
      dayStats[0], // Sunday
    ];
  }, [dayStats]);

  // Find highest and lowest spending days
  const insights = useMemo(() => {
    const sorted = [...dayStats].sort((a, b) => b.totalSpending - a.totalSpending);
    const highest = sorted[0];
    const lowest = sorted.filter(s => s.totalSpending > 0).pop() || sorted[sorted.length - 1];

    const weekendTotal = dayStats.filter(d => d.isWeekend).reduce((sum, d) => sum + d.totalSpending, 0);
    const weekdayTotal = dayStats.filter(d => !d.isWeekend).reduce((sum, d) => sum + d.totalSpending, 0);

    const weekendAvg = weekendTotal / 2;
    const weekdayAvg = weekdayTotal / 5;

    return {
      highest,
      lowest,
      weekendTotal,
      weekdayTotal,
      weekendAvg,
      weekdayAvg,
      weekendHigher: weekendAvg > weekdayAvg,
      weekendDiff: weekdayAvg > 0 ? ((weekendAvg - weekdayAvg) / weekdayAvg) * 100 : 0,
    };
  }, [dayStats]);

  // Animate bars on mount
  useEffect(() => {
    if (!hasAnimated) {
      const timer = setTimeout(() => {
        setAnimatedHeights(orderedStats.map(s => s.percentage));
        setHasAnimated(true);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [orderedStats, hasAnimated]);

  // Get today's day index (adjusted for Monday start)
  const today = new Date().getDay();
  const todayIndex = today === 0 ? 6 : today - 1; // Convert Sunday=0 to Monday=0 base

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 mb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#007AFF]" />
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            Haftalık Harcama Deseni
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS.weekday }} />
            <span className="text-[#6E6E73] dark:text-[#8E8E93]">Hafta içi</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS.weekend }} />
            <span className="text-[#6E6E73] dark:text-[#8E8E93]">Hafta sonu</span>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="flex items-end justify-between gap-2 h-32 mb-4">
        {orderedStats.map((day, index) => {
          const isSelected = selectedDay === day.dayIndex;
          const isToday = index === todayIndex;
          const barColor = day.isWeekend ? COLORS.weekend : COLORS.weekday;

          return (
            <div
              key={day.dayIndex}
              className="flex-1 flex flex-col items-center gap-1 cursor-pointer group"
              onClick={() => setSelectedDay(isSelected ? null : day.dayIndex)}
            >
              {/* Bar */}
              <div className="w-full h-24 flex items-end justify-center">
                <div
                  className="w-full max-w-[40px] rounded-t-lg transition-all duration-700 ease-out relative"
                  style={{
                    height: `${animatedHeights[index]}%`,
                    minHeight: day.totalSpending > 0 ? '8px' : '2px',
                    backgroundColor: barColor,
                    opacity: isSelected ? 1 : 0.8,
                    transform: isSelected ? 'scaleX(1.1)' : 'scaleX(1)',
                    boxShadow: isSelected ? `0 4px 12px ${barColor}40` : 'none',
                  }}
                >
                  {/* Amount tooltip on hover/select */}
                  <div
                    className={`absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] text-[11px] font-bold rounded-md whitespace-nowrap transition-opacity ${
                      isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {formatCurrency(day.totalSpending)}
                  </div>
                </div>
              </div>

              {/* Day label */}
              <div
                className={`text-[12px] font-semibold transition-colors ${
                  isToday
                    ? 'text-[#007AFF]'
                    : isSelected
                    ? 'text-[#1D1D1F] dark:text-white'
                    : 'text-[#8E8E93]'
                }`}
              >
                {day.dayAbbrev}
              </div>

              {/* Today indicator */}
              {isToday && (
                <div className="w-1.5 h-1.5 rounded-full bg-[#007AFF] animate-pulse" />
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Day Details */}
      {selectedDay !== null && (
        <div className="p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl mb-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                {dayStats[selectedDay].dayName}
              </div>
              <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                {dayStats[selectedDay].transactionCount} işlem • Ort. {formatCurrency(dayStats[selectedDay].avgTransaction)}
              </div>
            </div>
            <div className="text-[20px] font-bold text-[#1D1D1F] dark:text-white">
              {formatCurrency(dayStats[selectedDay].totalSpending)}
            </div>
          </div>
        </div>
      )}

      {/* Insights */}
      <div className="grid grid-cols-2 gap-3">
        {/* Highest spending day */}
        <div className="p-3 bg-[#FF3B30]/10 rounded-xl">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#FF3B30] mb-1">
            <TrendingUp className="w-3 h-3" />
            En Yüksek
          </div>
          <div className="text-[15px] font-bold text-[#1D1D1F] dark:text-white">
            {insights.highest.dayName}
          </div>
          <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
            {formatCurrency(insights.highest.totalSpending)}
          </div>
        </div>

        {/* Weekend vs Weekday */}
        <div
          className="p-3 rounded-xl"
          style={{
            backgroundColor: insights.weekendHigher ? `${COLORS.orange}15` : `${COLORS.green}15`,
          }}
        >
          <div
            className="flex items-center gap-1 text-[11px] font-semibold mb-1"
            style={{ color: insights.weekendHigher ? COLORS.orange : COLORS.green }}
          >
            {insights.weekendHigher ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            Hafta Sonu
          </div>
          <div className="text-[15px] font-bold text-[#1D1D1F] dark:text-white">
            {insights.weekendHigher ? 'Daha Yüksek' : 'Daha Düşük'}
          </div>
          <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
            {Math.abs(insights.weekendDiff).toFixed(0)}% {insights.weekendHigher ? 'fazla' : 'az'}
          </div>
        </div>
      </div>
    </div>
  );
};
