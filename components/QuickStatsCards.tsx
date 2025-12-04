import React from 'react';
import { TrendingDown, ShoppingCart, Calendar, BarChart3, Zap, Target } from 'lucide-react';
import { formatCurrency } from '../utils';
import { ReportData } from '../types';

interface QuickStatsCardsProps {
  reportData: ReportData;
}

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
      gradient: 'from-emerald-500 via-teal-500 to-cyan-600',
      iconBg: 'bg-emerald-500/20',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      detail: `${daysDiff} gün`,
      glow: 'shadow-emerald-500/20'
    },
    {
      label: 'En Büyük İşlem',
      value: formatCurrency(largestTransaction),
      icon: Zap,
      gradient: 'from-orange-500 via-red-500 to-rose-600',
      iconBg: 'bg-orange-500/20',
      iconColor: 'text-orange-600 dark:text-orange-400',
      detail: largestPayee.length > 15 ? largestPayee.substring(0, 15) + '...' : largestPayee,
      glow: 'shadow-orange-500/20'
    },
    {
      label: 'Ortalama İşlem',
      value: formatCurrency(avgTransactionSize),
      icon: BarChart3,
      gradient: 'from-blue-500 via-indigo-500 to-purple-600',
      iconBg: 'bg-blue-500/20',
      iconColor: 'text-blue-600 dark:text-blue-400',
      detail: `${transactionCount} işlem`,
      glow: 'shadow-blue-500/20'
    },
    {
      label: 'En Aktif Kategori',
      value: mostActiveCategory,
      icon: Target,
      gradient: 'from-purple-500 via-fuchsia-500 to-pink-600',
      iconBg: 'bg-purple-500/20',
      iconColor: 'text-purple-600 dark:text-purple-400',
      detail: `${categoryTransactionCounts[0]?.count || 0} işlem`,
      glow: 'shadow-purple-500/20'
    },
    {
      label: 'Harcama Yapılan Gün',
      value: `${uniqueDays}/${daysDiff}`,
      icon: Calendar,
      gradient: 'from-violet-500 via-purple-600 to-indigo-700',
      iconBg: 'bg-violet-500/20',
      iconColor: 'text-violet-600 dark:text-violet-400',
      detail: `${Math.round((uniqueDays / daysDiff) * 100)}% aktif`,
      glow: 'shadow-violet-500/20'
    },
    {
      label: 'Toplam İşlem',
      value: transactionCount.toString(),
      icon: ShoppingCart,
      gradient: 'from-amber-500 via-orange-400 to-yellow-600',
      iconBg: 'bg-amber-500/20',
      iconColor: 'text-amber-600 dark:text-amber-400',
      detail: `${(transactionCount / uniqueDays).toFixed(1)} işlem/gün`,
      glow: 'shadow-amber-500/20'
    }
  ];

  return (
    <div className="mb-6">
      <div className="flex items-center mb-3 px-1">
        <BarChart3 className="w-4 h-4 text-slate-600 dark:text-zinc-400 mr-2" />
        <h2 className="text-sm font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
          Hızlı İstatistikler
        </h2>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`bg-white/70 dark:bg-zinc-900/60 backdrop-blur-xl border border-white/60 dark:border-white/5 rounded-2xl p-4 shadow-lg ${stat.glow} dark:shadow-black/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl group relative overflow-hidden`}
          >
            {/* Animated gradient blob */}
            <div className={`absolute -top-12 -right-12 w-24 h-24 bg-gradient-to-br ${stat.gradient} opacity-10 dark:opacity-20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700`}></div>

            {/* Icon */}
            <div className={`${stat.iconBg} w-10 h-10 rounded-xl flex items-center justify-center mb-3 backdrop-blur-sm relative z-10`}>
              <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
            </div>

            {/* Content */}
            <div className="relative z-10">
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1 text-slate-600 dark:text-zinc-400">
                {stat.label}
              </div>
              <div className="text-lg font-black tracking-tight text-slate-900 dark:text-white mb-0.5 leading-none">
                {stat.value}
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-500 truncate">
                {stat.detail}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
