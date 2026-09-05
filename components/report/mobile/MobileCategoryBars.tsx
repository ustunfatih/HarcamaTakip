import React from 'react';
import { CategorySpending } from '../../../types';
import { formatWholeCurrency } from './ledgerFormat';
import { getStableCategoryColor } from './categoryColors';

interface MobileCategoryBarsProps {
  categories: CategorySpending[];
  total: number;
  onOpenCategory?: (categoryId: string) => void;
}

export const MobileCategoryBars: React.FC<MobileCategoryBarsProps> = ({ categories, total, onOpenCategory }) => {
  const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const max = Math.max(sorted[0]?.totalAmount ?? 0, 1);

  return (
    <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label="Kategori harcama çubukları">
      <div className="mb-1 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Para nereye gitti?</div>
      <p className="mb-4 text-[13px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
        En yüksek harcamaları tutar, pay ve önceki döneme göre değişimiyle karşılaştır.
      </p>
      {sorted.length === 0 ? (
        <div className="text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>Bu dönemde kategorili harcama yok.</div>
      ) : (
        <div className="space-y-3.5">
          {sorted.map((category) => {
            const share = total > 0 ? (category.totalAmount / total) * 100 : 0;
            const color = getStableCategoryColor(category.categoryId, category.categoryName);
            const change = typeof category.trendPct === 'number' && Math.abs(category.trendPct) >= 5
              ? `${category.trendPct > 0 ? '↑' : '↓'} %${Math.abs(category.trendPct).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`
              : 'Belirgin değişim yok';
            const changeColor = category.trendPct && category.trendPct > 0 ? 'var(--ledger-warn)' : category.trendPct && category.trendPct < 0 ? 'var(--ledger-pos)' : 'var(--ledger-ink-3)';
            return (
              <button
                key={category.categoryId}
                type="button"
                className="block w-full text-left"
                onClick={() => onOpenCategory?.(category.categoryId)}
                aria-label={`${category.categoryName}, ${formatWholeCurrency(category.totalAmount)}, yüzde ${Math.round(share)}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-[14px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>{category.categoryName}</span>
                  <span className="shrink-0 font-ledger-mono text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{formatWholeCurrency(category.totalAmount)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--ledger-sunken)' }}>
                  <div style={{ width: `${Math.max(share > 0 ? 4 : 0, Math.min(100, (category.totalAmount / max) * 100))}%`, height: '100%', borderRadius: 999, background: color, transition: 'width 400ms ease' }} />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span style={{ color: 'var(--ledger-ink-3)' }}>{Math.round(share)}% · {category.transactions.length} işlem</span>
                  <span style={{ color: changeColor }}>{change}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
