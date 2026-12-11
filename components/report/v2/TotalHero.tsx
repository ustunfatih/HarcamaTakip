import React from 'react';
import type { ReportData } from '../../../types';
import { formatCurrency } from '../../../utils';
import { percentPossessive, possessiveSuffix } from '../../../utils/percentText';
import type { OzetBudgetPace } from '../../../utils/summaryInsights';

/** Headline total and budget bar with days left. */
export const TotalHero: React.FC<{
  reportData: ReportData;
  symbol: string;
  refunds: number;
  budgetPace: OzetBudgetPace | null;
  projectedOverBudget: boolean;
  daysLeft: number | null;
}> = ({
  reportData, symbol, refunds, budgetPace, projectedOverBudget, daysLeft,
}) => {
  const usedPct = budgetPace ? Math.round(budgetPace.usedPct) : 0;
  const level = !budgetPace ? 'ok' : usedPct >= 100 ? 'over' : projectedOverBudget ? 'watch' : 'ok';
  const dayLabel = daysLeft === null ? null : daysLeft > 0 ? `${daysLeft} gün kaldı` : 'Son gün';

  const amount = formatCurrency(reportData.totalSpent, symbol);

  return (
    <section className='ht2-total' data-level={level} data-has-budget={Boolean(budgetPace)} aria-label='Toplam harcama'>
      {budgetPace ? (
        // Shown only by styles that draw the budget as a ring (styles-v3.css).
        <div
          className='ht3-ring'
          style={{
            '--ht3-used': `${Math.min(100, budgetPace.usedPct)}%`,
            '--ht3-pace': `${budgetPace.pacePct * 3.6}deg`,
          } as React.CSSProperties}
          aria-hidden='true'
        >
          <b>%{usedPct}</b>
          <span>bütçe</span>
        </div>
      ) : null}
      <p className='ht2-eyebrow'>TOPLAM HARCAMA</p>
      <h1 className='ht3-fit-amount'>
        <span style={{ '--ht3-amount-length': amount.length } as React.CSSProperties}>{amount}</span>
      </h1>
      {refunds > 0 ? (
        <p className='ht2-net'>
          İadeler düşülünce <strong>{formatCurrency(Math.max(0, reportData.totalSpent - refunds), symbol)}</strong>
        </p>
      ) : null}
      {budgetPace ? (
        <div className='ht2-budget'>
          <div
            className='ht2-budget-track'
            role='progressbar'
            aria-label='Aylık bütçe kullanımı'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, usedPct)}
            aria-valuetext={`Bütçenin yüzde ${usedPct}${possessiveSuffix(usedPct)} harcandı`}
          >
            <span className='ht2-budget-fill' style={{ width: `${Math.min(100, budgetPace.usedPct)}%` }} />
            <span className='ht2-budget-pace' style={{ left: `${budgetPace.pacePct}%` }} aria-hidden='true' />
          </div>
          <div className='ht2-budget-meta'>
            <span><span className='ht3-budget-used'>Bütçenin {percentPossessive(usedPct)} · </span><span className='ht3-budget-limit-label'>Bütçe: </span>{formatCurrency(budgetPace.budgetTotal, symbol)}</span>
            {dayLabel ? <span>{dayLabel}</span> : null}
          </div>
        </div>
      ) : dayLabel ? (
        <p className='ht2-muted'>{dayLabel}</p>
      ) : null}
    </section>
  );
};
