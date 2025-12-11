import React, { useMemo, useState } from 'react';
import { Calendar, X, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatCurrency } from '../utils';
import { ReportData, YNABTransaction } from '../types';

/**
 * SpendingHeatmapCalendar - iOS Design System
 *
 * GitHub-style contribution calendar showing daily spending intensity.
 * Each cell represents a day, color intensity shows spending level.
 *
 * Design principles:
 * - Doherty Threshold: Smooth hover transitions
 * - Gestalt Proximity: Days grouped by week
 * - Progressive disclosure: Tap day for transaction details
 * - iOS Colors: System color palette
 */

interface SpendingHeatmapCalendarProps {
  reportData: ReportData;
}

// iOS System Colors for intensity levels
const INTENSITY_COLORS = {
  light: [
    '#F5F5F7', // No spending
    '#D1FAE5', // Very low
    '#A7F3D0', // Low
    '#6EE7B7', // Medium-low
    '#34D399', // Medium
    '#10B981', // Medium-high
    '#059669', // High
    '#047857', // Very high
  ],
  dark: [
    '#1C1C1E', // No spending
    '#064E3B', // Very low
    '#065F46', // Low
    '#047857', // Medium-low
    '#059669', // Medium
    '#10B981', // Medium-high
    '#34D399', // High
    '#6EE7B7', // Very high
  ],
};

// Turkish month names
const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

interface DayData {
  date: string;
  dateObj: Date;
  spending: number;
  transactions: YNABTransaction[];
  intensity: number;
  isCurrentPeriod: boolean;
}

interface DayDetailsModalProps {
  day: DayData;
  onClose: () => void;
  averageDaily: number;
}

