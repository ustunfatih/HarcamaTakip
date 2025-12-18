import React, { useState, useEffect, useMemo } from 'react';
import { YNABService } from '../services/ynabService';
import { FuturePaymentMonth, FutureCategoryBreakdown, YNABScheduledTransaction, ExpandedScheduledTransaction } from '../types';
import { FuturePaymentsChart, MonthDetail } from './FuturePaymentsChart';
import { formatCurrency } from '../utils';
import { Loader2, Calendar, TrendingUp, AlertTriangle, RefreshCw } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

interface GelecekTabProps {
  token: string;
  budgetId: string;
  selectedFlag: string;
  accountId: string;
}

// Category colors (same as FuturePaymentsChart for consistency)
const CATEGORY_COLORS = [
  '#007AFF', '#FF9500', '#34C759', '#FF3B30', '#AF52DE',
  '#5856D6', '#FF2D55', '#00C7BE', '#FFD60A', '#8E8E93',
];

const MONTH_NAMES = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export const GelecekTab: React.FC<GelecekTabProps> = ({ token, budgetId, selectedFlag, accountId }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scheduledTransactions, setScheduledTransactions] = useState<YNABScheduledTransaction[]>([]);
  const [expandedTransactions, setExpandedTransactions] = useState<ExpandedScheduledTransaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<FuturePaymentMonth | null>(null);
  const [monthsAhead, setMonthsAhead] = useState<number>(6);

  // Fetch scheduled transactions
  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const service = new YNABService(token);
      const scheduled = await service.getScheduledTransactions(budgetId, accountId, selectedFlag || null);
      setScheduledTransactions(scheduled);

      // Expand into individual occurrences
      const expanded = service.expandScheduledTransactions(scheduled, monthsAhead);
      setExpandedTransactions(expanded);
    } catch (err: any) {
      setError(err.message || 'Planlanmış işlemler yüklenirken hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token && budgetId) {
      fetchData();
    }
  }, [token, budgetId, selectedFlag, accountId, monthsAhead]);

  // Build monthly data from expanded transactions
  const monthlyData = useMemo((): FuturePaymentMonth[] => {
    if (expandedTransactions.length === 0) return [];

    // Group by month
    const monthMap: Record<string, { transactions: ExpandedScheduledTransaction[]; total: number }> = {};

    expandedTransactions.forEach(t => {
      // Only include outflows (negative amounts = expenses)
      if (t.amount >= 0) return;

      const date = new Date(t.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthMap[monthKey]) {
        monthMap[monthKey] = { transactions: [], total: 0 };
      }

      monthMap[monthKey].transactions.push(t);
      monthMap[monthKey].total += Math.abs(t.amount) / 1000;
    });

    // Convert to array and sort by date
    const months = Object.keys(monthMap).sort();

    return months.map(monthKey => {
      const [year, monthNum] = monthKey.split('-').map(Number);
      const data = monthMap[monthKey];

      // Group by category
      const categoryMap: Record<string, FutureCategoryBreakdown> = {};

      data.transactions.forEach((t, idx) => {
        const catName = t.category_name || 'Kategorisiz';
        const catId = t.category_id || 'uncategorized';

        if (!categoryMap[catId]) {
          categoryMap[catId] = {
            categoryId: catId,
            categoryName: catName,
            amount: 0,
            color: CATEGORY_COLORS[Object.keys(categoryMap).length % CATEGORY_COLORS.length],
            transactions: [],
          };
        }

        categoryMap[catId].amount += Math.abs(t.amount) / 1000;
        categoryMap[catId].transactions.push(t);
      });

      // Sort categories by amount descending
      const categories = Object.values(categoryMap).sort((a, b) => b.amount - a.amount);

      return {
        month: monthKey,
        label: `${MONTH_NAMES[monthNum - 1]} ${year}`,
        total: data.total,
        categories,
      };
    });
  }, [expandedTransactions]);

  // Build category color map for consistency
  const categoryColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    const allCategories = new Set<string>();

    monthlyData.forEach(month => {
      month.categories.forEach(cat => {
        allCategories.add(cat.categoryName);
      });
    });

    Array.from(allCategories).forEach((cat, index) => {
      map[cat] = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
    });

    return map;
  }, [monthlyData]);

  // Summary stats
  const stats = useMemo(() => {
    const totalUpcoming = monthlyData.reduce((sum, m) => sum + m.total, 0);
    const avgMonthly = monthlyData.length > 0 ? totalUpcoming / monthlyData.length : 0;
    const recurringCount = expandedTransactions.filter(t => t.isRecurring && t.amount < 0).length;
    const oneTimeCount = expandedTransactions.filter(t => !t.isRecurring && t.amount < 0).length;

    // Find month with highest spending
    const maxMonth = monthlyData.reduce((max, m) => m.total > max.total ? m : max, { total: 0, label: '-' } as FuturePaymentMonth);

    return {
      totalUpcoming,
      avgMonthly,
      recurringCount,
      oneTimeCount,
      maxMonth,
      monthCount: monthlyData.length,
    };
  }, [monthlyData, expandedTransactions]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#007AFF] mb-4" />
        <div className="text-[15px] text-[#6E6E73] dark:text-[#8E8E93]">
          Planlanmış ödemeler yükleniyor...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-[#FF3B30]/10 border border-[#FF3B30]/20 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#FF3B30] flex-shrink-0 mt-0.5" />
          <div>
            <div className="text-[15px] font-semibold text-[#FF3B30] mb-1">Hata</div>
            <div className="text-[13px] text-[#FF3B30]/80">{error}</div>
            <button
              onClick={fetchData}
              className="mt-3 flex items-center gap-2 text-[13px] font-medium text-[#007AFF]"
            >
              <RefreshCw className="w-4 h-4" />
              Tekrar Dene
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel rounded-[16px] p-5 shadow-glass dark:shadow-glass-dark">
          <div className="text-[11px] font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">
            Toplam Beklenen
          </div>
          <AnimatedCounter
            value={stats.totalUpcoming}
            format="currency"
            className="text-[22px] sm:text-[26px] font-bold tracking-tight text-dssLabel dark:text-white leading-none"
          />
          <div className="text-[11px] text-[#8E8E93] mt-1">
            {stats.monthCount} ay
          </div>
        </div>
        <div className="glass-panel rounded-[16px] p-5 shadow-glass dark:shadow-glass-dark">
          <div className="text-[11px] font-bold uppercase tracking-wider text-dssSecondaryLabel mb-1">
            Aylık Ortalama
          </div>
          <AnimatedCounter
            value={stats.avgMonthly}
            format="currency"
            className="text-[22px] sm:text-[26px] font-bold tracking-tight text-dssLabel dark:text-white leading-none"
          />
          <div className="text-[11px] text-[#8E8E93] mt-1">
            {stats.recurringCount} tekrarlayan
          </div>
        </div>
      </div>

      {/* Period Selector */}
      <div className="flex items-center justify-center gap-2">
        {[3, 6, 12].map((months) => (
          <button
            key={months}
            onClick={() => setMonthsAhead(months)}
            className={`px-4 h-[32px] rounded-full text-[13px] font-medium transition-all ${monthsAhead === months
                ? 'bg-[#007AFF] text-white'
                : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#8E8E93]'
              }`}
          >
            {months} Ay
          </button>
        ))}
      </div>

      {/* Main Chart */}
      <FuturePaymentsChart
        monthlyData={monthlyData}
        onMonthSelect={setSelectedMonth}
        selectedMonth={selectedMonth}
      />

      {/* Selected Month Detail */}
      {selectedMonth && (
        <MonthDetail
          month={selectedMonth}
          categoryColorMap={categoryColorMap}
          onClose={() => setSelectedMonth(null)}
        />
      )}

      {/* Quick Stats */}
      {monthlyData.length > 0 && !selectedMonth && (
        <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-4">
          <div className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-3">
            Özet Bilgiler
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#FF9500]" />
                <span className="text-[14px] text-[#1D1D1F] dark:text-white">En Yüksek Ay</span>
              </div>
              <div className="text-right">
                <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white">
                  {stats.maxMonth.label}
                </div>
                <div className="text-[12px] text-[#6E6E73] dark:text-[#8E8E93]">
                  {formatCurrency(stats.maxMonth.total)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#34C759]" />
                <span className="text-[14px] text-[#1D1D1F] dark:text-white">Tekrarlayan Ödemeler</span>
              </div>
              <span className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white">
                {stats.recurringCount}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#007AFF]" />
                <span className="text-[14px] text-[#1D1D1F] dark:text-white">Tek Seferlik</span>
              </div>
              <span className="text-[14px] font-semibold text-[#1D1D1F] dark:text-white">
                {stats.oneTimeCount}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {monthlyData.length === 0 && (
        <div className="text-center py-8">
          <Calendar className="w-16 h-16 mx-auto text-[#8E8E93] mb-4 opacity-50" />
          <div className="text-[17px] font-semibold text-[#1D1D1F] dark:text-white mb-2">
            Planlanmış Ödeme Bulunamadı
          </div>
          <div className="text-[14px] text-[#6E6E73] dark:text-[#8E8E93] max-w-[280px] mx-auto">
            {selectedFlag ?
              'Seçili filtre için planlanmış ödeme yok. Farklı bir filtre deneyin.' :
              'YNAB\'da planlanmış işlem bulunmuyor. Tekrarlayan ödemelerinizi ekleyin.'}
          </div>
        </div>
      )}
    </div>
  );
};

export default GelecekTab;
