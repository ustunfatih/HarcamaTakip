import React from 'react';
import type { InflowItem } from '../../../types';
import { formatCurrency } from '../../../utils';
import { inflowTagOf } from '../../../utils/inflowTags';

/**
 * Positive transactions are not counted as spending. Inflow categories are income;
 * everything else is a refund and is subtracted from the total.
 */
export const InflowReview: React.FC<{
  inflows: InflowItem[];
  symbol: string;
}> = ({ inflows, symbol }) => {
  const refunds = inflows.filter((item) => inflowTagOf(item) === 'refund');
  const refundTotal = refunds.reduce((sum, item) => sum + item.amount, 0);

  return (
    <details className='ht2-inflow'>
      <summary>
        {refunds.length > 0
          ? `${inflows.length} gelen para · ${refunds.length} iade harcamadan düşüldü (${formatCurrency(refundTotal, symbol)})`
          : `${inflows.length} gelen para · hepsi gelir`}
      </summary>
      <p className='ht2-muted'>
        Kategorisi Inflow olanlar gelirdir ve toplamı etkilemez. Diğerleri iadedir ve harcamandan düşülür.
      </p>
      {inflows.map((item) => (
        <div className='ht2-inflow-row' key={item.id}>
          <div>
            <span>{item.payee}</span>
            <small>
              {new Date(`${item.date}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
              {item.category ? ` · ${item.category}` : ''}
              {` · ${inflowTagOf(item) === 'refund' ? 'İade' : 'Gelir'}`}
            </small>
          </div>
          <strong>{formatCurrency(item.amount, symbol)}</strong>
        </div>
      ))}
    </details>
  );
};
