import React from 'react';
import type { InflowItem } from '../../../types';
import { formatCurrency } from '../../../utils';
import type { InflowTag, InflowTags } from '../../../utils/inflowTags';

const TAG_LABELS: Array<{ tag: InflowTag; label: string }> = [
  { tag: 'refund', label: 'İade' },
  { tag: 'income', label: 'Gelir' },
];

/**
 * Positive transactions are not counted as spending, and YNAB does not say whether
 * they are refunds. This lets the user decide; refunds are subtracted from the total.
 */
export const InflowReview: React.FC<{
  inflows: InflowItem[];
  tags: InflowTags;
  symbol: string;
  onTag: (id: string, tag: InflowTag | null) => void;
}> = ({ inflows, tags, symbol, onTag }) => {
  const pending = inflows.filter((item) => !tags[item.id]);
  const pendingTotal = pending.reduce((sum, item) => sum + item.amount, 0);

  return (
    <details className='ht2-inflow'>
      <summary data-done={pending.length === 0}>
        {pending.length > 0
          ? `${pending.length} gelen para toplama dahil değil (${formatCurrency(pendingTotal, symbol)}). Ne olduğunu seç`
          : 'Gelen paraların hepsi işaretlendi'}
      </summary>
      <p className='ht2-muted'>
        İade ise harcamandan düşülür. Gelir ise toplamı etkilemez.
      </p>
      {inflows.map((item) => (
        <div className='ht2-inflow-row' key={item.id}>
          <div>
            <span>{item.payee}</span>
            <small>
              {new Date(`${item.date}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
              {item.category ? ` · ${item.category}` : ''}
            </small>
          </div>
          <strong>{formatCurrency(item.amount, symbol)}</strong>
          <div className='ht2-inflow-tags' role='group' aria-label={`${item.payee} ne tür bir hareket?`}>
            {TAG_LABELS.map(({ tag, label }) => (
              <button
                key={tag}
                type='button'
                aria-pressed={tags[item.id] === tag}
                onClick={() => onTag(item.id, tags[item.id] === tag ? null : tag)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </details>
  );
};
