import React, { useMemo } from 'react';
import { CategorySpending } from '../../../types';
import { formatCurrency } from '../../../utils';
import { getStableCategoryColor } from './categoryColors';

const REMAINDER_COLOR = '#D8D4CF';

const formatCompactCurrency = (value: number, currencySymbol: string) => {
  const absValue = Math.abs(value);
  const scale = absValue >= 1_000_000 ? 1_000_000 : absValue >= 1_000 ? 1_000 : 1;
  const suffix = scale === 1_000_000 ? 'm' : scale === 1_000 ? 'k' : '';
  const scaled = (value / scale).toLocaleString('tr-TR', { maximumFractionDigits: scale === 1 ? 0 : 1 });
  return `${currencySymbol}${scaled}${suffix}`;
};

interface DonutSlice {
  id: string;
  name: string;
  amount: number;
  pct: number;
  color: string;
  offset: number;
  isRemainder?: boolean;
}

interface MobileDonutChartCardProps {
  categories: CategorySpending[];
  /** Report total, in display currency units (not YNAB milliunits). */
  total: number;
  maxSlices?: number;
  legendCount?: number;
  currencySymbol?: string;
}

export const MobileDonutChartCard: React.FC<MobileDonutChartCardProps> = ({
  categories,
  total,
  maxSlices = 6,
  legendCount = 4,
  currencySymbol = '₺',
}) => {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const reportTotal = Number.isFinite(total) && total > 0 ? total : 0;

  const { slices, categoryTotal, chartTotal, remainderAmount } = useMemo(() => {
    const positiveCategories = categories
      .filter((category) => Number.isFinite(category.totalAmount) && category.totalAmount > 0)
      .sort((a, b) => b.totalAmount - a.totalAmount);
    const positiveCategoryTotal = positiveCategories.reduce((sum, category) => sum + category.totalAmount, 0);
    // Keep a valid 100% ring even when category aggregation and report total
    // disagree. The mismatch is surfaced below instead of silently hidden.
    const visualTotal = Math.max(reportTotal, positiveCategoryTotal);
    const visibleCount = Math.max(0, Math.min(positiveCategories.length, maxSlices, legendCount));
    const displayedCategories = positiveCategories.slice(0, visibleCount);
    const displayedTotal = displayedCategories.reduce((sum, category) => sum + category.totalAmount, 0);
    const remaining = Math.max(visualTotal - displayedTotal, 0);

    const result: DonutSlice[] = [];
    let offset = 0;
    displayedCategories.forEach((category) => {
      const pct = visualTotal > 0 ? category.totalAmount / visualTotal : 0;
      result.push({
        id: category.categoryId,
        name: category.categoryName,
        amount: category.totalAmount,
        pct,
        color: getStableCategoryColor(category.categoryId, category.categoryName),
        offset,
      });
      offset += pct;
    });

    if (remaining > 0) {
      result.push({
        id: '__remaining__',
        name: positiveCategoryTotal > displayedTotal
          ? (Math.abs(positiveCategoryTotal - reportTotal) > 0.01
            ? 'Diğer kategoriler / dağıtılmamış fark'
            : 'Diğer kategoriler')
          : 'Dağıtılmamış tutar',
        amount: remaining,
        pct: visualTotal > 0 ? remaining / visualTotal : 0,
        color: REMAINDER_COLOR,
        offset,
        isRemainder: true,
      });
    }

    return {
      slices: result,
      categoryTotal: positiveCategoryTotal,
      chartTotal: visualTotal,
      remainderAmount: remaining,
    };
  }, [categories, legendCount, maxSlices, total]);

  const mismatch = Math.abs(categoryTotal - reportTotal) > 0.01;
  const accessibleDescription = slices
    .map((slice) => `${slice.name}: ${formatCurrency(slice.amount, currencySymbol)}, yüzde ${(slice.pct * 100).toFixed(1)}`)
    .join('; ');

  return (
    <div className="ledger-mobile-card mb-2 p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
      <div className="mb-3 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
        Dağılım
      </div>
      <div className="flex items-center gap-4">
        <svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label={`Kategori dağılımı. Rapor toplamı ${formatCurrency(reportTotal, currencySymbol)}. ${accessibleDescription}`}>
          {slices.map((slice) => {
            const len = circumference * slice.pct;
            return (
              <circle
                key={slice.id}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="16"
                strokeDasharray={`${Math.max(len - 2, 0)} ${circumference - len + 2}`}
                strokeDashoffset={-circumference * slice.offset}
                transform="rotate(-90 60 60)"
              />
            );
          })}
          <text
            x="60"
            y="58"
            textAnchor="middle"
            style={{
              fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
              fontSize: 14,
              fontWeight: 700,
              fill: 'var(--ledger-ink-1)',
            }}
          >
            {formatCompactCurrency(reportTotal, currencySymbol)}
          </text>
          <text
            x="60"
            y="72"
            textAnchor="middle"
            style={{ fontFamily: 'var(--font-body)', fontSize: 9, fill: 'var(--ledger-ink-3)' }}
          >
            TOPLAM
          </text>
        </svg>

        <div className="min-w-0 flex-1">
          {slices.map((slice) => (
            <div key={slice.id} className="flex items-center gap-2 py-[5px]" title={`${slice.name}: ${formatCurrency(slice.amount, currencySymbol)}`}>
              <div className="h-2 w-2 flex-shrink-0 rounded-[2px]" style={{ background: slice.color }} />
              <span className="min-w-0 flex-1 truncate text-[12px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>
                {slice.name}
              </span>
              <span className="whitespace-nowrap text-right">
                <span className="block font-ledger-mono text-[11px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                  {formatCurrency(slice.amount, currencySymbol)}
                </span>
                <span className="block font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>
                  %{(slice.pct * 100).toFixed(1)}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {mismatch ? (
        <p className="mt-2 text-[10px] leading-4" style={{ color: 'var(--ledger-ink-3)' }}>
          Kategori toplamı {formatCurrency(categoryTotal, currencySymbol)}, rapor toplamı {formatCurrency(reportTotal, currencySymbol)}. Dağılım halkası {formatCurrency(chartTotal, currencySymbol)} üzerinden ölçeklendi; fark kategorilere dağıtılmamış tutarı gösterir.
        </p>
      ) : null}
      {slices.length === 0 || (remainderAmount > 0 && categoryTotal === 0) ? (
        <p className="mt-2 text-[10px] leading-4" style={{ color: 'var(--ledger-ink-3)' }}>
          Kategori kırılımı bulunmadığı için tutar dağılımı gösterilemiyor.
        </p>
      ) : null}
    </div>
  );
};
