import React, { useMemo } from 'react';
import { AnimatedCounter } from '../../AnimatedCounter';
import { ReportData } from '../../../types';

const daysBetween = (start: string | Date, end: string | Date) =>
  Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 86400000);

interface MobileHeroCardProps {
  reportData: ReportData;
}

export const MobileHeroCard: React.FC<MobileHeroCardProps> = ({ reportData }) => {
  const { trendPct, dailyAverage, daysElapsed, daysInPeriod } = useMemo(() => {
    const prev = reportData.comparisonData?.[reportData.comparisonData.length - 1]?.previous ?? 0;
    const current = reportData.totalSpent;
    const pct = prev > 0 ? ((current - prev) / prev) * 100 : 0;
    const totalDays = Math.max(1, daysBetween(reportData.startDate, reportData.endDate) + 1);
    const elapsed = Math.max(1, Math.min(totalDays, daysBetween(reportData.startDate, new Date()) + 1));
    return {
      trendPct: pct,
      dailyAverage: current / elapsed,
      daysElapsed: elapsed,
      daysInPeriod: totalDays,
    };
  }, [reportData]);

  return (
    <div className="px-4 pt-2 pb-3">
      <div
        style={{
          borderRadius: 24,
          padding: 20,
          background: 'var(--ledger-surface)',
          boxShadow: '0 2px 14px rgba(0,0,0,0.04), 0 0 0 0.5px rgba(0,0,0,0.04)',
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <div
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--ledger-ink-3)',
            }}
          >
            Bu Ay Harcanan
          </div>
          {Number.isFinite(trendPct) && trendPct !== 0 ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                padding: '3px 8px',
                borderRadius: 999,
                background: trendPct > 0
                  ? 'color-mix(in srgb, var(--ledger-neg) 16%, transparent)'
                  : 'color-mix(in srgb, var(--ledger-pos) 16%, transparent)',
                color: trendPct > 0 ? 'var(--ledger-neg)' : 'var(--ledger-pos)',
                fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {trendPct > 0 ? '▲' : '▼'} {Math.abs(trendPct).toFixed(0)}%
            </span>
          ) : null}
        </div>

        <div
          style={{
            fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
            fontSize: 44,
            fontWeight: 700,
            color: 'var(--ledger-ink-1)',
            lineHeight: 1,
          }}
        >
          <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
        </div>

        <div className="mt-[14px] flex gap-[6px]">
          {Array.from({ length: daysInPeriod }).map((_, index) => {
            const active = index < daysElapsed;
            return (
              <div
                key={index}
                style={{
                  flex: 1,
                  height: 22,
                  borderRadius: 3,
                  background: active ? 'var(--theme-accent)' : 'var(--ledger-sunken)',
                  opacity: active ? 0.4 + (index / Math.max(daysElapsed, 1)) * 0.6 : 1,
                }}
              />
            );
          })}
        </div>

        <div
          className="mt-2.5 flex items-center justify-between"
          style={{
            fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
            fontSize: 11,
            color: 'var(--ledger-ink-3)',
          }}
        >
          <span>{daysElapsed} / {daysInPeriod} gün</span>
          <span>₺{Math.round(dailyAverage).toLocaleString('tr-TR')} /gün ort.</span>
        </div>
      </div>
    </div>
  );
};
