import React, { useMemo } from 'react';
import { Calendar, Wallet, Target, Activity, type LucideIcon } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import { ReportData } from '../types';
import { GlassEffect } from './ui/GlassEffect';
import { Text } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';

interface QuickStatsCardsProps {
  reportData: ReportData;
}

type AccentColor = 'blue' | 'cyan' | 'amber' | 'lime';

interface StatConfig {
  id: string;
  label: string;
  value: number;
  format: 'currency' | 'integer' | 'percentage';
  icon: LucideIcon;
  accent: AccentColor;
  prefix?: string;
  ariaLabel: string;
}

const accentStyles: Record<AccentColor, { surface: string; ink: string }> = {
  blue: {
    surface: 'rgba(47, 107, 255, 0.16)',
    ink: 'var(--neo-blue, #2F6BFF)',
  },
  cyan: {
    surface: 'rgba(32, 217, 255, 0.18)',
    ink: 'var(--neo-cyan, #20D9FF)',
  },
  amber: {
    surface: 'rgba(255, 181, 71, 0.2)',
    ink: 'var(--neo-amber, #FFB547)',
  },
  lime: {
    surface: 'rgba(124, 255, 107, 0.18)',
    ink: 'var(--neo-lime, #7CFF6B)',
  },
};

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

  const topCategory = useMemo(
    () => (categories?.length ? [...categories].sort((a, b) => b.totalAmount - a.totalAmount)[0] : null),
    [categories]
  );

  const topCategoryPercentage = (topCategory && totalSpent > 0)
    ? (topCategory.totalAmount / totalSpent) * 100
    : 0;

  const stats: StatConfig[] = useMemo(() => ([
    {
      id: 'daily_avg',
      label: 'GÜNLÜK ORT.',
      value: dailyAverage,
      format: 'currency',
      icon: Calendar,
      accent: 'blue',
      ariaLabel: `Günlük ortalama harcama: ${dailyAverage.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}`,
    },
    {
      id: 'transactions',
      label: 'İŞLEM SAYISI',
      value: transactionCount,
      format: 'integer',
      icon: Activity,
      accent: 'cyan',
      ariaLabel: `Toplam işlem sayısı: ${transactionCount}`,
    },
    {
      id: 'avg_transaction',
      label: 'İŞLEM BAŞINA',
      value: avgPerTransaction,
      format: 'currency',
      icon: Wallet,
      accent: 'amber',
      ariaLabel: `İşlem başına ortalama: ${avgPerTransaction.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}`,
    },
    {
      id: 'top_cat',
      label: (topCategory?.categoryName || 'ZİRVE').toUpperCase(),
      value: topCategoryPercentage,
      format: 'percentage',
      icon: Target,
      accent: 'lime',
      prefix: '%',
      ariaLabel: `En yüksek kategori ${topCategory?.categoryName || 'yok'}: yüzde ${topCategoryPercentage.toFixed(1)}`,
    },
  ]), [avgPerTransaction, dailyAverage, topCategory?.categoryName, topCategory?.totalAmount, topCategoryPercentage, transactionCount]);

  return (
    <div
      className="grid grid-cols-2 gap-2 lg:grid-cols-2 xl:grid-cols-4"
      role="region"
      aria-label="Hızlı istatistikler"
    >
      {stats.map((stat, index) => (
        <GlassEffect
          key={stat.id}
          as="article"
          variant="regular"
          interactive
          className="p-3 group neo-glass min-w-0 overflow-hidden xl:p-4"
          aria-label={stat.ariaLabel}
        >
          {/* Icon */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center mb-2 transition-transform group-hover:scale-110"
            style={{ backgroundColor: accentStyles[stat.accent].surface }}
          >
            <AccessibleIcon size={16}>
              <stat.icon size={16} color={accentStyles[stat.accent].ink} />
            </AccessibleIcon>
          </div>

          {/* Label */}
          <Text
            variant="caption2"
            color="tertiary"
            className="block min-w-0 mb-0.5 tracking-widest truncate uppercase leading-none font-bold"
          >
            {stat.label}
          </Text>

          {/* Value */}
          <div className="h-7 min-w-0 overflow-hidden flex items-end">
            <AnimatedCounter
              value={stat.value}
              format={stat.format}
              prefix={stat.prefix || ''}
              delay={index * 100}
              className="max-w-full min-w-0 truncate text-[clamp(15px,4vw,18px)] font-black tracking-tighter text-gray-900 dark:text-white leading-none font-display tabular-nums"
            />
          </div>
        </GlassEffect>
      ))}
    </div>
  );
};

export default QuickStatsCards;
