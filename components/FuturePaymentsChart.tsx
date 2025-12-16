import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { FuturePaymentMonth, FutureCategoryBreakdown, ExpandedScheduledTransaction } from '../types';
import { formatCurrency } from '../utils';
import { ChevronDown, ChevronUp, RefreshCw, Calendar } from 'lucide-react';

interface FuturePaymentsChartProps {
  monthlyData: FuturePaymentMonth[];
  onMonthSelect?: (month: FuturePaymentMonth | null) => void;
  selectedMonth?: FuturePaymentMonth | null;
}

// Category colors for stacked bars
const CATEGORY_COLORS = [
  '#007AFF', // Blue
  '#FF9500', // Orange
  '#34C759', // Green
  '#FF3B30', // Red
  '#AF52DE', // Purple
  '#5856D6', // Indigo
  '#FF2D55', // Pink
  '#00C7BE', // Teal
  '#FFD60A', // Yellow
  '#8E8E93', // Gray
];

export const FuturePaymentsChart: React.FC<FuturePaymentsChartProps> = ({
  monthlyData,
  onMonthSelect,
  selectedMonth,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  // Get all unique categories across all months for consistent coloring
  const allCategories = useMemo(() => {
    const categorySet = new Set<string>();
    monthlyData.forEach(month => {
      month.categories.forEach(cat => {
        categorySet.add(cat.categoryName);
      });
    });
    return Array.from(categorySet);
  }, [monthlyData]);

  // Assign colors to categories
  const categoryColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    allCategories.forEach((cat, index) => {
      map[cat] = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
    });
    return map;
  }, [allCategories]);

  // Transform data for stacked bar chart
  const chartData = useMemo(() => {
    return monthlyData.map(month => {
      const dataPoint: Record<string, any> = {
        month: month.month,
        label: month.label,
        total: month.total,
        _original: month,
      };

      // Add each category as a separate key for stacking
      month.categories.forEach(cat => {
        dataPoint[cat.categoryName] = Math.abs(cat.amount);
      });

      return dataPoint;
    });
  }, [monthlyData]);

  // Calculate total for all months
  const grandTotal = useMemo(() => {
    return monthlyData.reduce((sum, m) => sum + m.total, 0);
  }, [monthlyData]);

  // Calculate max for Y axis
  const maxMonthly = useMemo(() => {
    return Math.max(...monthlyData.map(m => m.total), 1);
  }, [monthlyData]);

  const handleBarClick = (data: any) => {
    if (data && data._original && onMonthSelect) {
      const clickedMonth = data._original as FuturePaymentMonth;
      if (selectedMonth?.month === clickedMonth.month) {
        onMonthSelect(null);
      } else {
        onMonthSelect(clickedMonth);
      }
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || payload.length === 0) return null;

    const monthData = payload[0]?.payload?._original as FuturePaymentMonth;
    if (!monthData) return null;

    return (
      <div className="bg-white dark:bg-[#2C2C2E] p-3 rounded-xl shadow-xl border border-black/5 dark:border-white/10 min-w-[180px]">
        <div className="text-[13px] font-semibold text-[#1D1D1F] dark:text-white mb-2">
          {monthData.label}
        </div>
        <div className="space-y-1">
          {monthData.categories.slice(0, 5).map((cat, idx) => (
            <div key={cat.categoryId} className="flex justify-between items-center text-[12px]">
              <div className="flex items-center gap-1.5">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: categoryColorMap[cat.categoryName] }}
                />
                <span className="text-[#6E6E73] dark:text-[#8E8E93] truncate max-w-[100px]">
                  {cat.categoryName}
                </span>
              </div>
              <span className="font-medium text-[#1D1D1F] dark:text-white tabular-nums">
                {formatCurrency(Math.abs(cat.amount))}
              </span>
            </div>
          ))}
          {monthData.categories.length > 5 && (
            <div className="text-[11px] text-[#8E8E93] pt-1">
              +{monthData.categories.length - 5} kategori daha
            </div>
          )}
        </div>
        <div className="mt-2 pt-2 border-t border-black/5 dark:border-white/10 flex justify-between">
          <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93]">Toplam</span>
          <span className="text-[14px] font-bold text-[#1D1D1F] dark:text-white">
            {formatCurrency(monthData.total)}
          </span>
        </div>
      </div>
    );
  };

  if (monthlyData.length === 0) {
    return (
      <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-8 text-center">
        <Calendar className="w-12 h-12 mx-auto text-[#8E8E93] mb-3" />
        <div className="text-[15px] font-medium text-[#1D1D1F] dark:text-white mb-1">
          Planlanmış Ödeme Yok
        </div>
        <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
          YNAB'da planlanmış işlem bulunamadı.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            Aylık Ödemeler
          </span>
          <div className="text-[11px] text-[#8E8E93] mt-0.5">
            Önümüzdeki {monthlyData.length} ay
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-[#8E8E93] uppercase">Toplam</div>
          <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
            {formatCurrency(grandTotal)}
          </div>
        </div>
      </div>

      {/* Stacked Bar Chart */}
      <div className="h-48 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 0, left: -20, bottom: 0 }}
            onClick={(e) => e?.activePayload && handleBarClick(e.activePayload[0]?.payload)}
          >
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 10,
                fill: '#8E8E93',
                fontWeight: 500
              }}
              interval={0}
              angle={-45}
              textAnchor="end"
              height={50}
            />
            <YAxis
              hide
              domain={[0, maxMonthly * 1.1]}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'rgba(0,0,0,0.05)' }}
            />
            {allCategories.map((category, index) => (
              <Bar
                key={category}
                dataKey={category}
                stackId="stack"
                fill={categoryColorMap[category]}
                radius={index === allCategories.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                cursor="pointer"
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category Legend */}
      <div className="flex flex-wrap gap-2 pt-3 border-t border-black/5 dark:border-white/10">
        {allCategories.slice(0, 6).map((category) => (
          <div key={category} className="flex items-center gap-1.5">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: categoryColorMap[category] }}
            />
            <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] truncate max-w-[80px]">
              {category}
            </span>
          </div>
        ))}
        {allCategories.length > 6 && (
          <span className="text-[11px] text-[#8E8E93]">
            +{allCategories.length - 6} daha
          </span>
        )}
      </div>

      {/* Tap hint */}
      <div className="text-center mt-3 text-[11px] text-[#8E8E93]">
        Detay için aya dokunun
      </div>
    </div>
  );
};

