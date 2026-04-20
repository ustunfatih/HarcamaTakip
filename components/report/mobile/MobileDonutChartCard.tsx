import React, { useMemo } from 'react';
import { CategorySpending } from '../../../types';

const MUTED_PALETTE = ['#7C8C74', '#B07A6B', '#8C7A9A', '#C8A36F', '#6B8C94', '#9A8476', '#7689A8', '#A8856B'];
const REMAINDER_COLOR = '#D8D4CF';

const formatCompactCurrency = (value: number) => `₺${(value / 1000).toFixed(1)}k`;

interface DonutSlice {
  id: string;
  name: string;
  pct: number;
  color: string;
  offset: number;
}

interface MobileDonutChartCardProps {
  categories: CategorySpending[];
  total: number;
  maxSlices?: number;
  legendCount?: number;
}

export const MobileDonutChartCard: React.FC<MobileDonutChartCardProps> = ({
  categories,
  total,
  maxSlices = 6,
  legendCount = 4,
}) => {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;

  const slices = useMemo<DonutSlice[]>(() => {
    const topCats = [...categories]
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, maxSlices);

    const result: DonutSlice[] = [];
    let offset = 0;

    topCats.forEach((cat, index) => {
      const pct = cat.totalAmount / Math.max(total, 1);
      result.push({
        id: cat.categoryId,
        name: cat.categoryName,
        pct,
        color: MUTED_PALETTE[index % MUTED_PALETTE.length],
        offset,
      });
      offset += pct;
    });

    // Fill remaining percentage so the chart always shows 100%
    const remaining = 1 - offset;
    if (remaining > 0.001) {
      result.push({
        id: '__remaining__',
        name: 'Diğer',
        pct: remaining,
        color: REMAINDER_COLOR,
        offset,
      });
    }

    return result;
  }, [categories, total, maxSlices]);

  const legendSlices = slices.filter((s) => s.id !== '__remaining__').slice(0, legendCount);

  return (
    <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
      <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>
        Dağılım
      </div>
      <div className="flex items-center gap-4">
        <svg width="120" height="120" viewBox="0 0 120 120">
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
            {formatCompactCurrency(total)}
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

        <div className="flex-1">
          {legendSlices.map((slice) => (
            <div key={slice.id} className="flex items-center gap-2 py-[5px]">
              <div className="h-2 w-2 rounded-[2px]" style={{ background: slice.color }} />
              <span className="flex-1 text-[12px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>
                {slice.name}
              </span>
              <span className="font-ledger-mono text-[11px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                %{(slice.pct * 100).toFixed(1)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
