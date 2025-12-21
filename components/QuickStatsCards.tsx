import React from 'react';
import { Calendar, Wallet, Target, Activity } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import { ReportData } from '../types';
import { GlassEffect } from './ui/GlassEffect';
import { Text } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';

interface QuickStatsCardsProps {
  reportData: ReportData;
}

interface StatConfig {
  id: string;
  label: string;
  value: number;
  format: 'currency' | 'integer' | 'percentage';
  icon: React.FC<{ size?: number; color?: string }>;
  iconColor: string;
  iconBg: string;
  prefix?: string;
  ariaLabel: string;
}

export const QuickStatsCards: React.FC<QuickStatsCardsProps> = ({ reportData }) => {
  const { totalSpent, categories, startDate, endDate } = reportData;

  const startDateObj = new Date(startDate);
  const endDateObj = new Date(endDate);
  const totalDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysPassed = Math.ceil((new Date().getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24));
  const effectiveDays = Math.max(0, Math.min(daysPassed, totalDays));

  const dailyAverage = effectiveDays > 0 ? totalSpent / effectiveDays : 0;
  const transactionCount = categories?.reduce((sum, cat) => sum + (cat?.transactions?.length || 0), 0) || 0;
  const avgPerTransaction = transactionCount > 0 ? totalSpent / transactionCount : 0;

  const topCategory = categories?.length > 0
    ? [...categories].sort((a, b) => b.totalAmount - a.totalAmount)[0]
    : null;
  const topCategoryPercentage = (topCategory && totalSpent > 0)
    ? (topCategory.totalAmount / totalSpent) * 100
    : 0;

  const stats: StatConfig[] = [
    {
      id: 'daily_avg',
      label: 'GÜNLÜK ORT.',
      value: dailyAverage,
      format: 'currency',
      icon: Calendar,
      iconColor: '#007AFF',
      iconBg: 'rgba(0, 122, 255, 0.12)',
      ariaLabel: `Günlük ortalama harcama: ${dailyAverage.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}`,
    },
    {
      id: 'transactions',
      label: 'İŞLEM SAYISI',
      value: transactionCount,
      format: 'integer',
      icon: Activity,
      iconColor: '#AF52DE',
      iconBg: 'rgba(175, 82, 222, 0.12)',
      ariaLabel: `Toplam işlem sayısı: ${transactionCount}`,
    },
    {
      id: 'avg_transaction',
      label: 'İŞLEM BAŞINA',
      value: avgPerTransaction,
      format: 'currency',
      icon: Wallet,
      iconColor: '#FF9500',
      iconBg: 'rgba(255, 149, 0, 0.12)',
      ariaLabel: `İşlem başına ortalama: ${avgPerTransaction.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}`,
    },
    {
      id: 'top_cat',
      label: (topCategory?.categoryName || 'ZİRVE').toUpperCase(),
      value: topCategoryPercentage,
      format: 'percentage',
      icon: Target,
      iconColor: '#34C759',
      iconBg: 'rgba(52, 199, 89, 0.12)',
      prefix: '%',
      ariaLabel: `En yüksek kategori ${topCategory?.categoryName || 'yok'}: yüzde ${topCategoryPercentage.toFixed(1)}`,
    },
  ];

  return (
    <div
      className="grid grid-cols-2 gap-2"
      role="region"
      aria-label="Hızlı istatistikler"
    >
      {stats.map((stat, index) => (
        <GlassEffect
          key={stat.id}
          as="article"
          variant="regular"
          interactive
          className="p-3 group"
          aria-label={stat.ariaLabel}
        >
          {/* Icon */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center mb-2 transition-transform group-hover:scale-110"
            style={{ backgroundColor: stat.iconBg }}
          >
            <AccessibleIcon size={16}>
              <stat.icon size={16} color={stat.iconColor} />
            </AccessibleIcon>
          </div>

          {/* Label */}
          <Text
            variant="caption2"
            color="tertiary"
            className="block mb-0.5 tracking-widest truncate uppercase leading-none font-bold"
          >
            {stat.label}
          </Text>

          {/* Value */}
          <div className="h-7 flex items-end">
            <AnimatedCounter
              value={stat.value}
              format={stat.format}
              prefix={stat.prefix || ''}
              delay={index * 100}
              className="text-[18px] font-black tracking-tighter text-gray-900 dark:text-white leading-none"
            />
          </div>
        </GlassEffect>
      ))}
    </div>
  );
};

export default QuickStatsCards;
