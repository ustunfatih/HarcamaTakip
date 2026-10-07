import React from 'react';
import { formatCurrency } from '../../../utils';
import type { OzetBudgetPace } from '../../../utils/summaryInsights';

/** Small month-end card: where this month is heading and what is safe to spend per day. */
export const BudgetPaceCard: React.FC<{
  symbol: string;
  projectedTotal: number;
  dailyAverage: number;
  budgetPace: OzetBudgetPace | null;
  projectedOverBudget: boolean;
}> = ({ symbol, projectedTotal, dailyAverage, budgetPace, projectedOverBudget }) => {
  const state = !budgetPace
    ? null
    : budgetPace.remaining <= 0
    ? { tone: 'over', text: 'Bütçe doldu' }
    : projectedOverBudget
    ? { tone: 'watch', text: 'Bu tempoyla bütçeyi aşabilirsin' }
    : { tone: 'ok', text: 'Bütçen yolunda' };

  return (
    <section className='ht2-card ht2-pace' aria-label='Ay sonu tahmini'>
      {state ? <p className='ht2-pace-state' data-tone={state.tone}>{state.text}</p> : null}
      <div className='ht2-pace-stats'>
        <div>
          <small>Ay sonu tahmini</small>
          <strong>{formatCurrency(projectedTotal, symbol)}</strong>
        </div>
        <div>
          <small>{budgetPace ? 'Günde harcayabileceğin' : 'Günlük ortalama'}</small>
          <strong>
            {formatCurrency(budgetPace ? budgetPace.dailyAllowance : dailyAverage, symbol)}
          </strong>
        </div>
      </div>
    </section>
  );
};