// Month Detail Component - shows when a month is selected
interface MonthDetailProps {
  month: FuturePaymentMonth;
  categoryColorMap: Record<string, string>;
  onClose: () => void;
}

export const MonthDetail: React.FC<MonthDetailProps> = ({ month, categoryColorMap, onClose }) => {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Sort categories by amount (descending)
  const sortedCategories = useMemo(() => {
    return [...month.categories].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
  }, [month.categories]);

  // Group transactions by payee within each category
  const groupedByPayee = (transactions: ExpandedScheduledTransaction[]) => {
    const groups: Record<string, { payee: string; total: number; count: number; transactions: ExpandedScheduledTransaction[] }> = {};

    transactions.forEach(t => {
      const payee = t.payee_name || 'Bilinmeyen';
      if (!groups[payee]) {
        groups[payee] = { payee, total: 0, count: 0, transactions: [] };
      }
      groups[payee].total += Math.abs(t.amount) / 1000;
      groups[payee].count++;
      groups[payee].transactions.push(t);
    });

    return Object.values(groups).sort((a, b) => b.total - a.total);
  };

  const formatFrequency = (freq: string): string => {
    const map: Record<string, string> = {
      'never': 'Tek seferlik',
      'daily': 'Günlük',
      'weekly': 'Haftalık',
      'everyOtherWeek': '2 Haftada bir',
      'twiceAMonth': 'Ayda 2 kez',
      'every4Weeks': '4 Haftada bir',
      'monthly': 'Aylık',
      'everyOtherMonth': '2 Ayda bir',
      'every3Months': '3 Ayda bir',
      'every4Months': '4 Ayda bir',
      'twiceAYear': 'Yılda 2 kez',
      'yearly': 'Yıllık',
      'everyOtherYear': '2 Yılda bir',
    };
    return map[freq] || freq;
  };

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-300">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-[#007AFF]/10 to-[#5856D6]/10 dark:from-[#007AFF]/20 dark:to-[#5856D6]/20 border-b border-black/5 dark:border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
              {month.label}
            </div>
            <div className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
              {sortedCategories.length} kategori, {sortedCategories.reduce((sum, c) => sum + c.transactions.length, 0)} işlem
            </div>
          </div>
          <div className="text-right">
            <div className="text-[22px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
              {formatCurrency(month.total)}
            </div>
          </div>
        </div>
      </div>

      {/* Categories List */}
      <div className="divide-y divide-black/5 dark:divide-white/10">
        {sortedCategories.map((category) => {
          const isExpanded = expandedCategory === category.categoryId;
          const payeeGroups = groupedByPayee(category.transactions);

          return (
            <div key={category.categoryId}>
              {/* Category Header */}
              <button
                onClick={() => setExpandedCategory(isExpanded ? null : category.categoryId)}
                className="w-full p-4 flex items-center justify-between hover:bg-[#F5F5F7]/50 dark:hover:bg-[#2C2C2E]/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: categoryColorMap[category.categoryName] || '#8E8E93' }}
                  />
                  <div className="text-left">
                    <div className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                      {category.categoryName}
                    </div>
                    <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                      {category.transactions.length} ödeme
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[17px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
                    {formatCurrency(Math.abs(category.amount))}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-[#8E8E93]" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#8E8E93]" />
                  )}
                </div>
              </button>

              {/* Expanded Content - Payee Groups */}
              {isExpanded && (
                <div className="px-4 pb-4 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
                  {payeeGroups.map((group) => (
                    <div
                      key={group.payee}
                      className="bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl p-3"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[14px] font-medium text-[#1D1D1F] dark:text-white truncate max-w-[60%]">
                          {group.payee}
                        </span>
                        <span className="text-[14px] font-bold text-[#1D1D1F] dark:text-white tabular-nums">
                          {formatCurrency(group.total)}
                        </span>
                      </div>
                      {group.transactions.length > 1 ? (
                        <div className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                          {group.count}x ödeme
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                          <span>{new Date(group.transactions[0].date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
                          {group.transactions[0].isRecurring && (
                            <>
                              <RefreshCw className="w-3 h-3" />
                              <span>{formatFrequency(group.transactions[0].frequency)}</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Close Button */}
      <div className="p-4 border-t border-black/5 dark:border-white/10">
        <button
          onClick={onClose}
          className="w-full h-[44px] bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5E7] dark:hover:bg-[#3C3C3E] text-[#1D1D1F] dark:text-white font-semibold rounded-xl transition-colors"
        >
          Kapat
        </button>
      </div>
    </div>
  );
};

export default FuturePaymentsChart;
