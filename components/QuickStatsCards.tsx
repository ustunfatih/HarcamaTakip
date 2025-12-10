import React from 'react';
import { TrendingDown, ShoppingCart, Calendar, BarChart3, Zap, Target } from 'lucide-react';
import { formatCurrency } from '../utils';
import { ReportData } from '../types';

/**
 * QuickStatsCards - iOS Design System
 *
 * Design principles applied:
 * - Miller's Law: 6 stats chunked into digestible groups
 * - Fitts's Law: Adequate touch targets for potential interactions
 * - iOS Typography: 12px caption, 17px headline, 13px footnote
 * - Liquid Glass: Translucent cards with subtle blur
 * - 8pt Grid: Consistent spacing throughout
 */

interface QuickStatsCardsProps {
  reportData: ReportData;
}

// iOS Color Palette for stat cards
const STAT_COLORS = [
  { accent: '#34C759', bg: 'bg-[#34C759]/10 dark:bg-[#34C759]/20' }, // Green
  { accent: '#FF9500', bg: 'bg-[#FF9500]/10 dark:bg-[#FF9500]/20' }, // Orange
  { accent: '#007AFF', bg: 'bg-[#007AFF]/10 dark:bg-[#007AFF]/20' }, // Blue
  { accent: '#5856D6', bg: 'bg-[#5856D6]/10 dark:bg-[#5856D6]/20' }, // Purple
  { accent: '#AF52DE', bg: 'bg-[#AF52DE]/10 dark:bg-[#AF52DE]/20' }, // Magenta
  { accent: '#FF9500', bg: 'bg-[#FF9500]/10 dark:bg-[#FF9500]/20' }, // Orange
];

export const QuickStatsCards: React.FC<QuickStatsCardsProps> = ({ reportData }) => {
  // Calculate stats
  const startDate = new Date(reportData.startDate);
  const endDate = new Date(reportData.endDate);
  const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  const dailyAverage = reportData.totalSpent / daysDiff;

  // Get all transactions and find largest
  const allTransactions = reportData.categories.flatMap(c => c.transactions);
  const largestTransaction = Math.max(...allTransactions.map(t => -t.amount / 1000));
  const largestPayee = allTransactions.find(t => -t.amount / 1000 === largestTransaction)?.payee_name || 'Bilinmeyen';

  // Count unique days with spending
  const uniqueDays = new Set(allTransactions.map(t => t.date)).size;

  // Total transaction count
  const transactionCount = allTransactions.length;

  // Average transaction size
  const avgTransactionSize = reportData.totalSpent / transactionCount;

  // Most active category (by transaction count)
  const categoryTransactionCounts = reportData.categories.map(c => ({
    name: c.categoryName,
    count: c.transactions.length
  })).sort((a, b) => b.count - a.count);
  const mostActiveCategory = categoryTransactionCounts[0]?.name || '-';

  const stats = [
    {
      label: 'Günlük Ortalama',
      value: formatCurrency(dailyAverage),
      icon: TrendingDown,
      color: STAT_COLORS[0],
      detail: `${daysDiff} gün`
    },
    {
      label: 'En Büyük İşlem',
      value: formatCurrency(largestTransaction),
      icon: Zap,
      color: STAT_COLORS[1],
      detail: largestPayee.length > 15 ? largestPayee.substring(0, 15) + '...' : largestPayee
    },
    {
      label: 'Ortalama İşlem',
      value: formatCurrency(avgTransactionSize),
      icon: BarChart3,
      color: STAT_COLORS[2],
      detail: `${transactionCount} işlem`
    },
    {
      label: 'En Aktif Kategori',
      value: mostActiveCategory.length > 12 ? mostActiveCategory.substring(0, 12) + '...' : mostActiveCategory,
      icon: Target,
      color: STAT_COLORS[3],
      detail: `${categoryTransactionCounts[0]?.count || 0} işlem`
    },
    {
      label: 'Aktif Günler',
      value: `${uniqueDays}/${daysDiff}`,
      icon: Calendar,
      color: STAT_COLORS[4],
      detail: `${Math.round((uniqueDays / daysDiff) * 100)}% aktif`
    },
    {
      label: 'Toplam İşlem',
      value: transactionCount.toString(),
      icon: ShoppingCart,
      color: STAT_COLORS[5],
      detail: `${(transactionCount / uniqueDays).toFixed(1)} işlem/gün`
    }
  ];

  return (
    <div className="mb-6">
      {/* Section Header - iOS Footnote Style */}
      <div className="flex items-center mb-3 px-1">
        <BarChart3 className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93] mr-2" />
        <h2 className="text-[13px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
          Hızlı İstatistikler
        </h2>
      </div>

      {/* Stats Grid - 8pt spacing, responsive layout */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] group relative overflow-hidden"
          >
            {/* Subtle accent glow */}
            <div
              className="absolute -top-8 -right-8 w-20 h-20 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity duration-300"
              style={{ backgroundColor: stat.color.accent }}
            />

            {/* Icon - 40pt container following iOS guidelines */}
            <div className={`${stat.color.bg} w-10 h-10 rounded-xl flex items-center justify-center mb-3 relative z-10`}>
              <stat.icon className="w-5 h-5" style={{ color: stat.color.accent }} />
            </div>

            {/* Content - iOS Typography Scale */}
            <div className="relative z-10">
              {/* Caption - 12px */}
              <div className="text-[12px] font-medium text-[#6E6E73] dark:text-[#8E8E93] mb-1 uppercase tracking-wide">
                {stat.label}
              </div>
              {/* Headline - 17px bold */}
              <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white mb-0.5 leading-tight truncate">
                {stat.value}
              </div>
              {/* Footnote - 13px */}
              <div className="text-[13px] font-normal text-[#AEAEB2] dark:text-[#636366] truncate">
                {stat.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
