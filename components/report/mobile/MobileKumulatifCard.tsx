import React, { useMemo } from 'react';
import { ReportData } from '../../../types';

const formatWholeCurrency = (value: number) =>
  `₺${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

interface MobileKumulatifCardProps {
  reportData: ReportData;
}

export const MobileKumulatifCard: React.FC<MobileKumulatifCardProps> = ({ reportData }) => {
  const cumulativePoints = reportData.comparisonData ?? [];
  const currentPoints = cumulativePoints.filter((point) => point.current !== null);
  const previousPoints = cumulativePoints.filter((point) => point.previous !== null);
  const total = reportData.totalSpent;
  const lastCurrentPoint = currentPoints[currentPoints.length - 1];
  // Compare against the same day index in the previous period, not the end of the previous period
  const matchingPreviousPoint = lastCurrentPoint
    ? (cumulativePoints.find((p) => p.index === lastCurrentPoint.index) ?? previousPoints[previousPoints.length - 1])
    : previousPoints[previousPoints.length - 1];

  const currentPath = useMemo(() => {
    if (!currentPoints.length) return '';
    const maxY = Math.max(...previousPoints.map((p) => p.previous), ...currentPoints.map((p) => p.current ?? 0), total, 1);
    const W = 320;
    const H = 170;
    const PAD = { l: 30, r: 12, t: 10, b: 20 };
    const x = (index: number) => PAD.l + ((index - 1) / Math.max(currentPoints.length - 1, 1)) * (W - PAD.l - PAD.r);
    const y = (value: number) => H - PAD.b - (value / maxY) * (H - PAD.t - PAD.b);
    return currentPoints.map((point, i) => `${i === 0 ? 'M' : 'L'} ${x(point.index || i + 1)} ${y(point.current ?? 0)}`).join(' ');
  }, [currentPoints, previousPoints, total]);

  const previousPath = useMemo(() => {
    if (!previousPoints.length) return '';
    const maxY = Math.max(...previousPoints.map((p) => p.previous), ...currentPoints.map((p) => p.current ?? 0), total, 1);
    const W = 320;
    const H = 170;
    const PAD = { l: 30, r: 12, t: 10, b: 20 };
    const x = (index: number) => PAD.l + ((index - 1) / Math.max(previousPoints.length - 1, 1)) * (W - PAD.l - PAD.r);
    const y = (value: number) => H - PAD.b - (value / maxY) * (H - PAD.t - PAD.b);
    return previousPoints.map((point, i) => `${i === 0 ? 'M' : 'L'} ${x(point.index || i + 1)} ${y(point.previous)}`).join(' ');
  }, [currentPoints, previousPoints, total]);

  const diff = Math.abs((lastCurrentPoint?.current ?? 0) - (matchingPreviousPoint?.previous ?? 0));
  const isLower = (lastCurrentPoint?.current ?? 0) <= (matchingPreviousPoint?.previous ?? 0);

  return (
    <div className="rounded-[20px] p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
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
              background: `color-mix(in srgb, ${isLower ? 'var(--ledger-pos)' : 'var(--ledger-neg)'} 16%, transparent)`,
              color: isLower ? 'var(--ledger-pos)' : 'var(--ledger-neg)',
              fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {isLower ? '▼' : '▲'} {formatWholeCurrency(diff)}
          </span>
          <div className="mt-1 text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>vs geçen ay</div>
        </div>
      </div>

      <svg viewBox="0 0 320 170" className="mt-2 block w-full">
        <defs>
          <linearGradient id="ledgerAreaOzet" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.33, 0.66, 1].map((ratio) => {
          const yPos = 10 + ratio * 120;
          return <line key={ratio} x1="30" x2="308" y1={yPos} y2={yPos} stroke="var(--ledger-hairline)" />;
        })}
        {previousPath ? <path d={previousPath} fill="none" stroke="var(--ledger-ink-3)" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.5" /> : null}
        {currentPath ? <path d={`${currentPath} L 308 150 L 30 150 Z`} fill="url(#ledgerAreaOzet)" /> : null}
        {currentPath ? <path d={currentPath} fill="none" stroke="var(--theme-accent)" strokeWidth="2.25" strokeLinecap="round" /> : null}
      </svg>
    </div>
  );
};