const DayDetailsModal: React.FC<DayDetailsModalProps> = ({ day, onClose, averageDaily }) => {
  const comparison = averageDaily > 0 ? ((day.spending - averageDaily) / averageDaily) * 100 : 0;

  const getComparisonIcon = () => {
    if (Math.abs(comparison) < 10) return <Minus className="w-3 h-3" />;
    if (comparison > 0) return <TrendingUp className="w-3 h-3" />;
    return <TrendingDown className="w-3 h-3" />;
  };

  const getComparisonColor = () => {
    if (Math.abs(comparison) < 10) return '#8E8E93';
    if (comparison > 0) return '#FF3B30';
    return '#34C759';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white dark:bg-[#1C1C1E] rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-white/20 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10">
          <div>
            <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
              {day.dateObj.toLocaleDateString('tr-TR', { weekday: 'long' })}
            </div>
            <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
              {day.dateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors -mr-2"
            aria-label="Kapat"
          >
            <X className="w-5 h-5 text-[#6E6E73] dark:text-[#8E8E93]" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Spending Summary */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-[28px] font-bold text-[#1D1D1F] dark:text-white">
                {formatCurrency(day.spending)}
              </div>
              <div className="flex items-center gap-1 text-[13px]" style={{ color: getComparisonColor() }}>
                {getComparisonIcon()}
                <span>
                  {comparison > 0 ? '+' : ''}{comparison.toFixed(0)}% ortalamaya göre
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                {day.transactions.length}
              </div>
              <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                işlem
              </div>
            </div>
          </div>

          {/* Transaction List */}
          {day.transactions.length > 0 ? (
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {day.transactions.slice(0, 10).map((t, idx) => (
                <div
                  key={t.id || idx}
                  className="flex items-center justify-between p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-[#1D1D1F] dark:text-white truncate">
                      {t.payee_name || 'Bilinmeyen'}
                    </div>
                    <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93] truncate">
                      {t.category_name || 'Kategorisiz'}
                    </div>
                  </div>
                  <div className="text-[15px] font-semibold text-[#FF3B30]">
                    {formatCurrency(-t.amount / 1000)}
                  </div>
                </div>
              ))}
              {day.transactions.length > 10 && (
                <div className="text-center text-[13px] text-[#6E6E73] dark:text-[#8E8E93] py-2">
                  +{day.transactions.length - 10} daha fazla işlem
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-[#8E8E93]">
              <div className="text-[15px] font-medium">Bu gün harcama yok</div>
              <div className="text-[13px]">Tasarruf günü! 🎉</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const SpendingHeatmapCalendar: React.FC<SpendingHeatmapCalendarProps> = ({ reportData }) => {
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(
    typeof window !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Listen for theme changes
  React.useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'class') {
          setIsDarkMode(document.documentElement.classList.contains('dark'));
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, []);

  // Calculate calendar data
  const calendarData = useMemo(() => {
    const allTransactions = reportData.categories.flatMap(c => c.transactions);
    const startDate = new Date(reportData.startDate);
    const endDate = new Date(reportData.endDate);

    // Group transactions by date
    const transactionsByDate: Record<string, YNABTransaction[]> = {};
    const spendingByDate: Record<string, number> = {};

    allTransactions.forEach(t => {
      const date = t.date;
      if (!transactionsByDate[date]) {
        transactionsByDate[date] = [];
        spendingByDate[date] = 0;
      }
      transactionsByDate[date].push(t);
      spendingByDate[date] += -t.amount / 1000;
    });

    // Find max spending for intensity calculation
    const maxSpending = Math.max(...Object.values(spendingByDate), 1);

    // Generate calendar grid - go back to start of week containing startDate
    const calendarStart = new Date(startDate);
    const startDayOfWeek = calendarStart.getDay();
    const mondayOffset = startDayOfWeek === 0 ? -6 : 1 - startDayOfWeek;
    calendarStart.setDate(calendarStart.getDate() + mondayOffset);

    // Extend to cover full weeks
    const calendarEnd = new Date(endDate);
    const endDayOfWeek = calendarEnd.getDay();
    const sundayOffset = endDayOfWeek === 0 ? 0 : 7 - endDayOfWeek;
    calendarEnd.setDate(calendarEnd.getDate() + sundayOffset);

    const days: DayData[] = [];
    const currentDate = new Date(calendarStart);

    while (currentDate <= calendarEnd) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const spending = spendingByDate[dateStr] || 0;
      const isInPeriod = currentDate >= startDate && currentDate <= endDate;

      days.push({
        date: dateStr,
        dateObj: new Date(currentDate),
        spending,
        transactions: transactionsByDate[dateStr] || [],
        intensity: spending > 0 ? Math.min(Math.floor((spending / maxSpending) * 7) + 1, 7) : 0,
        isCurrentPeriod: isInPeriod,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Group by weeks
    const weeks: DayData[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    // Calculate stats
    const totalSpending = Object.values(spendingByDate).reduce((a, b) => a + b, 0);
    const daysWithSpending = Object.keys(spendingByDate).length;
    const avgDaily = daysWithSpending > 0 ? totalSpending / daysWithSpending : 0;
    const maxDay = Object.entries(spendingByDate).reduce(
      (max, [date, amount]) => amount > max.amount ? { date, amount } : max,
      { date: '', amount: 0 }
    );

    // Find months for labels
    const months: { name: string; weekIndex: number }[] = [];
    weeks.forEach((week, weekIndex) => {
      const firstDay = week[0];
      if (firstDay.dateObj.getDate() <= 7 && firstDay.isCurrentPeriod) {
        months.push({
          name: MONTH_NAMES[firstDay.dateObj.getMonth()],
          weekIndex,
        });
      }
    });

    return {
      weeks,
      months,
      stats: {
        totalSpending,
        daysWithSpending,
        avgDaily,
        maxDay,
        maxSpending,
      },
    };
  }, [reportData]);

  const colors = isDarkMode ? INTENSITY_COLORS.dark : INTENSITY_COLORS.light;

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 mb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#007AFF]" />
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            Harcama Takvimi
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-[#8E8E93] mr-1">Az</span>
          {colors.slice(0, 5).map((color, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="text-[11px] text-[#8E8E93] ml-1">Çok</span>
        </div>
      </div>

      {/* Month Labels */}
      <div className="flex mb-1 ml-8">
        {calendarData.months.map((month, idx) => (
          <div
            key={idx}
            className="text-[10px] font-medium text-[#8E8E93]"
            style={{
              marginLeft: idx === 0 ? `${month.weekIndex * 14}px` : undefined,
              width: `${14 * 4}px`,
            }}
          >
            {month.name}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="flex gap-1">
        {/* Day labels */}
        <div className="flex flex-col gap-1 pr-1">
          {DAY_NAMES.map((day, i) => (
            <div
              key={day}
              className="h-3 text-[9px] font-medium text-[#8E8E93] flex items-center"
              style={{ visibility: i % 2 === 0 ? 'visible' : 'hidden' }}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Weeks */}
        <div className="flex gap-1 overflow-x-auto pb-2">
          {calendarData.weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-1">
              {week.map((day) => (
                <div
                  key={day.date}
                  className={`w-3 h-3 rounded-sm cursor-pointer transition-all duration-200 hover:scale-125 hover:ring-2 hover:ring-[#007AFF]/50 ${
                    !day.isCurrentPeriod ? 'opacity-30' : ''
                  }`}
                  style={{ backgroundColor: colors[day.intensity] }}
                  onClick={() => day.isCurrentPeriod && setSelectedDay(day)}
                  title={`${day.dateObj.toLocaleDateString('tr-TR')}: ${formatCurrency(day.spending)}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-black/5 dark:border-white/10">
        <div className="text-center">
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
            Aktif Gün
          </div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
            {calendarData.stats.daysWithSpending}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
            Günlük Ort.
          </div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
            {formatCurrency(calendarData.stats.avgDaily)}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
            En Yoğun
          </div>
          <div className="text-[17px] font-bold text-[#FF3B30]">
            {formatCurrency(calendarData.stats.maxDay.amount)}
          </div>
        </div>
      </div>

      {/* Day Details Modal */}
      {selectedDay && (
        <DayDetailsModal
          day={selectedDay}
          onClose={() => setSelectedDay(null)}
          averageDaily={calendarData.stats.avgDaily}
        />
      )}
    </div>
  );
};
