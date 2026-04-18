import React, { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../../../types';
import { ReportFlagOption } from './types';

const MUTED_PALETTE = ['#7C8C74','#B07A6B','#8C7A9A','#C8A36F','#6B8C94','#9A8476','#7689A8','#A8856B'];

const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

const formatCompactCurrency = (value: number) => `₺${(value / 1000).toFixed(1)}k`;

const sumNegativeTransactions = (transactions: YNABTransaction[]) =>
  transactions.reduce((sum, tx) => sum + Math.max(0, -(tx.amount / 1000)), 0);

interface MobileAnalizTabProps {
  reportData: ReportData;
  FLAGS: ReportFlagOption[];
}

export const MobileAnalizTab: React.FC<MobileAnalizTabProps> = ({ reportData, FLAGS }) => {
  const cumulativePoints = reportData.comparisonData ?? [];
  const currentPoints = cumulativePoints.filter((point) => point.current !== null);
  const previousPoints = cumulativePoints.filter((point) => point.previous !== null);
  const total = reportData.totalSpent;
  const lastCurrentPoint = currentPoints[currentPoints.length - 1];
  const lastPreviousPoint = previousPoints[previousPoints.length - 1];
  const topCategories = [...reportData.categories].sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 6);
  const donutLegend = topCategories.slice(0, 4);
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

  const currentPath = useMemo(() => {
    if (!currentPoints.length) return '';
    const maxY = Math.max(...previousPoints.map((point) => point.previous), ...currentPoints.map((point) => point.current ?? 0), total, 1);
    const W = 320;
    const H = 170;
    const PAD = { l: 30, r: 12, t: 10, b: 20 };
    const x = (index: number) => PAD.l + ((index - 1) / Math.max(currentPoints.length - 1, 1)) * (W - PAD.l - PAD.r);
    const y = (value: number) => H - PAD.b - (value / maxY) * (H - PAD.t - PAD.b);
    return currentPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.index || index + 1)} ${y(point.current ?? 0)}`).join(' ');
  }, [currentPoints, previousPoints, total]);

  const previousPath = useMemo(() => {
    if (!previousPoints.length) return '';
    const maxY = Math.max(...previousPoints.map((point) => point.previous), ...currentPoints.map((point) => point.current ?? 0), total, 1);
    const W = 320;
    const H = 170;
    const PAD = { l: 30, r: 12, t: 10, b: 20 };
    const x = (index: number) => PAD.l + ((index - 1) / Math.max(previousPoints.length - 1, 1)) * (W - PAD.l - PAD.r);
    const y = (value: number) => H - PAD.b - (value / maxY) * (H - PAD.t - PAD.b);
    return previousPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.index || index + 1)} ${y(point.previous)}`).join(' ');
  }, [currentPoints, previousPoints, total]);

  let arcOffset = 0;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="px-4 pb-24">
      <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="mb-1 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>Kümülatif</div>
            <div className="mt-1 text-[24px] font-bold font-ledger-mono" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatWholeCurrency(total)}
            </div>
          </div>
          <div className="text-right">
              <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                background: 'color-mix(in srgb, var(--ledger-pos) 16%, transparent)',
                color: 'var(--ledger-pos)',
                fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                fontSize: 11,
                fontWeight: 700,
              }}
              >
              ▼ {formatWholeCurrency(Math.abs((lastCurrentPoint?.current ?? 0) - (lastPreviousPoint?.previous ?? 0)))}
            </span>
            <div className="mt-1 text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>vs geçen ay</div>
          </div>
        </div>

        <svg viewBox="0 0 320 170" className="mt-2 block w-full">
          <defs>
            <linearGradient id="ledgerArea" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.33, 0.66, 1].map((ratio) => {
            const y = 10 + ratio * 120;
            return <line key={ratio} x1="30" x2="308" y1={y} y2={y} stroke="var(--ledger-hairline)" />;
          })}
          {previousPath ? <path d={previousPath} fill="none" stroke="var(--ledger-ink-3)" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.5" /> : null}
          {currentPath ? <path d={`${currentPath} L 308 150 L 30 150 Z`} fill="url(#ledgerArea)" /> : null}
          {currentPath ? <path d={currentPath} fill="none" stroke="var(--theme-accent)" strokeWidth="2.25" strokeLinecap="round" /> : null}
        </svg>
      </div>

      <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>Dağılım</div>
        <div className="flex items-center gap-4">
          <svg width="120" height="120" viewBox="0 0 120 120">
            {topCategories.map((category, index) => {
              const pct = category.totalAmount / Math.max(total, 1);
              const len = circumference * pct;
              const currentOffset = arcOffset;
              arcOffset += pct;
              return (
                <circle
                  key={category.categoryId}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={MUTED_PALETTE[index % MUTED_PALETTE.length]}
                  strokeWidth="16"
                  strokeDasharray={`${Math.max(len - 2, 0)} ${circumference - len + 2}`}
                  strokeDashoffset={-circumference * currentOffset}
                  transform="rotate(-90 60 60)"
                />
              );
            })}
            <text x="60" y="58" textAnchor="middle" style={{ fontFamily: 'var(--ledger-font-mono, var(--font-financial))', fontSize: 14, fontWeight: 700, fill: 'var(--ledger-ink-1)' }}>
              {formatCompactCurrency(total)}
            </text>
            <text x="60" y="72" textAnchor="middle" style={{ fontFamily: 'var(--font-body)', fontSize: 9, fill: 'var(--ledger-ink-3)' }}>
              TOPLAM
            </text>
          </svg>

          <div className="flex-1">
            {donutLegend.map((category, index) => (
              <div key={category.categoryId} className="flex items-center gap-2 py-[5px]">
                <div className="h-2 w-2 rounded-[2px]" style={{ background: MUTED_PALETTE[index % MUTED_PALETTE.length] }} />
                <span className="flex-1 text-[12px] font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>{category.categoryName}</span>
                <span className="font-ledger-mono text-[11px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                  %{((category.totalAmount / Math.max(total, 1)) * 100).toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-2 rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>Hafta Ritmi</div>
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
        <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.4px]" style={{ color: 'var(--ledger-ink-3)' }}>Kim Harcadı</div>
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
