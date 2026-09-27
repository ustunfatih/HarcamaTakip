import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { calculateSpendingForecast } from '../utils/forecasting/spendingForecast';

export const SpendingVelocityMeter: React.FC<{ reportData: ReportData; monthlyBudget?: number }> = ({ reportData, monthlyBudget }) => {
  const forecast = useMemo(
    () => calculateSpendingForecast(reportData, monthlyBudget),
    [reportData, monthlyBudget]
  );

  if (!forecast.hasObservedDays) {
    return (
      <div className="liquid-glass p-5">
        <div className="text-hig-caption2 uppercase font-bold text-gray-500">Harcama Hızı</div>
        <p className="mt-2 text-sm text-gray-500">Seçili aralıkta henüz işlenmiş gün bulunmuyor.</p>
      </div>
    );
  }

  const trend = forecast.trend === 'increasing'
    ? { icon: TrendingUp, label: forecast.daysElapsed < 6 ? 'Yeterli veri yok' : 'Artış gözlendi', color: 'text-orange-500', bg: 'bg-orange-500/10' }
    : forecast.trend === 'decreasing'
      ? { icon: TrendingDown, label: forecast.daysElapsed < 6 ? 'Yeterli veri yok' : 'Azalış gözlendi', color: 'text-blue-500', bg: 'bg-blue-500/10' }
      : { icon: Minus, label: forecast.daysElapsed < 6 ? 'Yeterli veri yok' : 'Benzer günlük hız', color: 'text-gray-500', bg: 'bg-gray-500/10' };
  const TrendIcon = trend.icon;
  const currencySymbol = reportData.currencySymbol || '₺';
  const budgetComparison = forecast.budgetComparison;
  const displayedTotal = forecast.daysRemaining > 0 ? forecast.projectedTotal : forecast.currentSpending;

  return (
    <div className="liquid-glass p-5">
      <div className="flex justify-between mb-4">
        <span className="text-hig-caption2 uppercase font-bold text-gray-500">Harcama Hızı</span>
        <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${trend.bg} ${trend.color} text-hig-caption2 font-bold`}>
          <TrendIcon size={12} />{trend.label}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-xl">
          <div className="text-hig-caption2 uppercase font-bold text-gray-500">Günlük Ortalama</div>
          <div className="font-bold font-financial">{formatCurrency(forecast.dailyAverage, currencySymbol)}</div>
          <div className="text-hig-caption2 text-gray-400">{forecast.daysElapsed} işlenmiş gün</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-xl">
          <div className="text-hig-caption2 uppercase font-bold text-gray-500">
            {forecast.daysRemaining > 0 ? 'Dönem Sonu Projeksiyonu' : 'İşlenen Dönem Toplamı'}
          </div>
          <div className="font-bold font-financial">{formatCurrency(displayedTotal, currencySymbol)}</div>
          <div className="text-hig-caption2 text-gray-400">
            {budgetComparison
              ? `Aylık bütçe ${formatCurrency(budgetComparison.budget, currencySymbol)} · ${budgetComparison.difference === 0 ? 'bütçeyle aynı' : `${formatCurrency(Math.abs(budgetComparison.difference), currencySymbol)} ${budgetComparison.difference > 0 ? 'üzerinde' : 'altında'}`}`
              : monthlyBudget && monthlyBudget > 0
                ? 'Bu tarih aralığında bütçe karşılaştırması yapılmıyor.'
                : 'Aylık bütçe verisi bulunmuyor.'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpendingVelocityMeter;
