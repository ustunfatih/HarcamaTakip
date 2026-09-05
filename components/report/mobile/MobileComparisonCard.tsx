import React, { useId, useMemo } from 'react';
import { ReportData, YtdMonthlySeries } from '../../../types';
import { OzetYtd } from '../../../utils/summaryInsights';
import { formatWholeCurrency } from './ledgerFormat';
import { useCountUp } from './useCountUp';

const W = 320;
const H = 120;
const PAD_X = 8;
const PAD_Y = 12;

const badgeStyle = (isLower: boolean): React.CSSProperties => ({
  padding: '4px 10px',
  borderRadius: 999,
  fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
  fontSize: 11,
  fontWeight: 700,
  whiteSpace: 'nowrap',
  background: `color-mix(in srgb, ${isLower ? 'var(--ledger-pos)' : 'var(--ledger-warn)'} 15%, transparent)`,
  color: isLower ? 'var(--ledger-pos)' : 'var(--ledger-warn)',
});

interface MobileComparisonCardProps {
  reportData: ReportData;
  ytd: OzetYtd;
}

/**
 * "Karşılaştırma" — the running period against the previous one as an area
 * chart, with the year-to-date comparison stacked underneath.
 */
export const MobileComparisonCard: React.FC<MobileComparisonCardProps> = ({ reportData, ytd }) => {
  const gradientId = useId();
  const points = reportData.comparisonData ?? [];
  const animatedTotal = useCountUp(reportData.totalSpent);

  const chart = useMemo(() => {
    const current = points.filter((point) => point.current !== null);
    const previous = points.filter((point) => Number.isFinite(point.previous));
    if (current.length === 0 && previous.length === 0) return null;

    const maxIndex = Math.max(
      ...points.map((point) => point.index),
      1
    );
    const maxY = Math.max(
      ...previous.map((point) => point.previous),
      ...current.map((point) => point.current ?? 0),
      1
    );
    const x = (index: number) => PAD_X + ((index - 1) / Math.max(1, maxIndex - 1)) * (W - PAD_X * 2);
    const y = (value: number) => H - PAD_Y - (value / maxY) * (H - PAD_Y * 2);
    const toPath = (list: { index: number; value: number }[]) =>
      list.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.index).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');

    const currentPath = toPath(current.map((p) => ({ index: p.index, value: p.current ?? 0 })));
    const previousPath = toPath(previous.map((p) => ({ index: p.index, value: p.previous })));
    const lastCurrent = current[current.length - 1];
    const firstCurrent = current[0];
    const areaPath = currentPath && lastCurrent && firstCurrent
      ? `${currentPath} L ${x(lastCurrent.index).toFixed(1)} ${H - PAD_Y} L ${x(firstCurrent.index).toFixed(1)} ${H - PAD_Y} Z`
      : '';

    return {
      currentPath,
      previousPath,
      areaPath,
      endDot: lastCurrent
        ? { cx: x(lastCurrent.index).toFixed(1), cy: y(lastCurrent.current ?? 0).toFixed(1) }
        : null,
      lastCurrentValue: lastCurrent?.current ?? 0,
      matchingPreviousValue:
        (lastCurrent ? points.find((p) => p.index === lastCurrent.index)?.previous : undefined)
        ?? previous[previous.length - 1]?.previous
        ?? 0,
    };
  }, [points]);

  const delta = chart ? chart.lastCurrentValue - chart.matchingPreviousValue : 0;
  const isLower = delta <= 0;

  return (
    <section
      className="ledger-mobile-card ledger-rise px-[18px] py-4"
      style={{ background: 'var(--ledger-surface)' }}
      aria-label="Karşılaştırma"
    >
      <div className="mb-1.5 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
        Karşılaştırma
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div
            className="text-[10px] font-bold uppercase"
            style={{ letterSpacing: '0.06em', color: 'var(--ledger-ink-3)' }}
          >
            Bu dönem vs önceki dönem
          </div>
          <div className="mt-0.5 font-ledger-mono text-[22px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
            {formatWholeCurrency(animatedTotal)}
          </div>
        </div>
        {chart ? (
          <span style={badgeStyle(isLower)}>
            {isLower ? '▼ ' : '▲ '}
            {formatWholeCurrency(Math.abs(delta))}
          </span>
        ) : null}
      </div>

      {chart ? (
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-1.5 block w-full" role="img" aria-label="Dönem karşılaştırma grafiği">
          {[12, 45, 78, 108].map((line) => (
            <line key={line} x1={PAD_X} x2={W - PAD_X} y1={line} y2={line} stroke="var(--ledger-hairline)" />
          ))}
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-current, var(--theme-accent))" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--chart-current, var(--theme-accent))" stopOpacity="0" />
            </linearGradient>
          </defs>
          {chart.areaPath ? <path d={chart.areaPath} fill={`url(#${gradientId})`} /> : null}
          {chart.previousPath ? (
            <path
              d={chart.previousPath}
              fill="none"
              stroke="var(--ledger-ink-3)"
              strokeWidth="1.3"
              strokeDasharray="3 3"
              opacity="0.8"
            />
          ) : null}
          {chart.currentPath ? (
            <path
              className="ledger-draw-line"
              d={chart.currentPath}
              fill="none"
              stroke="var(--chart-current, var(--theme-accent))"
              strokeWidth="2.25"
              strokeLinecap="round"
              pathLength={1}
            />
          ) : null}
          {chart.endDot ? (
            <circle cx={chart.endDot.cx} cy={chart.endDot.cy} r="3.5" fill="var(--chart-current, var(--theme-accent))" fillOpacity="0.7" />
          ) : null}
        </svg>
      ) : (
        <div className="mt-2 text-[13px] leading-6" style={{ color: 'var(--ledger-ink-3)' }}>
          Karşılaştırma için önceki döneme ait yeterli veri bulunmuyor.
        </div>
      )}

      <div
        className="mt-4 flex items-baseline justify-between gap-3 pt-3.5"
        style={{ borderTop: '1px solid var(--ledger-hairline)' }}
      >
        <div className="min-w-0">
          <div
            className="text-[10px] font-bold uppercase"
            style={{ letterSpacing: '0.06em', color: 'var(--ledger-ink-3)' }}
          >
            Yılbaşından bu yana
          </div>
          {ytd.status === 'loading' ? (
            <span
              className="mt-1 inline-block h-5 w-28 animate-pulse rounded"
              style={{ background: 'var(--ledger-hairline)' }}
              aria-label="Yıllık karşılaştırma hesaplanıyor"
            />
          ) : ytd.status === 'error' ? (
            <div className="mt-0.5 text-[13px] font-semibold" style={{ color: 'var(--ledger-ink-3)' }}>
              {ytd.errorText}
            </div>
          ) : (
            <div className="mt-0.5 font-ledger-mono text-[22px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {ytd.totalText}
            </div>
          )}
        </div>
        {ytd.status === 'ready' && ytd.deltaText ? (
          <span style={badgeStyle(ytd.direction !== 'up')}>{ytd.deltaText}</span>
        ) : null}
      </div>

      {ytd.status === 'ready' && ytd.monthly ? <YearOverYearBars monthly={ytd.monthly} /> : null}
    </section>
  );
};

