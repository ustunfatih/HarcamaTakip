import React from 'react';
import { ReportBriefComparison, YtdComparisonContext } from '../../../types';
import { formatWholeCurrency } from './ledgerFormat';

const rangeLabel = (value?: string) => value || 'Tarih bilgisi yok';

const deltaCopy = (delta: number) => {
  if (delta > 0) return `${formatWholeCurrency(Math.abs(delta))} fazla`;
  if (delta < 0) return `${formatWholeCurrency(Math.abs(delta))} az`;
  return 'Aynı seviyede';
};

const deltaColor = (delta: number) => {
  if (delta > 0) return 'var(--ledger-warn)';
  if (delta < 0) return 'var(--ledger-pos)';
  return 'var(--ledger-ink-2)';
};

interface MobileChangeComparisonCardProps {
  title: string;
  comparison: ReportBriefComparison | null | undefined;
}

export const MobileChangeComparisonCard: React.FC<MobileChangeComparisonCardProps> = ({ title, comparison }) => {
  if (!comparison) {
    return (
      <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label={title}>
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>{title}</div>
        <p className="mt-2 text-[14px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
          Bu karşılaştırma için yeterli geçmiş veri bulunmuyor.
        </p>
      </section>
    );
  }

  const max = Math.max(comparison.currentTotal, comparison.previousTotal, 1);
  const pct = comparison.deltaPct !== null && comparison.deltaPct !== undefined
    ? ` · %${Math.abs(comparison.deltaPct).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`
    : '';
  const driver = comparison.topDrivers[0];

  return (
    <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label={title}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>{title}</div>
          <div className="mt-1 text-[16px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>
            {comparison.currentRange.shortLabel || comparison.currentRange.label}
          </div>
        </div>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: `color-mix(in srgb, ${deltaColor(comparison.deltaAmount)} 13%, transparent)`, color: deltaColor(comparison.deltaAmount) }}>
          {comparison.deltaAmount > 0 ? '↑' : comparison.deltaAmount < 0 ? '↓' : '→'} {deltaCopy(comparison.deltaAmount)}{pct}
        </span>
      </div>

      <p className="mt-3 text-[14px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>
        {comparison.summaryText || `Bu dönemde ${deltaCopy(comparison.deltaAmount)}.`}
      </p>

      <div className="mt-4 space-y-3" aria-label={`${title} dönem değerleri`}>
        <ComparisonBar label="Bu dönem" range={comparison.currentRange.label} value={comparison.currentTotal} max={max} color="var(--theme-accent)" />
        <ComparisonBar label="Önceki eş dönem" range={comparison.previousRange.label} value={comparison.previousTotal} max={max} color="var(--ledger-ink-3)" />
      </div>

      <div className="mt-4 border-t pt-3 text-[13px] font-semibold leading-5" style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-2)' }}>
        <span style={{ color: 'var(--ledger-ink-3)' }}>En büyük değişim: </span>
        {comparison.driverSummary || (driver ? `${driver.label} (${deltaCopy(driver.amountDelta)}).` : 'Belirgin bir kategori değişimi yok.')}
      </div>
    </section>
  );
};

const ComparisonBar: React.FC<{ label: string; range: string; value: number; max: number; color: string }> = ({ label, range, value, max, color }) => (
  <div>
    <div className="flex items-baseline justify-between gap-3">
      <span className="min-w-0 truncate text-[12px] font-bold" style={{ color: 'var(--ledger-ink-2)' }}>{label} <span className="font-medium" style={{ color: 'var(--ledger-ink-3)' }}>· {rangeLabel(range)}</span></span>
      <span className="shrink-0 font-ledger-mono text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>{formatWholeCurrency(value)}</span>
    </div>
    <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--ledger-sunken)' }}>
      <div style={{ width: `${Math.max(value > 0 ? 4 : 0, (value / max) * 100)}%`, height: '100%', borderRadius: 999, background: color }} />
    </div>
  </div>
);

interface MobileYtdChangeCardProps {
  ytd: YtdComparisonContext | undefined;
}

export const MobileYtdChangeCard: React.FC<MobileYtdChangeCardProps> = ({ ytd }) => {
  if (!ytd || ytd.status === 'loading') {
    return (
      <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label="Yılbaşından bu yana">
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Yılbaşından bu yana</div>
        <p className="mt-2 text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>Yıllık karşılaştırma hazırlanıyor.</p>
      </section>
    );
  }
  if (ytd.status === 'error' || ytd.currentTotal === undefined || ytd.previousTotal === undefined) {
    return (
      <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label="Yılbaşından bu yana">
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Yılbaşından bu yana</div>
        <p className="mt-2 text-[14px] font-semibold leading-5" style={{ color: 'var(--ledger-ink-2)' }}>Aynı tarihlerle yıllık karşılaştırma şu an hesaplanamıyor.</p>
      </section>
    );
  }

  const delta = ytd.deltaAmount ?? ytd.currentTotal - ytd.previousTotal;
  const max = Math.max(ytd.currentTotal, ytd.previousTotal, 1);
  const currentRange = `${rangeLabel(ytd.currentStartDate)} – ${rangeLabel(ytd.currentEndDate)}`;
  const previousRange = `${rangeLabel(ytd.previousStartDate)} – ${rangeLabel(ytd.previousEndDate)}`;

  return (
    <section className="ledger-mobile-card px-[18px] py-4" style={{ background: 'var(--ledger-surface)' }} aria-label="Yılbaşından bu yana">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Yılbaşından bu yana</div>
          <div className="mt-1 text-[16px] font-extrabold" style={{ color: 'var(--ledger-ink-1)' }}>Aynı tarihlerle geçen yıl</div>
        </div>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: `color-mix(in srgb, ${deltaColor(delta)} 13%, transparent)`, color: deltaColor(delta) }}>
          {delta > 0 ? '↑' : delta < 0 ? '↓' : '→'} {deltaCopy(delta)}
        </span>
      </div>
      <div className="mt-4 space-y-3">
        <ComparisonBar label="Bu yıl" range={currentRange} value={ytd.currentTotal} max={max} color="var(--theme-accent)" />
        <ComparisonBar label="Geçen yıl" range={previousRange} value={ytd.previousTotal} max={max} color="var(--ledger-ink-3)" />
      </div>
      <div className="mt-4 border-t pt-3 text-[13px] font-semibold leading-5" style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-2)' }}>
        <span style={{ color: 'var(--ledger-ink-3)' }}>Yorum: </span>
        {ytd.topDriver ? `${ytd.topDriver.label} kaleminde ${deltaCopy(ytd.topDriver.amountDelta)}.` : 'Belirgin bir yıllık kategori değişimi yok.'}
      </div>
    </section>
  );
};
