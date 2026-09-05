import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft } from 'lucide-react';
import { CategorySpending } from '../../../types';
import { formatWholeCurrency } from './ledgerFormat';
import { getCategoryIcon } from './getCategoryIcon';
import { useModalOpen } from '../../../hooks/useModalOpen';
import { useFocusTrap } from '../../../hooks/useFocusTrap';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

interface MobileCategoryDetailSheetProps {
  category: CategorySpending | null;
  periodCaption: string;
  /** Prorated user target when set, otherwise the YNAB budget is used. */
  targetAmount?: number;
  onClose: () => void;
}

/**
 * Full-screen category detail — the prototype's "Detay sayfası": spend against
 * budget, the previous-period comparison, merchants, and the transaction list.
 */
export const MobileCategoryDetailSheet: React.FC<MobileCategoryDetailSheetProps> = ({
  category,
  periodCaption,
  targetAmount,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalOpen(Boolean(category));
  useFocusTrap(dialogRef, Boolean(category));

  useEffect(() => {
    if (!category) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [category, onClose]);

  const merchants = useMemo(() => {
    if (!category) return [];
    const byPayee = new Map<string, { amount: number; count: number }>();
    category.transactions.forEach((tx) => {
      const payee = tx.payee_name || 'Bilinmeyen';
      const amount = -(tx.amount / 1000);
      const existing = byPayee.get(payee) ?? { amount: 0, count: 0 };
      byPayee.set(payee, { amount: existing.amount + amount, count: existing.count + 1 });
    });
    return Array.from(byPayee.entries())
      .map(([name, value]) => ({ name, ...value }))
      .filter((merchant) => merchant.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [category]);

  const transactions = useMemo(() => {
    if (!category) return [];
    return [...category.transactions]
      .map((tx) => ({ id: tx.id, payee: tx.payee_name || 'Bilinmeyen', date: tx.date, amount: -(tx.amount / 1000) }))
      .filter((tx) => tx.amount > 0)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 25);
  }, [category]);

  if (!category || typeof document === 'undefined') return null;

  const Icon = getCategoryIcon(category.categoryName);
  const budget = targetAmount && targetAmount > 0 ? targetAmount : category.budgetedAmount;
  const usedPct = budget && budget > 0 ? (category.totalAmount / budget) * 100 : null;
  const isOver = (usedPct ?? 0) > 100;
  const previous = category.previousAmount;
  const comparisonMax = Math.max(category.totalAmount, previous ?? 0, 1);

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${category.categoryName} detayı`}
      tabIndex={-1}
      className="ledger-detail-in fixed inset-0 z-[130] flex flex-col"
      style={{ background: 'var(--ledger-bg)', outline: 'none' }}
    >
      <div
        className="flex shrink-0 items-center gap-2.5 px-4 pb-2.5"
        style={{ paddingTop: 'max(14px, env(safe-area-inset-top))' }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Geri"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'var(--ledger-surface)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <ArrowLeft size={16} color="var(--ledger-ink-2)" />
        </button>
        <div className="min-w-0">
          <div
            className="truncate"
            style={{ fontFamily: 'var(--font-title)', fontSize: 17, fontWeight: 800, color: 'var(--ledger-ink-1)' }}
          >
            {category.categoryName}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>
            {periodCaption} · {category.transactions.length} işlem
          </div>
        </div>
        <div className="flex-1" />
        <div
          className="grid h-10 w-10 shrink-0 place-items-center"
          style={{ borderRadius: 12, background: `color-mix(in srgb, ${category.color} 16%, transparent)` }}
        >
          <Icon size={19} strokeWidth={2} color={category.color} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-1">
        <div className="ledger-mobile-card mb-2 px-4 py-[15px]" style={{ background: 'var(--ledger-surface)' }}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-ledger-mono text-[26px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatWholeCurrency(category.totalAmount)}
            </span>
            {usedPct !== null ? (
              <span
                className="font-ledger-mono text-[11px] font-bold"
                style={{ color: isOver ? 'var(--ledger-neg)' : 'var(--ledger-ink-3)' }}
              >
                bütçenin %{Math.round(usedPct)}'i
              </span>
            ) : null}
          </div>
          {usedPct !== null ? (
            <>
              <div
                className="relative mt-2.5"
                style={{ height: 6, borderRadius: 3, background: 'var(--ledger-sunken)' }}
              >
                <div
                  className="ledger-width-in absolute inset-0"
                  style={{
                    width: `${Math.min(100, usedPct)}%`,
                    borderRadius: 3,
                    background: isOver ? 'var(--ledger-neg)' : 'var(--theme-accent)',
                  }}
                />
              </div>
              <div className="mt-1.5 text-[11px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
                Bütçe: {formatWholeCurrency(budget ?? 0)}
              </div>
            </>
          ) : (
            <div className="mt-1.5 text-[11px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
              Bu kategori için bütçe tanımlı değil.
            </div>
          )}
        </div>

        {previous !== undefined ? (
          <div className="ledger-mobile-card mb-2 px-4 py-[15px]" style={{ background: 'var(--ledger-surface)' }}>
            <div className="mb-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
              Önceki döneme göre
            </div>
            <div className="flex h-[92px] items-end gap-3">
              {[
                { label: 'Önceki', value: previous, isCurrent: false },
                { label: 'Bu dönem', value: category.totalAmount, isCurrent: true },
              ].map((bar) => (
                <div key={bar.label} className="flex flex-1 flex-col items-center justify-end gap-1">
                  <div
                    className="ledger-bar-in w-full"
                    style={{
                      maxWidth: 28,
                      borderRadius: 5,
                      height: Math.max(6, (bar.value / comparisonMax) * 58),
                      background: bar.isCurrent
                        ? 'var(--theme-accent)'
                        : 'color-mix(in srgb, var(--theme-accent) 30%, transparent)',
                    }}
                  />
                  <span className="text-[9px] font-bold uppercase" style={{ color: 'var(--ledger-ink-3)' }}>
                    {bar.label}
                  </span>
                  <span className="font-ledger-mono text-[10px] font-bold" style={{ color: 'var(--ledger-ink-2)' }}>
                    {formatWholeCurrency(bar.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {merchants.length > 0 ? (
          <div className="ledger-mobile-card mb-2 px-4 py-1.5" style={{ background: 'var(--ledger-surface)' }}>
            <div className="pb-1 pt-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
              Mağazalar
            </div>
            {merchants.map((merchant) => (
              <div
                key={merchant.name}
                className="flex items-center justify-between gap-3 py-2"
                style={{ borderTop: '0.5px solid var(--ledger-hairline)' }}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>
                    {merchant.name}
                  </span>
                  <span className="font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>
                    {merchant.count} işlem
                  </span>
                </span>
                <span className="font-ledger-mono text-[12px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                  {formatWholeCurrency(merchant.amount)}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="ledger-mobile-card px-4 py-1.5" style={{ background: 'var(--ledger-surface)' }}>
          <div className="pb-1 pt-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
            İşlemler
          </div>
          {transactions.length === 0 ? (
            <div className="py-3 text-[13px]" style={{ color: 'var(--ledger-ink-3)' }}>
              Bu dönemde net harcama yok.
            </div>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 py-2.5"
                style={{ borderTop: '0.5px solid var(--ledger-hairline)' }}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>
                    {tx.payee}
                  </span>
                  <span className="font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>
                    {formatDate(tx.date)}
                  </span>
                </span>
                <span className="font-ledger-mono text-[12px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                  {formatWholeCurrency(tx.amount)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
