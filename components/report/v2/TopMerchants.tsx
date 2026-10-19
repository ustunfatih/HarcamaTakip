import React, { useMemo } from 'react';
import type { CategorySpending } from '../../../types';
import { formatCurrency } from '../../../utils';
import { isExpenseTransaction, payeeIdentityKey } from '../../../utils/transactionSemantics.js';

/** The three places most money went to in the selected period. */
export const TopMerchants: React.FC<{ categories: CategorySpending[]; symbol: string }> = ({ categories, symbol }) => {
  const merchants = useMemo(() => {
    const grouped = new Map<string, { id: string; name: string; amount: number; count: number }>();
    for (const category of categories) {
      for (const transaction of category.transactions) {
        if (!isExpenseTransaction(transaction) || !transaction.payee_name) continue;
        const id = payeeIdentityKey(transaction);
        const entry = grouped.get(id) || { id, name: transaction.payee_name, amount: 0, count: 0 };
        entry.amount += Math.abs(transaction.amount) / 1000;
        entry.count += 1;
        grouped.set(id, entry);
      }
    }
    return [...grouped.values()].sort((a, b) => b.amount - a.amount).slice(0, 3);
  }, [categories]);

  if (merchants.length === 0) return null;

  return (
    <section className='ht2-card ht2-merchants'>
      <h2>En çok harcama yaptığın yerler</h2>
      {merchants.map((merchant, index) => (
        <div className='ht2-merchant-row' key={merchant.id}>
          <span className='ht2-merchant-rank' aria-hidden='true'>{index + 1}</span>
          <span className='ht2-category-name'>
            {merchant.name}
            <small>{merchant.count} işlem</small>
          </span>
          <strong>{formatCurrency(merchant.amount, symbol)}</strong>
        </div>
      ))}
    </section>
  );
};
