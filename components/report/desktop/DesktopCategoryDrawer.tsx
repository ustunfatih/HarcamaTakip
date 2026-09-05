import React, { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { CategorySpending } from '../../../types';
import { formatWholeCurrency } from '../mobile/ledgerFormat';
import { getCategoryIcon } from '../mobile/getCategoryIcon';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

interface DesktopCategoryDrawerProps {
  category: CategorySpending | null;
  periodCaption: string;
  targetAmount?: number;
  onClose: () => void;
}

/**
 * Right slide-in detail panel for a category, the desktop counterpart of the
 * mobile full-screen sheet. Its width follows the desktop drawer token so it
 * can contract slightly at the compact breakpoint.
 */
export const DesktopCategoryDrawer: React.FC<DesktopCategoryDrawerProps> = ({
  category,
  periodCaption,
  targetAmount,
  onClose,
}) => {
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!category) return;
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusFrame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(focusFrame);
      restoreFocusRef.current?.focus();
      restoreFocusRef.current = null;
    };
  }, [category?.categoryId]);

  useEffect(() => {
    if (!category) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      ) ?? []);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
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
      .slice(0, 30);
  }, [category]);

  const budget = targetAmount && targetAmount > 0 ? targetAmount : category?.budgetedAmount;
  const usedPct = category && budget && budget > 0 ? (category.totalAmount / budget) * 100 : null;
  const isOver = (usedPct ?? 0) > 100;
  const previous = category?.previousAmount;
  const comparisonMax = Math.max(category?.totalAmount ?? 0, previous ?? 0, 1);
  const Icon = category ? getCategoryIcon(category.categoryName) : null;

  return (
    <AnimatePresence>
      {category ? (
        <motion.aside
          key={category.categoryId}
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`desktop-category-title-${category.categoryId}`}
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.36, ease: [0.3, 1.1, 0.4, 1] }}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: 'var(--ledger-desktop-drawer-width)',
            zIndex: 40,
            background: 'var(--ledger-bg)',
            borderLeft: '1px solid var(--ledger-hairline)',
            boxShadow: '-12px 0 32px rgba(0,0,0,0.12)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div className="flex shrink-0 items-center gap-2.5 px-4 pb-2.5 pt-4">
            {Icon ? (
              <div
                className="grid h-9 w-9 shrink-0 place-items-center"
                style={{ borderRadius: 10, background: `color-mix(in srgb, ${category.color} 16%, transparent)` }}
              >
                <Icon size={17} strokeWidth={2} color={category.color} />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <div
                className="truncate"
                id={`desktop-category-title-${category.categoryId}`}
                style={{ fontFamily: 'var(--font-title)', fontSize: 16, fontWeight: 800, color: 'var(--ledger-ink-1)' }}
              >
                {category.categoryName}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>
                {periodCaption} · {category.transactions.length} işlem
              </div>
            </div>
            <button
              type="button"
              ref={closeButtonRef}
              onClick={onClose}
              aria-label="Kapat"
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'var(--ledger-surface)',
                border: 'none',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                color: 'var(--ledger-ink-2)',
              }}
            >
              <X size={15} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-6 pt-1">
            <div className="mb-2 rounded-2xl px-4 py-[14px]" style={{ background: 'var(--ledger-surface)' }}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-ledger-mono text-[24px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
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
                  <div className="relative mt-2.5" style={{ height: 6, borderRadius: 3, background: 'var(--ledger-sunken)' }}>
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
              <div className="mb-2 rounded-2xl px-4 py-[14px]" style={{ background: 'var(--ledger-surface)' }}>
                <div className="mb-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Önceki döneme göre</div>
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
              <div className="mb-2 rounded-2xl px-4 py-1.5" style={{ background: 'var(--ledger-surface)' }}>
                <div className="pb-1 pt-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Mağazalar</div>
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

            <div className="rounded-2xl px-4 py-1.5" style={{ background: 'var(--ledger-surface)' }}>
              <div className="pb-1 pt-2.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>İşlemler</div>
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
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
};
