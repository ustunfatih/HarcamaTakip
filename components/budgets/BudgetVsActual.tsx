import React, { useMemo } from 'react';
import { BudgetOverview } from '../../types';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { Target, AlertTriangle } from 'lucide-react';

interface BudgetVsActualProps {
  budgetOverview?: BudgetOverview;
}

export const BudgetVsActual: React.FC<BudgetVsActualProps> = ({ budgetOverview }) => {
  const summary = useMemo(() => {
    if (!budgetOverview) return null;
    const totalSpent = Math.abs(Math.min(budgetOverview.totalActivity, 0));
    return {
      totalBudgeted: budgetOverview.totalBudgeted,
      totalSpent,
      totalRemaining: budgetOverview.totalBalance
    };
  }, [budgetOverview]);

  const rows = useMemo(() => {
    if (!budgetOverview) return [];
    return [...budgetOverview.categories]
      .map((category) => {
        const spent = Math.abs(Math.min(category.activity, 0));
        const budgeted = Math.max(category.budgeted, 0);
        const remaining = category.balance;
        const usage = budgeted > 0 ? Math.min(1, spent / budgeted) : 0;
        const status = remaining < 0
          ? 'over'
          : budgeted === 0 && spent > 0
            ? 'unbudgeted'
            : 'ok';
        return { ...category, spent, budgeted, remaining, usage, status };
      })
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 6);
  }, [budgetOverview]);

  if (!budgetOverview || !summary) {
    return (
      <GlassEffect className="p-6 text-center border border-black/5 dark:border-white/10">
        <Target className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-1">
          Butce Verisi Bulunamadi
        </p>
        <p className="text-xs text-gray-400">
          YNAB butce kategorileri yuklenemedi.
        </p>
      </GlassEffect>
    );
  }

  return (
    <div className="space-y-4">
      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
              BUTCE VS GERCEKLESEN
            </span>
          </div>
          <span className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">
            {budgetOverview.month.slice(0, 7)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="text-hig-caption2 font-bold text-gray-400 uppercase tracking-widest">BUTCE</div>
            <div className="text-sm font-black text-gray-900 dark:text-white font-financial">
              {formatCurrency(summary.totalBudgeted)}
            </div>
          </div>
          <div>
            <div className="text-hig-caption2 font-bold text-gray-400 uppercase tracking-widest">HARCAMA</div>
            <div className="text-sm font-black text-gray-900 dark:text-white font-financial">
              {formatCurrency(summary.totalSpent)}
            </div>
          </div>
          <div>
            <div className="text-hig-caption2 font-bold text-gray-400 uppercase tracking-widest">KALAN</div>
            <div className={`text-sm font-black font-financial ${summary.totalRemaining >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
              {formatCurrency(summary.totalRemaining)}
            </div>
          </div>
        </div>
      </GlassEffect>

      <div className="space-y-2">
        {rows.map((row) => (
          <GlassEffect key={row.id} className="p-4 border border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">{row.name}</div>
                <div className="text-hig-caption2 text-gray-400 uppercase tracking-widest">{row.groupName}</div>
              </div>
              {row.status === 'over' && (
                <span className="flex items-center gap-1 text-hig-caption2 font-black text-rose-600 uppercase tracking-widest">
                  <AlertTriangle className="w-3 h-3" />
                  Asildi
                </span>
              )}
              {row.status === 'unbudgeted' && (
                <span className="text-hig-caption2 font-black text-amber-600 uppercase tracking-widest">
                  Butcesiz
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-hig-caption2 font-bold text-gray-500 mb-2">
              <span>Harcama: <span className="font-financial">{formatCurrency(row.spent)}</span></span>
              <span>Butce: <span className="font-financial">{formatCurrency(row.budgeted)}</span></span>
            </div>

            <div className="h-2 rounded-full bg-gray-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full ${row.status === 'over' ? 'bg-rose-500' : 'bg-indigo-500'}`}
                style={{ width: `${Math.min(100, row.usage * 100)}%` }}
              />
            </div>
            <div className={`mt-2 text-hig-caption2 font-bold ${row.remaining >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
              Kalan: <span className="font-financial">{formatCurrency(row.remaining)}</span>
            </div>
          </GlassEffect>
        ))}
      </div>
    </div>
  );
};

export default BudgetVsActual;
