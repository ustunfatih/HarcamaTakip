import React from 'react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { ArrowUpRight, ArrowDownLeft, ShieldCheck } from 'lucide-react';

interface CashFlowSummaryCardProps {
  reportData: ReportData;
}

export const CashFlowSummaryCard: React.FC<CashFlowSummaryCardProps> = ({ reportData }) => {
  const stats = reportData.cashFlowStats;
  const forecast = reportData.cashFlowForecast;

  if (!stats && !forecast) return null;

  const income = stats?.income ?? 0;
  const expense = stats?.expense ?? 0;
  const net = stats?.net ?? (income - expense);
  const savingsRate = stats?.savingsRate ?? 0;

  return (
    <div className="fintech-card p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl bg-[color:var(--neo-blue)]/15" />
      <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full blur-3xl bg-[color:var(--neo-lime)]/15" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-hig-caption2 font-black uppercase tracking-[0.25em] text-gray-400">NAKİT AKIŞI</div>
          <div className="mt-2 text-lg sm:text-2xl font-black text-[#191919] dark:text-white font-financial">
            {formatCurrency(net)}
          </div>
          <div className="text-hig-caption2 font-semibold text-gray-500 dark:text-gray-400 mt-1">
            Net denge · Tasarruf oranı %{Math.round(savingsRate)}
          </div>
        </div>
        {forecast && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-full border border-emerald-200/60 bg-emerald-100/70 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50 text-hig-caption2 font-black">
            <ShieldCheck size={14} />
            Güvenli: <span className="font-financial">{formatCurrency(forecast.safeToSpend)}</span>
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3">
          <div className="flex items-center gap-2 text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            <ArrowUpRight size={12} className="text-emerald-500" /> GELİR
          </div>
          <div className="text-[16px] font-black text-[#191919] dark:text-white mt-1 font-financial">
            {formatCurrency(income)}
          </div>
        </div>
        <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-3">
          <div className="flex items-center gap-2 text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            <ArrowDownLeft size={12} className="text-rose-500" /> GİDER
          </div>
          <div className="text-[16px] font-black text-[#191919] dark:text-white mt-1 font-financial">
            {formatCurrency(expense)}
          </div>
        </div>
      </div>

      {forecast && (
        <div className="mt-4 rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-900/60 px-4 py-3 text-hig-caption2 font-semibold text-gray-500 dark:text-gray-400">
          Önümüzdeki {forecast.horizonDays} gün için güvenli günlük harcama: <span className="font-financial">{formatCurrency(forecast.safeToSpendPerDay)}</span> · Minimum bakiye <span className="font-financial">{formatCurrency(forecast.minimumBalance)}</span>
        </div>
      )}
    </div>
  );
};

export default CashFlowSummaryCard;
