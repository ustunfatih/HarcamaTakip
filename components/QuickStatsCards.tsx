import React from 'react';
import { Calendar, Wallet, Target, Activity } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import { ReportData } from '../types';

interface QuickStatsCardsProps { reportData: ReportData; }

export const QuickStatsCards: React.FC<QuickStatsCardsProps> = ({ reportData }) => {
  const { totalSpent, categories, startDate, endDate } = reportData;

  const startDateObj = new Date(startDate);
  const endDateObj = new Date(endDate);
  const totalDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysPassed = Math.ceil((new Date().getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24));
  const effectiveDays = Math.min(daysPassed, totalDays);

  const dailyAverage = effectiveDays > 0 ? totalSpent / effectiveDays : 0;
  const transactionCount = categories?.reduce((sum, cat) => sum + (cat?.transactions?.length || 0), 0) || 0;
  const avgPerTransaction = transactionCount > 0 ? totalSpent / transactionCount : 0;
  const topCategory = categories?.length > 0 ? categories[0] : null;
  const topCategoryPercentage = (topCategory && totalSpent > 0) ? (topCategory.totalAmount / totalSpent) * 100 : 0;

  const stats = [
    { id: 'daily_avg', label: 'GÜNLÜK ORT.', value: dailyAverage, format: 'currency' as const, icon: Calendar, ic: '#0075FF', bg: '#EBF5FF' },
    { id: 'transactions', label: 'İŞLEM SAYISI', value: transactionCount, format: 'integer' as const, icon: Activity, ic: '#AF52DE', bg: '#F5F0FF' },
    { id: 'avg_transaction', label: 'İŞLEM BAŞINA', value: avgPerTransaction, format: 'currency' as const, icon: Wallet, ic: '#FF9500', bg: '#FFF5E6' },
    { id: 'top_cat', label: (topCategory?.categoryName || 'ZİRVE').toUpperCase(), value: topCategoryPercentage, format: 'percentage' as const, icon: Target, ic: '#00C853', bg: '#E8F9F0' },
  ];

  return (
    <div className="grid grid-cols-2 gap-4">
      {stats.map((stat, index) => (
        <div key={stat.id} className="fintech-card p-5 group">
          <div className="w-10 h-10 rounded-full flex items-center justify-center mb-4 transition-transform group-hover:scale-110" style={{ backgroundColor: stat.bg }}>
            <stat.icon size={20} color={stat.ic} />
          </div>
          <div className="text-[10px] font-black text-gray-400 mb-1 tracking-widest truncate">{stat.label}</div>
          <AnimatedCounter
            value={stat.value}
            format={stat.format}
            decimals={stat.format === 'percentage' ? 1 : 0}
            delay={index * 100}
            className="text-[22px] font-black tracking-tighter text-[#191919] dark:text-white"
          />
        </div>
      ))}
    </div>
  );
};
export default QuickStatsCards;
