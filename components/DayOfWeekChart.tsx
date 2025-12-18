import React, { useMemo, useState } from 'react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { Calendar } from 'lucide-react';

interface DayOfWeekChartProps {
  reportData: ReportData;
}

const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAY_FULL_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export const DayOfWeekChart: React.FC<DayOfWeekChartProps> = ({ reportData }) => {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // Extract categories safely - hooks must be called unconditionally
  const categories = reportData?.categories || [];

  const dayData = useMemo(() => {
    // If we have pre-aggregated stats (from a shared report), use them
    if (reportData.dayOfWeekStats && reportData.dayOfWeekStats.length === 7) {
      const spending = reportData.dayOfWeekStats;
      const maxSpending = Math.max(...spending, 1);

      return DAY_NAMES.map((name, index) => ({
        name,
        fullName: DAY_FULL_NAMES[index],
        amount: spending[index],
        count: 0, // Transaction counts aren't preserved in shared maps to save space
        percentage: (spending[index] / maxSpending) * 100,
        isWeekend: index === 0 || index === 6,
      }));
    }

    const spending = Array(7).fill(0);
    const transactionCounts = Array(7).fill(0);

    categories.forEach((cat) => {
      if (cat.transactions && Array.isArray(cat.transactions)) {
        cat.transactions.forEach((tx) => {
          if (tx.date) {
            // Safer date parsing to avoid timezone-related day shifts
            const parts = tx.date.split('-').map(Number);
            if (parts.length === 3) {
              const d = new Date(parts[0], parts[1] - 1, parts[2]);
              const dayOfWeek = d.getDay();
              const amount = typeof tx.amount === 'number' ? -tx.amount / 1000 : 0;
              spending[dayOfWeek] += amount;
              transactionCounts[dayOfWeek]++;
            }
          }
        });
      }
    });

    const maxSpending = Math.max(...spending, 1);

    return DAY_NAMES.map((name, index) => ({
      name,
      fullName: DAY_FULL_NAMES[index],
      amount: spending[index],
      count: transactionCounts[index],
      percentage: (spending[index] / maxSpending) * 100,
      isWeekend: index === 0 || index === 6,
    }));
  }, [categories]);

  const totalSpending = dayData.reduce((sum, d) => sum + d.amount, 0);
  const averageDaily = totalSpending / 7;
  const totalTransactions = dayData.reduce((sum, d) => sum + d.count, 0);

  // Handle null/undefined reportData - after hooks
  if (!reportData || !reportData.categories) {
    return (
      <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 text-center py-8">
        <Calendar className="w-12 h-12 mx-auto text-[#8E8E93] mb-3 opacity-50" />
        <div className="text-[14px] text-[#6E6E73] dark:text-[#8E8E93]">
          Veri yükleniyor...
        </div>
      </div>
    );
  }

  // Show empty state if no transactions (only if not a shared view with pre-aggregated data)
  const isSharedWithData = reportData.dayOfWeekStats && reportData.dayOfWeekStats.some(s => s > 0);
  if (totalTransactions === 0 && !isSharedWithData) {
    return (
      <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 text-center py-8">
        <Calendar className="w-12 h-12 mx-auto text-[#8E8E93] mb-3 opacity-50" />
        <div className="text-[15px] font-medium text-[#1D1D1F] dark:text-white mb-1">
          İşlem Bulunamadı
        </div>
        <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
          Seçilen dönemde işlem yok.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            Haftalık Dağılım
          </span>
        </div>
        <span className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
          Ort: {formatCurrency(averageDaily)}
        </span>
      </div>

      {/* Bar Chart */}
      <div className="flex items-end justify-between gap-2 mb-4">
        {dayData.map((day, index) => {
          const isSelected = selectedDay === index;

          // Dynamic color based on spending intensity
          // 0-30%: Grayish blue (Tertiary Label equivalent)
          // 31-60%: Soft Sky Blue
          // 61-85%: Medium Blue
          // 86-100%: Deep Blue
          const getBarColor = (perc: number) => {
            if (perc < 30) return 'bg-[#A2A2A7] dark:bg-[#636366]'; // Grayish blue
            if (perc < 60) return 'bg-[#7DD3FC]'; // Soft Sky Blue (Tailwind sky-300)
            if (perc < 85) return 'bg-[#007AFF]'; // iOS Blue
            return 'bg-[#0055B3]'; // Darker Blue
          };

          const barColor = getBarColor(day.percentage);
          const shadowColor = day.percentage < 30 ? '#A2A2A740' : day.percentage < 60 ? '#7DD3FC40' : '#007AFF40';

          // Calculate bar height in pixels (max 100px)
          const maxBarHeight = 100;
          const barHeight = Math.max((day.percentage / 100) * maxBarHeight, 8);

          return (
            <button
              key={day.name}
              onClick={() => setSelectedDay(isSelected ? null : index)}
              className={`flex-1 flex flex-col items-center group touch-none ios-active pt-2 pb-1 rounded-lg transition-all ${isSelected ? 'bg-[#F5F5F7] dark:bg-[#2C2C2E]' : 'hover:bg-[#F5F5F7]/50 dark:hover:bg-[#2C2C2E]/50'
                }`}
            >
              {/* Bar Container - fixed height */}
              <div className="w-full h-[100px] flex items-end justify-center px-1">
                <div
                  className={`w-full max-w-[32px] rounded-t-lg transition-all duration-500 ${barColor} ${isSelected ? 'opacity-100 scale-x-105' : 'opacity-90'
                    }`}
                  style={{
                    height: `${barHeight}px`,
                    boxShadow: isSelected ? `0 4px 12px ${shadowColor}` : 'none',
                  }}
                />
              </div>

              {/* Day Label */}
              <span
                className={`text-[11px] font-semibold transition-colors ${isSelected
                  ? 'text-[#1D1D1F] dark:text-white'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
                  }`}
              >
                {day.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Detail */}
      {selectedDay !== null && (
        <div className="p-4 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl animate-fade-in">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                {dayData[selectedDay].fullName}
              </div>
              <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                {dayData[selectedDay].count > 0 ? `${dayData[selectedDay].count} işlem` : `Toplam harcama`}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[20px] font-bold text-[#1D1D1F] dark:text-white">
                {formatCurrency(dayData[selectedDay].amount)}
              </div>
              <div
                className={`text-[12px] font-medium ${dayData[selectedDay].amount > averageDaily
                  ? 'text-ios-orange'
                  : 'text-ios-green'
                  }`}
              >
                {dayData[selectedDay].amount > averageDaily ? 'Ortalamanın üstünde' : 'Ortalamanın altında'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-black/5 dark:border-white/10">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#A2A2A7]" />
          <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">Düşük</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#7DD3FC]" />
          <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">Normal</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#007AFF]" />
          <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">Yoğun</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#0055B3]" />
          <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">En Yoğun</span>
        </div>
      </div>
    </div>
  );
};

export default DayOfWeekChart;
