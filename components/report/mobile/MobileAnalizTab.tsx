import React, { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../../../types';
import { ReportFlagOption } from './types';
import { MobileKumulatifCard } from './MobileKumulatifCard';

const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

const sumNegativeTransactions = (transactions: YNABTransaction[]) =>
  transactions.reduce((sum, tx) => sum + Math.max(0, -(tx.amount / 1000)), 0);

interface MobileAnalizTabProps {
  reportData: ReportData;
  FLAGS: ReportFlagOption[];
}

export const MobileAnalizTab: React.FC<MobileAnalizTabProps> = ({ reportData, FLAGS }) => {
  const latestComparison = reportData.comparisonData?.[reportData.comparisonData.length - 1];
  const comparisonDelta = latestComparison && latestComparison.current !== null
    ? latestComparison.current - latestComparison.previous
    : null;
  const comparisonPct = latestComparison && comparisonDelta !== null && latestComparison.previous > 0
    ? (comparisonDelta! / latestComparison.previous) * 100
    : null;
  const topDrivers = useMemo(() => Object.entries(reportData.categoryTrends ?? {})
    .map(([categoryId, trend]) => ({
      categoryId,
      name: reportData.categories.find((category) => category.categoryId === categoryId)?.categoryName ?? 'Kategori',
      change: trend.changePercentage,
    }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 3), [reportData.categories, reportData.categoryTrends]);
  const dowData = useMemo(() => {
    const stats = reportData.dayOfWeekStats?.length === 7 ? reportData.dayOfWeekStats : Array(7).fill(0);
    return [
      { label: 'Pzt', amount: stats[1] ?? 0 },
      { label: 'Sal', amount: stats[2] ?? 0 },
      { label: 'Çar', amount: stats[3] ?? 0 },
      { label: 'Per', amount: stats[4] ?? 0 },
      { label: 'Cum', amount: stats[5] ?? 0 },
      { label: 'Cmt', amount: stats[6] ?? 0 },
      { label: 'Paz', amount: stats[0] ?? 0 },
    ];
  }, [reportData.dayOfWeekStats]);

  const whoSplit = useMemo(() => {
    const rows = FLAGS.filter((flag) => flag.value).map((flag) => {
      const amount = reportData.categories.reduce((sum, category) => {
        const flagTransactions = category.transactions.filter((tx) =>
          tx.flag_color === flag.value || tx.flag_name === flag.label
        );
        return sum + sumNegativeTransactions(flagTransactions);
      }, 0);
      return { ...flag, amount };
    }).filter((row) => row.amount > 0);

    const totalAmount = rows.reduce((sum, row) => sum + row.amount, 0) || 1;
    return rows.map((row) => ({
      ...row,
      pct: (row.amount / totalAmount) * 100,
    }));
  }, [FLAGS, reportData.categories]);

  const busiestDay = useMemo(() => {
    const fullNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
    const total = dowData.reduce((sum, row) => sum + row.amount, 0);
    if (total <= 0) return null;
    const maxIndex = dowData.reduce((best, row, index) => (row.amount > dowData[best].amount ? index : best), 0);
    return {
      name: fullNames[maxIndex],
      pct: Math.round((dowData[maxIndex].amount / total) * 100),
    };
  }, [dowData]);

  return (
    <div className="px-4 pb-24">
      <section className="mb-3 rounded-[22px] p-5" style={{ background: 'var(--ledger-surface)' }}>
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Dönem karşılaştırması</div>
        {comparisonDelta === null ? (
          <div className="mt-2 text-[14px] leading-6" style={{ color: 'var(--ledger-ink-2)' }}>
            Karşılaştırma için önceki döneme ait yeterli veri bulunmuyor.
          </div>
        ) : (
          <>
            <div className="mt-2 text-[22px] font-bold leading-tight" style={{ color: 'var(--ledger-ink-1)' }}>
              Önceki döneme göre {formatWholeCurrency(Math.abs(comparisonDelta))} {comparisonDelta <= 0 ? 'daha az' : 'daha fazla'} harcadın.
            </div>
            {comparisonPct !== null ? <div className="mt-2 text-[13px] font-semibold" style={{ color: comparisonDelta <= 0 ? 'var(--ledger-pos)' : 'var(--ledger-neg)' }}>%{Math.abs(comparisonPct).toFixed(0)} değişim</div> : null}
          </>
        )}
      </section>

      {topDrivers.length > 0 ? (
        <section className="mb-3 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
          <div className="label-caps mb-2" style={{ color: 'var(--ledger-ink-3)' }}>Değişimi etkileyenler</div>
          {topDrivers.map((driver) => <div key={driver.categoryId} className="flex items-center justify-between border-t py-2 first:border-t-0" style={{ borderColor: 'var(--ledger-hairline)' }}><span className="text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>{driver.name}</span><span className="font-ledger-mono text-[12px] font-bold" style={{ color: driver.change > 0 ? 'var(--ledger-neg)' : 'var(--ledger-pos)' }}>{driver.change > 0 ? '+' : ''}{driver.change.toFixed(0)}%</span></div>)}
        </section>
      ) : null}
      {busiestDay ? (
        <p className="display-l mb-4 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>En yoğun günün </span>
          <span style={{ color: 'var(--ledger-ink-1)' }}>{busiestDay.name}</span>
          <span style={{ color: 'var(--ink-narrative)' }}> — haftalık harcamanın </span>
          <span style={{ color: 'var(--ledger-ink-1)' }}>%{busiestDay.pct}'i</span>
          <span style={{ color: 'var(--ink-narrative)' }}>.</span>
        </p>
      ) : null}
      <div className="mb-2">
        <MobileKumulatifCard reportData={reportData} />
      </div>

      <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Hafta Ritmi</div>
          <div className="font-ledger-mono text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
            ort. {formatWholeCurrency(dowData.reduce((sum, row) => sum + row.amount, 0) / 7)}
          </div>
        </div>

        <div className="flex h-[90px] items-end gap-2">
          {dowData.map((row, index) => {
            const max = Math.max(...dowData.map((item) => item.amount), 1);
            const weekend = index >= 5;
            return (
              <div key={row.label} className="flex flex-1 flex-col items-center gap-1.5">
                <div
                  className="w-full rounded-md"
                  style={{
                    height: `${Math.max((row.amount / max) * 80, 8)}px`,
                    background: weekend ? 'var(--theme-accent)' : 'var(--ledger-sunken)',
                  }}
                />
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 10,
                    fontWeight: weekend ? 700 : 500,
                    color: weekend ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)',
                  }}
                >
                  {row.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="mb-3 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Kim Harcadı</div>
        <div className="mb-3 flex h-2 overflow-hidden rounded">
          {whoSplit.map((row, index) => (
            <div
              key={row.value}
              style={{
                width: `${row.pct}%`,
                background: [ 'var(--theme-accent)', 'var(--ledger-ink-2)', 'var(--ledger-ink-3)' ][index % 3],
              }}
            />
          ))}
        </div>
        {whoSplit.map((row, index) => {
          const color = [ 'var(--theme-accent)', 'var(--ledger-ink-2)', 'var(--ledger-ink-3)' ][index % 3];
          return (
            <div
              key={row.value}
              className="flex items-center gap-2 py-2"
              style={{ borderTop: index === 0 ? 'none' : '0.5px solid var(--ledger-hairline)' }}
            >
              <div
                className="grid h-7 w-7 place-items-center"
                style={{
                  borderRadius: 14,
                  background: `color-mix(in srgb, ${color} 18%, transparent)`,
                  color,
                  fontFamily: 'var(--font-body)',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {row.label.slice(0, 1)}
              </div>
              <span className="flex-1 text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>{row.label}</span>
              <span className="mr-3 font-ledger-mono text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>%{row.pct.toFixed(0)}</span>
              <span className="font-ledger-mono text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                {formatWholeCurrency(row.amount)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
