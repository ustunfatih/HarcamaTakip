import React from 'react';
import { CircleCheck, OctagonAlert, TriangleAlert } from 'lucide-react';
import { formatCurrency } from '../../../utils';
import type { OzetBudgetPace } from '../../../utils/summaryInsights';

/** Small month-end card: where this month is heading and what is safe to spend per day. */
export const BudgetPaceCard: React.FC<{
  symbol: string;
  projectedTotal: number;
  dailyAverage: number;
  budgetPace: OzetBudgetPace | null;
  projectedOverBudget: boolean;
  /** Installments/planned payments still due this month, included in projectedTotal. */
  scheduledRemaining?: number;
}> = ({ symbol, projectedTotal, dailyAverage, budgetPace, projectedOverBudget, scheduledRemaining = 0 }) => {
  const state = !budgetPace
    ? null
    : budgetPace.remaining <= 0
    ? {
      tone: 'over',
      Icon: OctagonAlert,
      text: budgetPace.spent > budgetPace.budgetTotal
        ? `Bütçeyi ${formatCurrency(budgetPace.spent - budgetPace.budgetTotal, symbol)} aştın`
        : 'Bütçe doldu',
    }
    : projectedOverBudget
    ? { tone: 'watch', Icon: TriangleAlert, text: 'Bu tempoyla bütçeyi aşabilirsin' }
    : { tone: 'ok', Icon: CircleCheck, text: 'Bütçen yolunda' };

  return (
    <section className='ht2-card ht2-pace' aria-label='Ay sonu tahmini'>
      {state ? (
        <p className='ht2-pace-state' data-tone={state.tone}>
          <state.Icon size={16} aria-hidden='true' />
          {state.text}
        </p>
      ) : null}
      <div className='ht2-pace-stats'>
        <div>
          <small>Ay sonu tahmini</small>
          <strong>{formatCurrency(projectedTotal, symbol)}</strong>
          {scheduledRemaining > 0 ? (
            <small className='ht2-pace-note'>
              {formatCurrency(scheduledRemaining, symbol)} kalan taksit dahil
            </small>
          ) : null}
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
