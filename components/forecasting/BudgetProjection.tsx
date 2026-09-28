import React from 'react';
import { ReportData } from '../../types';
import { ForecastData, hasUsableForecastCalibration } from '../../utils/forecasting/spendingForecast';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle,
  Info,
  Target,
  Activity
} from 'lucide-react';

interface BudgetProjectionProps {
  reportData: ReportData;
  monthlyBudget?: number;
  forecast: ForecastData;
}

export const BudgetProjection: React.FC<BudgetProjectionProps> = ({ reportData, forecast }) => {

  const trendConfig = {
    increasing: {
      icon: TrendingUp,
      label: 'Artan',
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-900/20'
    },
    decreasing: {
      icon: TrendingDown,
      label: 'Azalan',
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 dark:bg-green-900/20'
    },
    stable: {
      icon: Minus,
      label: 'Durağan',
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-900/20'
    }
  };

  const currencySymbol = reportData.currencySymbol || '₺';

  const budgetStatusConfig = {
    under: {
      icon: CheckCircle,
      label: 'Bütçe Altında',
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 dark:bg-green-900/20',
      border: 'border-green-200 dark:border-green-800'
    },
    on_track: {
      icon: Target,
      label: 'Hedefte',
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      border: 'border-blue-200 dark:border-blue-800'
    },
    over: {
      icon: Info,
      label: 'Bütçe Aşımı Riski',
      color: 'text-orange-600 dark:text-orange-400',
      bg: 'bg-orange-50 dark:bg-orange-900/20',
      border: 'border-orange-200 dark:border-orange-800'
    },
    danger: {
      icon: AlertTriangle,
      label: 'Kritik Durum',
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20',
      border: 'border-red-200 dark:border-red-800'
    }
  };

  const trendInfo = trendConfig[forecast.trend];
  const TrendIcon = trendInfo.icon;

  const calibrationReady = hasUsableForecastCalibration(forecast.calibration);
  const detailDescription = {
    complete: 'Günlük işlem tarihleri mevcut',
    incomplete: 'Bazı işlem tarihlerinde ayrıntı eksik',
    summary_only: 'Yalnızca dönem toplamı mevcut',
  }[forecast.dataCoverage.dailyTransactionDetail];

  if (!forecast.hasObservedDays) {
    return (
      <GlassEffect className="p-5 border border-black/5 dark:border-white/10">
        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Tahmin için veri yok</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {forecast.daysElapsed === 0
            ? 'Seçili aralıkta henüz geçmiş takvim günü yok. Harcama hızı oluştuğunda dönem sonu tahmini gösterilecek.'
            : 'Kısmi dönem tahmini için günlük işlem tarihleri gerekiyor; paylaşım özeti bu ayrıntıyı içermiyor.'}
        </p>
      </GlassEffect>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Projection Card */}
      <GlassEffect className="p-5 border border-black/5 dark:border-white/10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-1">
              {forecast.daysRemaining > 0 ? 'Dönem Sonu Tempo Tahmini' : 'İşlenen Dönem Toplamı'}
            </h3>
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white font-financial">
              {formatCurrency(forecast.projectedTotal, currencySymbol)}
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${trendInfo.bg}`}>
            <TrendIcon className={`w-4 h-4 ${trendInfo.color}`} />
            <span className={`text-xs font-bold ${trendInfo.color}`}>
              {!forecast.hasCompleteDailyData || forecast.daysElapsed < 6 ? 'Yeterli veri yok' : trendInfo.label}
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
            <div className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 mb-1">
              GÜNLÜK ORT.
            </div>
            <div className="text-lg font-black text-gray-900 dark:text-white font-financial">
              {formatCurrency(forecast.dailyAverage, currencySymbol)}
            </div>
          </div>
          <div className="text-center p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
            <div className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 mb-1">
              GEÇİRİLEN
            </div>
            <div className="text-lg font-black text-gray-900 dark:text-white">
              {forecast.daysElapsed} Gün
            </div>
          </div>
          <div className="text-center p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
            <div className="text-hig-caption2 font-bold text-gray-500 dark:text-gray-400 mb-1">
              KALAN
            </div>
            <div className="text-lg font-black text-gray-900 dark:text-white">
              {forecast.daysRemaining} Gün
            </div>
          </div>
        </div>

        {/* Calendar coverage describes the report window; it is not a reliability score. */}
        <div className="mt-4 border-t border-black/5 pt-4 dark:border-white/10">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Activity className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="text-xs font-bold text-gray-600 dark:text-gray-400">Veri kapsamı</span>
            </div>
            <span className="shrink-0 text-xs font-bold tabular-nums text-gray-700 dark:text-gray-300">
              {forecast.dataCoverage.elapsedDays} / {forecast.dataCoverage.periodDays} gün
            </span>
          </div>
          <p className="mt-1 pl-6 text-xs text-gray-500 dark:text-gray-400">
            {detailDescription}; bu oran tahmin doğruluğunu ölçmez.
          </p>
        </div>

        {/* Historical reliability is shown only when a rolling backtest is available. */}
        {forecast.daysRemaining > 0 && (
          <div className="mt-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/50">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Son 3 tamamlanan ayın geçmiş hata özeti</span>
              {calibrationReady ? (
                <span className="shrink-0 text-sm font-black tabular-nums text-gray-900 dark:text-white">
                  %{forecast.calibration.medianAbsolutePercentageError!.toFixed(1)} medyan mutlak yüzde hata
                </span>
              ) : (
                <span className="shrink-0 text-xs font-bold text-amber-700 dark:text-amber-300">
                  Kalibre edilmemiş tempo tahmini
                </span>
              )}
            </div>
            {calibrationReady ? (
              <>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {forecast.calibration.completedMonthCount} tamamlanan ayda {forecast.calibration.sampleCount} geriye dönük tahmin penceresi
                  {forecast.calibration.horizonsDays.length > 0
                    ? ` · ${forecast.calibration.horizonsDays.map((day) => `${day}. gün kesiti`).join(', ')}`
                    : ''}
                </p>
                {Number.isFinite(forecast.calibration.medianAbsoluteError) && forecast.calibration.medianAbsoluteError !== null && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Medyan tutar farkı: {formatCurrency(forecast.calibration.medianAbsoluteError, currencySymbol)}. Kesitler aynı ay içindeki verileri paylaşır; bu küçük örnek güven aralığı değildir ve bu ayın sonucunu garanti etmez.
                  </p>
                )}
              </>
            ) : forecast.calibration.status === 'insufficient_history' ? (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Şu ana kadar {forecast.calibration.completedMonthCount} tamamlanan ay ve {forecast.calibration.sampleCount} tahmin penceresi var. Hata oranı yalnızca en az 3 ay ve 6 pencere olduğunda gösterilir.
              </p>
            ) : (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Bu raporda önceki aylar için günlük işlem geçmişi bulunmadığından tahmin hatası ölçülemiyor. Görüntülenen tutar, gözlenen günlük ortalamanın dönem sonuna uzatılmasıdır.
              </p>
            )}
          </div>
        )}
      </GlassEffect>

      {/* Budget Comparison Card */}
      {forecast.budgetComparison && (
        <GlassEffect className={`p-5 border ${budgetStatusConfig[forecast.budgetComparison.status].border}`}>
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              {React.createElement(budgetStatusConfig[forecast.budgetComparison.status].icon, {
                className: `w-8 h-8 ${budgetStatusConfig[forecast.budgetComparison.status].color}`
              })}
              <div>
                <h3 className={`text-base font-black ${budgetStatusConfig[forecast.budgetComparison.status].color}`}>
                  {budgetStatusConfig[forecast.budgetComparison.status].label}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Aylık bütçe ile karşılaştırma
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {/* Budget vs Projected */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-600 dark:text-gray-400">Bütçe</span>
              <span className="text-sm font-black text-gray-900 dark:text-white font-financial">
                {formatCurrency(forecast.budgetComparison.budget, currencySymbol)}
              </span>
            </div>
            <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-600 dark:text-gray-400">{forecast.daysRemaining > 0 ? 'Tempo tahmini' : 'Gerçekleşen'}</span>
              <span className="text-sm font-black text-gray-900 dark:text-white font-financial">
                {formatCurrency(forecast.budgetComparison.projected, currencySymbol)}
              </span>
            </div>

            {/* Difference */}
            <div className={`pt-3 border-t ${budgetStatusConfig[forecast.budgetComparison.status].border}`}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-600 dark:text-gray-400">Fark</span>
                <div className="text-right">
                  <span className={`text-lg font-black ${budgetStatusConfig[forecast.budgetComparison.status].color}`}>
                    {forecast.budgetComparison.difference > 0 ? '+' : ''}
                    <span className="font-financial">{formatCurrency(forecast.budgetComparison.difference, currencySymbol)}</span>
                  </span>
                  <div className={`text-xs font-bold ${budgetStatusConfig[forecast.budgetComparison.status].color}`}>
                    {forecast.budgetComparison.percentageDifference > 0 ? '+' : ''}
                    {forecast.budgetComparison.percentageDifference.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="pt-3">
              <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${budgetStatusConfig[forecast.budgetComparison.status].bg} ${budgetStatusConfig[forecast.budgetComparison.status].color} transition-all duration-1000`}
                  style={{
                    width: `${Math.min((forecast.budgetComparison.projected / forecast.budgetComparison.budget) * 100, 100)}%`
                  }}
                />
              </div>
            </div>
          </div>
        </GlassEffect>
      )}

      {/* Top Category Forecasts */}
      {forecast.categoryForecasts.length > 0 && (
        <GlassEffect className="p-5 border border-black/5 dark:border-white/10">
          <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight mb-4">
            {forecast.daysRemaining > 0 ? 'Kategori Tempo Tahminleri' : 'Kategori Toplamları'}
          </h3>
          <div className="space-y-2">
            {forecast.categoryForecasts.map(cat => (
              <div key={cat.categoryId} className="flex items-center gap-3">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                      {cat.categoryName}
                    </span>
                    <span className="text-xs font-black text-gray-900 dark:text-white font-financial">
                      {formatCurrency(cat.projectedTotal, currencySymbol)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${(cat.currentSpending / cat.projectedTotal) * 100}%`,
                        backgroundColor: cat.color
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </GlassEffect>
      )}
    </div>
  );
};
