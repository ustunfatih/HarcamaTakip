import React from 'react';
import type { ReportData } from '../../../types';
import { formatCurrency } from '../../../utils';
import type { OzetBudgetPace } from '../../../utils/summaryInsights';
import { InflowReview } from './InflowReview';
import type { InflowTag, InflowTags } from '../../../utils/inflowTags';

/** Headline total, budget bar with days left, and the refund/income question. */
export const TotalHero: React.FC<{
  reportData: ReportData;
  symbol: string;
  refunds: number;
  budgetPace: OzetBudgetPace | null;
  projectedOverBudget: boolean;
  daysLeft: number | null;
  inflowTags: InflowTags;
  onTagInflow: (id: string, tag: InflowTag | null) => void;
  showDetails: boolean;
}> = ({
  reportData, symbol, refunds, budgetPace, projectedOverBudget, daysLeft,
  inflowTags, onTagInflow, showDetails,
}) => {
  const usedPct = budgetPace ? Math.round(budgetPace.usedPct) : 0;
  const level = !budgetPace ? 'ok' : usedPct >= 100 ? 'over' : projectedOverBudget ? 'watch' : 'ok';
  const dayLabel = daysLeft === null ? null : daysLeft > 0 ? `${daysLeft} gün kaldı` : 'Son gün';

  return (
    <section className='ht2-total' aria-label='Toplam harcama'>
      <p className='ht2-eyebrow'>TOPLAM HARCAMA</p>
      <h1>{formatCurrency(reportData.totalSpent, symbol)}</h1>
      <p className='ht2-muted'>
        {new Date(`${reportData.startDate}T12:00:00`).toLocaleDateString('tr-TR')} – {new Date(`${reportData.endDate}T12:00:00`).toLocaleDateString('tr-TR')}
      </p>
      {refunds > 0 ? (
        <p className='ht2-net'>
          İadeler düşülünce <strong>{formatCurrency(Math.max(0, reportData.totalSpent - refunds), symbol)}</strong>
        </p>
      ) : null}
      {budgetPace ? (
        <div className='ht2-budget' data-level={level}>
          <div
            className='ht2-budget-track'
            role='progressbar'
            aria-label='Aylık bütçe kullanımı'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, usedPct)}
            aria-valuetext={`Bütçenin yüzde ${usedPct}'i harcandı`}
          >
            <span className='ht2-budget-fill' style={{ width: `${Math.min(100, budgetPace.usedPct)}%` }} />
            <span className='ht2-budget-pace' style={{ left: `${budgetPace.pacePct}%` }} aria-hidden='true' />
          </div>
          <div className='ht2-budget-meta'>
            <span>Bütçenin %{usedPct}'i · {formatCurrency(budgetPace.budgetTotal, symbol)}</span>
            {dayLabel ? <span>{dayLabel}</span> : null}
          </div>
        </div>
      ) : dayLabel ? (
        <p className='ht2-muted'>{dayLabel}</p>
      ) : null}
      {showDetails && reportData.inflows?.length ? (
        <InflowReview inflows={reportData.inflows} tags={inflowTags} symbol={symbol} onTag={onTagInflow} />
      ) : null}
    </section>
  );
};
