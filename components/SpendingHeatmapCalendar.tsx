import React, { useMemo, useState, useEffect } from 'react';
import { X, Calendar } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

interface SpendingHeatmapCalendarProps {
  reportData: ReportData;
}

interface DayData {
  date: Date;
  dateStr: string;
  amount: number;
  transactionCount: number;
  intensity: number;
  isCurrentPeriod: boolean;
  dayOfMonth: number;
}

interface DayDetailsModalProps {
  day: DayData;
  onClose: () => void;
  averageDaily: number;
}

// Intensity colors following iOS palette
const INTENSITY_COLORS = {
  light: [
    'bg-[#F5F5F7]',        // 0 - no spending
    'bg-[#D1FAE5]',        // 1 - very low
    'bg-[#6EE7B7]',        // 2 - low
    'bg-[#34D399]',        // 3 - medium
    'bg-[#10B981]',        // 4 - high
    'bg-[#059669]',        // 5 - very high
  ],
  dark: [
    'bg-[#2C2C2E]',
    'bg-[#064E3B]',
    'bg-[#065F46]',
    'bg-[#047857]',
    'bg-[#059669]',
    'bg-[#10B981]',
  ],
};

const DayDetailsModal: React.FC<DayDetailsModalProps> = ({ day, onClose, averageDaily }) => {
  const isAboveAverage = day.amount > averageDaily;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-[#1C1C1E] rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-white/20 dark:border-white/10 mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/10">
          <div>
            <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
              {day.date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
            </div>
            <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
              {day.date.toLocaleDateString('tr-TR', { weekday: 'long' })}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors"
          >
            <X className="w-5 h-5 text-[#6E6E73] dark:text-[#8E8E93]" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <div className="text-center mb-4">
            <div className="text-[32px] font-bold text-[#1D1D1F] dark:text-white">
              {formatCurrency(day.amount)}
            </div>
            <div
              className={`text-[13px] font-medium ${isAboveAverage ? 'text-ios-orange' : 'text-ios-green'
                }`}
            >
              {isAboveAverage
                ? `Günlük ortalamadan ${formatCurrency(day.amount - averageDaily)} fazla`
                : `Günlük ortalamadan ${formatCurrency(averageDaily - day.amount)} az`}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl">
            <span className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">İşlem sayısı</span>
            <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
              {day.transactionCount}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const WEEKDAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export const SpendingHeatmapCalendar: React.FC<SpendingHeatmapCalendarProps> = ({ reportData }) => {
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains('dark'));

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

  const { calendarData, maxAmount, averageDaily, weeks } = useMemo(() => {
    const { categories, startDate, endDate } = reportData;
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Build daily spending map
    const dailySpending: Record<string, { amount: number; count: number }> = {};

    categories.forEach((cat) => {
      cat.transactions.forEach((tx) => {
        const dateKey = tx.date.split('T')[0];
        if (!dailySpending[dateKey]) {
          dailySpending[dateKey] = { amount: 0, count: 0 };
        }
        dailySpending[dateKey].amount += -tx.amount / 1000;
        dailySpending[dateKey].count++;
      });
    });

    // Generate calendar days
    const days: DayData[] = [];
    const current = new Date(start);

    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const spending = dailySpending[dateStr] || { amount: 0, count: 0 };

      days.push({
        date: new Date(current),
        dateStr,
        amount: spending.amount,
        transactionCount: spending.count,
        intensity: 0,
        isCurrentPeriod: true,
        dayOfMonth: current.getDate(),
      });

      current.setDate(current.getDate() + 1);
    }

    // Calculate intensity levels
    const amounts = days.map((d) => d.amount).filter((a) => a > 0);
    const maxAmt = Math.max(...amounts, 1);
    const avg = amounts.length > 0 ? amounts.reduce((a, b) => a + b, 0) / amounts.length : 0;

    days.forEach((day) => {
      if (day.amount === 0) {
        day.intensity = 0;
      } else {
        const ratio = day.amount / maxAmt;
        day.intensity = Math.min(Math.ceil(ratio * 5), 5);
      }
    });

    // Group into weeks
    const weekGroups: DayData[][] = [];
    let currentWeek: DayData[] = [];

    // Pad start of first week
    if (days.length === 0) return { calendarData: [], maxAmount: 0, averageDaily: 0, weeks: [] };

    const firstDayOfWeek = (days[0].date.getDay() + 6) % 7; // Monday = 0
    for (let i = 0; i < firstDayOfWeek; i++) {
      currentWeek.push({
        date: new Date(0),
        dateStr: '',
        amount: 0,
        transactionCount: 0,
        intensity: -1,
        isCurrentPeriod: false,
        dayOfMonth: 0,
      });
    }

    days.forEach((day) => {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weekGroups.push(currentWeek);
        currentWeek = [];
      }
    });

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push({
          date: new Date(0),
          dateStr: '',
          amount: 0,
          transactionCount: 0,
          intensity: -1,
          isCurrentPeriod: false,
          dayOfMonth: 0,
        });
      }
      weekGroups.push(currentWeek);
    }

    return { calendarData: days, maxAmount: maxAmt, averageDaily: avg, weeks: weekGroups };
  }, [reportData]);

  const intensityColors = isDarkMode ? INTENSITY_COLORS.dark : INTENSITY_COLORS.light;

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#6E6E73]" />
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            Günlük Harcama Haritası
          </span>
        </div>
      </div>

      {/* GitHub-style Heatmap Grid */}
      <div className="flex gap-[3px]">
        {/* Weekday Labels - Vertical */}
        <div className="flex flex-col gap-[3px] mr-1">
          {['', 'Pzt', '', 'Çar', '', 'Cum', ''].map((day, idx) => (
            <div
              key={idx}
              className="h-[11px] text-[9px] font-medium text-[#8E8E93] flex items-center"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Columns (weeks) */}
        <div className="flex gap-[3px] overflow-x-auto">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-[3px]">
              {week.map((day, dayIndex) => {
                if (day.intensity === -1) {
                  return (
                    <div
                      key={`empty-${weekIndex}-${dayIndex}`}
                      className="w-[11px] h-[11px] rounded-sm"
                    />
                  );
                }

                return (
                  <button
                    key={day.dateStr}
                    onClick={() => day.isCurrentPeriod && setSelectedDay(day)}
                    disabled={!day.isCurrentPeriod}
                    title={`${day.date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}: ${formatCurrency(day.amount)}`}
                    className={`w-[11px] h-[11px] rounded-sm transition-all ${intensityColors[day.intensity]
                      } ${day.isCurrentPeriod
                        ? 'hover:ring-1 hover:ring-ios-blue/50 cursor-pointer'
                        : 'opacity-30'
                      }`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-black/5 dark:border-white/10">
        <span className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93]">Az</span>
        <div className="flex gap-[3px]">
          {intensityColors.map((color, index) => (
            <div
              key={index}
              className={`w-[11px] h-[11px] rounded-sm ${color}`}
            />
          ))}
        </div>
        <span className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93]">Çok</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-black/5 dark:border-white/10">
        <div>
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
            En Yüksek Gün
          </div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
            {formatCurrency(maxAmount)}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
            Günlük Ortalama
          </div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
            {formatCurrency(averageDaily)}
          </div>
        </div>
      </div>

      {/* Modal */}
      {selectedDay && (
        <DayDetailsModal
          day={selectedDay}
          onClose={() => setSelectedDay(null)}
          averageDaily={averageDaily}
        />
      )}
    </div>
  );
};

export default SpendingHeatmapCalendar;
