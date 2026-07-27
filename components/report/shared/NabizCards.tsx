import React, { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../../../types';
import { ReportFlagOption } from '../mobile/types';
import { formatWholeCurrency } from '../mobile/ledgerFormat';

const cardStyle: React.CSSProperties = { background: 'var(--ledger-surface)', borderRadius: 20 };
const WHO_COLORS = ['var(--theme-accent)', 'var(--ledger-ink-2)', 'var(--ledger-ink-3)'];

const sumNegativeTransactions = (transactions: YNABTransaction[]) =>
  transactions.reduce((sum, tx) => sum + Math.max(0, -(tx.amount / 1000)), 0);

export interface DayOfWeekRow {
  label: string;
  amount: number;
}

/** Monday-first day-of-week spend, shared by both Nabız views. */
export const useDayOfWeek = (reportData: ReportData): DayOfWeekRow[] =>
  useMemo(() => {
    const stats = reportData.dayOfWeekStats?.length === 7 ? reportData.dayOfWeekStats : new Array(7).fill(0);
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

export const useBusiestDay = (rows: DayOfWeekRow[]) =>
  useMemo(() => {
    const fullNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    if (total <= 0) return null;
    const maxIndex = rows.reduce((best, row, index) => (row.amount > rows[best].amount ? index : best), 0);
    return { name: fullNames[maxIndex], pct: Math.round((rows[maxIndex].amount / total) * 100) };
  }, [rows]);

/** "Hafta ritmi" — day-of-week bars, weekend highlighted. */
export const WeekRhythmCard: React.FC<{ rows: DayOfWeekRow[]; height?: number }> = ({ rows, height = 90 }) => {
  const max = Math.max(...rows.map((row) => row.amount), 1);
  const average = rows.reduce((sum, row) => sum + row.amount, 0) / 7;

  return (
    <div className="p-[18px]" style={cardStyle}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Hafta Ritmi</div>
        <div className="font-ledger-mono text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
          ort. {formatWholeCurrency(average)}
        </div>
      </div>
      <div className="flex items-end gap-2" style={{ height }}>
        {rows.map((row, index) => {
          const weekend = index >= 5;
          return (
            <div key={row.label} className="flex flex-1 flex-col items-center gap-1.5">
              <div
                className="ledger-bar-in w-full rounded-md"
                style={{
                  height: `${Math.max((row.amount / max) * (height - 10), 8)}px`,
                  background: weekend ? 'var(--theme-accent)' : 'var(--ledger-sunken)',
                  animationDelay: `${index * 40}ms`,
                  transition: 'height 450ms ease',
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
  );
};

export const useWhoSplit = (reportData: ReportData, FLAGS: ReportFlagOption[]) =>
  useMemo(() => {
    const rows = FLAGS.filter((flag) => flag.value)
      .map((flag) => {
        const amount = reportData.categories.reduce((sum, category) => {
          const flagTransactions = category.transactions.filter(
            (tx) => tx.flag_color === flag.value || tx.flag_name === flag.label
          );
          return sum + sumNegativeTransactions(flagTransactions);
        }, 0);
        return { ...flag, amount };
      })
      .filter((row) => row.amount > 0);
    const total = rows.reduce((sum, row) => sum + row.amount, 0) || 1;
    return rows.map((row) => ({ ...row, pct: (row.amount / total) * 100 }));
  }, [FLAGS, reportData.categories]);

/** "Kim harcadı" — stacked share bar plus a row per person. */
export const WhoSpentCard: React.FC<{ rows: ReturnType<typeof useWhoSplit> }> = ({ rows }) => {
  if (rows.length === 0) return null;
  return (
    <div className="p-[18px]" style={cardStyle}>
      <div className="mb-3 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Kim Harcadı</div>
      <div className="mb-3 flex h-2 overflow-hidden rounded">
        {rows.map((row, index) => (
          <div
            key={row.value}
            style={{
              width: `${row.pct}%`,
              background: WHO_COLORS[index % WHO_COLORS.length],
              transition: 'width 500ms ease',
            }}
          />
        ))}
      </div>
      {rows.map((row, index) => {
        const color = WHO_COLORS[index % WHO_COLORS.length];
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
            <span className="flex-1 truncate text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>
              {row.label}
            </span>
            <span className="mr-3 font-ledger-mono text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>
              %{row.pct.toFixed(0)}
            </span>
            <span className="font-ledger-mono text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatWholeCurrency(row.amount)}
            </span>
          </div>
        );
      })}
    </div>
  );
};
