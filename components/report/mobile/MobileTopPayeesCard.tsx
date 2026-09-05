import React, { useMemo } from 'react';
import { CategorySpending } from '../../../types';
import { formatWholeCurrency } from './ledgerFormat';

interface MobileTopPayeesCardProps {
  categories: CategorySpending[];
  limit?: number;
}

/** "En çok harcanan yerler" — the biggest merchants across every category. */
export const MobileTopPayeesCard: React.FC<MobileTopPayeesCardProps> = ({ categories, limit = 6 }) => {
  const payees = useMemo(() => {
    const byPayee = new Map<string, { amount: number; category: string }>();
    categories.forEach((category) => {
      category.transactions.forEach((tx) => {
        const amount = -(tx.amount / 1000);
        if (amount <= 0) return;
        const name = tx.payee_name || 'Bilinmeyen';
        const existing = byPayee.get(name);
        byPayee.set(name, {
          amount: (existing?.amount ?? 0) + amount,
          category: existing?.category ?? category.categoryName,
        });
      });
    });
    return Array.from(byPayee.entries())
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, limit);
  }, [categories, limit]);

  if (payees.length === 0) return null;

  const max = payees[0].amount || 1;

  return (
    <div
      className="ledger-mobile-card px-[18px] py-4"
      style={{ background: 'var(--ledger-surface)' }}
      aria-label="En çok harcanan yerler"
    >
      <div className="mb-1.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
        En çok harcanan yerler
      </div>
      {payees.map((payee, index) => (
        <div
          key={payee.name}
          className="flex items-center gap-2.5 py-[7px]"
          style={{ borderTop: '1px solid var(--ledger-hairline)' }}
        >
          <span
            className="font-ledger-mono text-[10px] font-bold"
            style={{ width: 16, color: 'var(--ledger-ink-3)' }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>
              {payee.name}
            </span>
            <span className="block truncate text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
              {payee.category}
            </span>
          </span>
          <span
            className="relative shrink-0"
            style={{ width: 56, height: 4, borderRadius: 2, background: 'var(--ledger-sunken)' }}
            aria-hidden="true"
          >
            <span
              className="ledger-width-in absolute inset-0"
              style={{
                width: `${(payee.amount / max) * 100}%`,
                borderRadius: 2,
                background: 'var(--chart-current, var(--theme-accent))',
                opacity: 0.8,
                animationDelay: `${index * 50}ms`,
              }}
            />
          </span>
          <span className="shrink-0 font-ledger-mono text-[12px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
            {formatWholeCurrency(payee.amount)}
          </span>
        </div>
      ))}
    </div>
  );
};
