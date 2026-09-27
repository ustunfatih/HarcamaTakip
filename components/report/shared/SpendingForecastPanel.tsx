import React, { lazy, Suspense, useId, useMemo, useState } from 'react';
import { ChevronDown, TrendingUp } from 'lucide-react';
import { ReportData } from '../../../types';
import { calculateForecastViewData } from '../../../utils/forecasting/spendingForecast';

const BudgetProjection = lazy(() => import('../../forecasting/BudgetProjection').then((module) => ({ default: module.BudgetProjection })));
const ForecastChart = lazy(() => import('../../forecasting/ForecastChart').then((module) => ({ default: module.ForecastChart })));

const ForecastDetails: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const monthlyBudget = reportData.budgetOverview?.totalBudgeted;
  const view = useMemo(
    () => calculateForecastViewData(reportData, monthlyBudget),
    [reportData, monthlyBudget],
  );

  return (
    <Suspense fallback={<div className="p-4 text-sm text-gray-500">Tahmin görünümü yükleniyor…</div>}>
      <div className="space-y-4">
        <BudgetProjection reportData={reportData} forecast={view.forecast} />
        <ForecastChart reportData={reportData} forecast={view.forecast} dailyProjection={view.dailyProjection} />
      </div>
    </Suspense>
  );
};

/** An opt-in forecast keeps chart code and date scans off the initial analytics render. */
export const SpendingForecastPanel: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();

  return (
    <section className="overflow-hidden rounded-[20px]" style={{ background: 'var(--ledger-surface)' }}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((current) => !current)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left"
        style={{ color: 'var(--ledger-ink-1)' }}
      >
        <span className="flex items-center gap-3">
          <TrendingUp size={18} aria-hidden="true" style={{ color: 'var(--ledger-pos)' }} />
          <span>
            <span className="block text-sm font-bold">Harcama temposu ve tahmin</span>
            <span className="mt-0.5 block text-xs" style={{ color: 'var(--ledger-ink-3)' }}>
              Gözlenen tarihlere göre dönem sonu görünümü
            </span>
          </span>
        </span>
        <ChevronDown size={17} aria-hidden="true" className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {expanded ? (
        <div id={panelId} className="space-y-4 px-4 pb-4" role="region" aria-label="Harcama tahmini">
          <ForecastDetails reportData={reportData} />
        </div>
      ) : null}
    </section>
  );
};
