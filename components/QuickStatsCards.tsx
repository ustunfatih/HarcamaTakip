import React from 'react';
import { TrendingUp, TrendingDown, Calendar, Wallet, Target, Activity } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import { ReportData } from '../types';

interface QuickStatsCardsProps {
  reportData: ReportData;
}

export const QuickStatsCards: React.FC<QuickStatsCardsProps> = ({ reportData }) => {
  const { totalSpent, categories, startDate, endDate } = reportData;

  // Calculate stats
  const startDateObj = new Date(startDate);
  const endDateObj = new Date(endDate);
  const totalDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysPassed = Math.ceil((new Date().getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24));
  const effectiveDays = Math.min(daysPassed, totalDays);

  const dailyAverage = effectiveDays > 0 ? totalSpent / effectiveDays : 0;
  const transactionCount = categories.reduce((sum, cat) => sum + cat.transactions.length, 0);
  const avgPerTransaction = transactionCount > 0 ? totalSpent / transactionCount : 0;
  const topCategory = categories.length > 0 ? categories[0] : null;
  const topCategoryPercentage = topCategory ? (topCategory.totalAmount / totalSpent) * 100 : 0;

  const stats = [
    {
      id: 'daily_avg',
      label: 'Günlük Ortalama',
      value: dailyAverage,
      format: 'currency' as const,
      icon: Calendar,
      color: {
        bg: 'bg-ios-blue/10 dark:bg-ios-blue/20',
        text: 'text-ios-blue',
        icon: 'text-ios-blue',
      },
    },
    {
      id: 'transactions',
      label: 'İşlem Sayısı',
      value: transactionCount,
      format: 'integer' as const,
      icon: Activity,
      color: {
        bg: 'bg-ios-purple/10 dark:bg-ios-purple/20',
        text: 'text-ios-purple',
        icon: 'text-ios-purple',
      },
    },
    {
      id: 'avg_transaction',
      label: 'İşlem Başına',
      value: avgPerTransaction,
      format: 'currency' as const,
      icon: Wallet,
      color: {
        bg: 'bg-ios-orange/10 dark:bg-ios-orange/20',
        text: 'text-ios-orange',
        icon: 'text-ios-orange',
      },
    },
    {
      id: 'top_category',
      label: topCategory?.categoryName || 'En Yüksek',
      value: topCategoryPercentage,
      format: 'percentage' as const,
      icon: Target,
      color: {
        bg: 'bg-ios-green/10 dark:bg-ios-green/20',
        text: 'text-ios-green',
        icon: 'text-ios-green',
      },
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3">
      {stats.map((stat, index) => (
        <div
          key={stat.id}
          className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-4 hover:shadow-card transition-shadow"
        >
          {/* Icon */}
          <div className={`${stat.color.bg} w-10 h-10 rounded-xl flex items-center justify-center mb-3`}>
            <stat.icon className={`w-5 h-5 ${stat.color.icon}`} />
          </div>

          {/* Label */}
          <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider mb-1 truncate">
            {stat.label}
          </div>

          {/* Value */}
          <AnimatedCounter
            value={stat.value}
            format={stat.format}
            decimals={stat.format === 'percentage' ? 1 : 0}
            delay={index * 100}
            className={`text-[20px] font-bold ${stat.color.text}`}
          />
        </div>
      ))}
    </div>
  );
};

export default QuickStatsCards;