const MONTH_LABELS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const BAR_TRACK_HEIGHT = 62;

/**
 * Twelve month-pairs: this year's bar in the accent next to last year's in the
 * sunken tone. The current year stops at the elapsed month rather than drawing
 * zero-height bars for months that have not happened.
 */
const YearOverYearBars: React.FC<{ monthly: YtdMonthlySeries }> = ({ monthly }) => {
  const max = Math.max(...monthly.current, ...monthly.previous, 1);

  return (
    <div className="mt-2.5">
      <div className="flex h-[80px] items-end gap-[5px]">
        {MONTH_LABELS.map((label, index) => {
          const currentValue = index < monthly.elapsedMonths ? monthly.current[index] ?? 0 : null;
          const previousValue = monthly.previous[index] ?? 0;
          const barBase: React.CSSProperties = {
            width: '46%',
            maxWidth: 9,
            borderRadius: '3px 3px 0 0',
            animationDelay: `${index * 35}ms`,
            transition: 'height 450ms ease',
          };
          return (
            <div key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div className="flex h-[62px] w-full items-end justify-center gap-[2px]">
                <div
                  className="ledger-bar-in"
                  style={{
                    ...barBase,
                    background: 'var(--ledger-sunken)',
                    border: '1px solid var(--ledger-hairline)',
                    boxSizing: 'border-box',
                    height: Math.max(4, (previousValue / max) * BAR_TRACK_HEIGHT),
                  }}
                />
                <div
                  className="ledger-bar-in"
                  style={{
                    ...barBase,
                    background: currentValue === null ? 'transparent' : 'var(--chart-current, var(--theme-accent))',
                    height: currentValue === null ? 0 : Math.max(4, (currentValue / max) * BAR_TRACK_HEIGHT),
                  }}
                />
              </div>
              <span className="text-[8px] font-bold uppercase" style={{ color: 'var(--ledger-ink-3)' }}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3.5">
        <span
          className="inline-flex items-center gap-1.5 text-[10px] font-semibold"
          style={{ color: 'var(--ledger-ink-3)' }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--chart-current, var(--theme-accent))' }} />
          {monthly.currentYear}
        </span>
        <span
          className="inline-flex items-center gap-1.5 text-[10px] font-semibold"
          style={{ color: 'var(--ledger-ink-3)' }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: 'var(--ledger-sunken)',
              border: '1px solid var(--ledger-hairline)',
            }}
          />
          {monthly.previousYear}
        </span>
      </div>
    </div>
  );
};
