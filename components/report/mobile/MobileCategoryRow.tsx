import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CategorySpending } from '../../../types';
import { getCurrencySymbol } from '../../../utils';
import { getCategoryIcon } from './getCategoryIcon';
import { getStableCategoryColor } from './categoryColors';

const formatWholeCurrency = (value: number) =>
  `${getCurrencySymbol()}${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

interface MobileCategoryRowProps {
  category: CategorySpending;
  isDark?: boolean;
  userCategoryTarget?: number; // prorated monthly target set by the user
  /** Opens the full-screen category detail; the link is hidden when omitted. */
  onOpenDetail?: (categoryId: string) => void;
}

export const MobileCategoryRow: React.FC<MobileCategoryRowProps> = ({
  category,
  isDark = false,
  userCategoryTarget,
  onOpenDetail,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const Icon = getCategoryIcon(category.categoryName);
  const color = getStableCategoryColor(category.categoryId, category.categoryName);
  const hasUserTarget = userCategoryTarget !== undefined && userCategoryTarget > 0;

  // Prefer user-defined target over YNAB budget
  const targetAmount = hasUserTarget ? userCategoryTarget : category.budgetedAmount;
  const rawPct = targetAmount && targetAmount > 0 ? (category.totalAmount / targetAmount) * 100 : null;
  const budgetPct = rawPct !== null ? Math.min(100, Math.round(rawPct)) : null; // bar width capped
  const displayPct = rawPct !== null ? Math.round(rawPct) : null; // label shows real value
  const isOverBudget = (rawPct ?? 0) > 100;

  const merchants = useMemo(() => {
    const merchantMap = new Map<string, { amount: number; count: number }>();
    category.transactions.forEach((tx) => {
      const payee = tx.payee_name || 'Bilinmeyen';
      const amount = -(tx.amount / 1000);
      const existing = merchantMap.get(payee) ?? { amount: 0, count: 0 };
      merchantMap.set(payee, {
        amount: existing.amount + amount,
        count: existing.count + 1,
      });
    });

    return Array.from(merchantMap.entries())
      .map(([name, value]) => ({ name, ...value }))
      .filter((merchant) => merchant.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);
  }, [category.transactions]);

  return (
    <div
      id={`category-${category.categoryId}`}
      className="ledger-deferred-row overflow-hidden"
      style={{
        background: 'var(--ledger-surface)',
        borderRadius: 'var(--ledger-mobile-row-radius)',
        boxShadow: isDark
          ? 'inset 0 0 0 0.5px var(--ledger-hairline)'
          : '0 1px 2px rgba(0,0,0,0.03)',
      }}
    >
      <button
        type="button"
        className="flex w-full items-center gap-3 px-4 py-[14px] text-left"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-label={`${category.categoryName} detaylarını ${isOpen ? 'gizle' : 'göster'}`}
      >
        <div
          className="flex h-10 w-10 items-center justify-center shrink-0"
          style={{
            borderRadius: 'var(--ledger-radius-sm)',
            background: `${color}${isDark ? '33' : '22'}`,
            color,
          }}
        >
          <Icon size={19} strokeWidth={2} color={color} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <span
              className="truncate"
              style={{
                fontFamily: 'var(--mobile-display-font, var(--font-title))',
                fontSize: 15,
                fontWeight: 700,
                color: 'var(--ledger-ink-1)',
              }}
            >
              {category.categoryName}
            </span>
            {hasUserTarget && !isOverBudget && (
              <span
                style={{
                  padding: '1px 5px',
                  borderRadius: 4,
                  background: 'color-mix(in srgb, var(--theme-accent) 18%, transparent)',
                  color: 'var(--theme-accent)',
                  fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: 0.3,
                  flexShrink: 0,
                }}
              >
                B
              </span>
            )}
            {isOverBudget ? (
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: 'color-mix(in srgb, var(--ledger-neg) 16%, transparent)',
                  color: 'var(--ledger-neg)',
                  fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: 0.3,
                }}
              >
                AŞTI
              </span>
            ) : null}
          </div>

          <div className="mt-[3px] flex items-center gap-2">
            <span
              style={{
                fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                fontSize: 10,
                fontWeight: 500,
                color: 'var(--ledger-ink-3)',
              }}
            >
              {category.transactions.length} işlem
            </span>
            {budgetPct !== null ? (
              <>
                <span style={{ color: 'var(--ledger-ink-3)', fontSize: 9 }}>•</span>
                <div
                  style={{
                    position: 'relative',
                    flex: 1,
                    maxWidth: 80,
                    height: 3,
                    borderRadius: 2,
                    background: 'var(--ledger-sunken)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: `${budgetPct}%`,
                      borderRadius: 2,
                      background: isOverBudget ? 'var(--ledger-neg)' : color,
                    }}
                  />
                </div>
                <span
                  style={{
                    fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                    fontSize: 10,
                    fontWeight: 600,
                    color: isOverBudget ? 'var(--ledger-neg)' : 'var(--ledger-ink-3)',
                  }}
                >
                  %{displayPct}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div
            style={{
              fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
              fontSize: 15,
              fontWeight: 700,
              color: 'var(--ledger-ink-1)',
            }}
          >
            {formatWholeCurrency(category.totalAmount)}
          </div>
          {category.trendPct !== undefined && Math.abs(category.trendPct) >= 5 ? (
            <div
              style={{
                marginTop: 3,
                fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                fontSize: 10,
                fontWeight: 700,
                color: category.trendPct > 0 ? 'var(--ledger-warn)' : 'var(--ledger-pos)',
              }}
            >
              {category.trendPct > 0 ? '▲' : '▼'} {Math.abs(category.trendPct).toFixed(1)}%
            </div>
          ) : null}
        </div>

        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          color="var(--ledger-ink-3)"
        />
      </button>

      {isOpen ? (
        <div className="px-4 pb-3" style={{ paddingLeft: 68 }}>
          {merchants.length > 0 ? merchants.map((merchant) => (
            <div
              key={merchant.name}
              className="flex items-center justify-between py-2"
              style={{ borderTop: '0.5px solid var(--ledger-hairline)' }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--ledger-ink-2)',
                  }}
                >
                  {merchant.name}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                    fontSize: 10,
                    color: 'var(--ledger-ink-3)',
                  }}
                >
                  {merchant.count} işlem
                </div>
              </div>
              <div
                style={{
                  fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'var(--ledger-ink-2)',
                }}
              >
                {formatWholeCurrency(merchant.amount)}
              </div>
            </div>
          )) : (
            <div
              className="py-2 italic"
              style={{
                borderTop: '0.5px solid var(--ledger-hairline)',
                fontFamily: 'var(--font-body)',
                fontSize: 13,
                color: 'var(--ledger-ink-3)',
              }}
            >
              Bu dönemde net harcama yok
            </div>
          )}

          {onOpenDetail ? (
            <button
              type="button"
              onClick={() => onOpenDetail(category.categoryId)}
              className="mt-1.5 w-full"
              style={{
                minHeight: 'var(--ledger-mobile-touch-target)',
                borderRadius: 'var(--ledger-radius-sm)',
                border: 'none',
                background: 'var(--ledger-sunken)',
                color: 'var(--theme-accent)',
                fontFamily: 'var(--font-body)',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Detay sayfasını aç →
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
