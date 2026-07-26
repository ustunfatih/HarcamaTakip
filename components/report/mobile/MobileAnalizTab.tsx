import React, { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../../../types';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';
import { ReportFlagOption } from './types';
import { MobilePulseCards } from './MobilePulseCards';
import { formatWholeCurrency } from './ledgerFormat';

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

  const pulseLead = useMemo(() => {
    const riser = topDrivers.find((driver) => driver.change > 0);
    const saver = topDrivers.find((driver) => driver.change < 0);
    if (!riser && !saver) return null;
    return { riser, saver };
  }, [topDrivers]);

  return (
    <div className="ledger-rise px-4 pb-24">
      {pulseLead ? (
        <p className="display-l mb-3.5 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>Bu dönemin nabzı: </span>
          {pulseLead.riser ? (
            <span style={{ color: 'var(--ledger-ink-1)' }}>{pulseLead.riser.name} harcaman yükseldi</span>
          ) : null}
          {pulseLead.riser && pulseLead.saver ? (
            <>
              <span style={{ color: 'var(--ink-narrative)' }}>, {pulseLead.saver.name} kaleminde ise </span>
              <span style={{ color: 'var(--ledger-pos)' }}>tasarruf</span>
              <span style={{ color: 'var(--ink-narrative)' }}> var</span>
            </>
          ) : null}
          {!pulseLead.riser && pulseLead.saver ? (
            <>
              <span style={{ color: 'var(--ledger-pos)' }}>{pulseLead.saver.name} kaleminde tasarruf</span>
              <span style={{ color: 'var(--ink-narrative)' }}> var</span>
            </>
          ) : null}
          <span style={{ color: 'var(--ink-narrative)' }}>.</span>
        </p>
      ) : comparisonDelta !== null ? (
        <p className="display-l mb-3.5 mt-1">
          <span style={{ color: 'var(--ink-narrative)' }}>Önceki döneme göre </span>
          <span style={{ color: comparisonDelta <= 0 ? 'var(--ledger-pos)' : 'var(--ledger-neg)' }}>
            {formatWholeCurrency(Math.abs(comparisonDelta))} {comparisonDelta <= 0 ? 'daha az' : 'daha fazla'}
          </span>
          <span style={{ color: 'var(--ink-narrative)' }}> harcadın</span>
          {comparisonPct !== null ? (
            <span style={{ color: 'var(--ink-narrative)' }}> — %{Math.abs(comparisonPct).toFixed(0)} değişim</span>
          ) : null}
          <span style={{ color: 'var(--ink-narrative)' }}>.</span>
        </p>
      ) : null}

      <MobilePulseCards intelligence={reportData.monthlyIntelligence} />

      {busiestDay ? (
        <p className="mb-3 mt-1 px-1 text-[13px] font-semibold leading-6" style={{ color: 'var(--ledger-ink-2)' }}>
          En yoğun günün {busiestDay.name} — haftalık harcamanın %{busiestDay.pct}'i.
        </p>
      ) : null}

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

      {/* Full intelligence breakdown sits below the curated pulse cards. */}
      <div className="mt-2">
        <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} compact />
      </div>
    </div>
  );
};
