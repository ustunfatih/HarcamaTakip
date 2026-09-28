import React, { Profiler, useId, useMemo, useState } from 'react';
import { ReportData } from '../../../types';
import {
  CHART_H,
  CHART_PAD,
  CHART_W,
  CHART_X_LABEL_DAYS,
  getDayFromSvgX,
  xCoord,
  yCoord,
} from './kumulatifUtils';
import { logChartRender } from '../../../utils/chartPerformance';

const formatWholeCurrency = (value: number, symbol = '₺') =>
  `${symbol}${Math.round(value).toLocaleString('tr-TR', { maximumFractionDigits: 0 })}`;

interface MobileKumulatifCardProps {
  reportData: ReportData;
}

export const MobileKumulatifCard: React.FC<MobileKumulatifCardProps> = ({ reportData }) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const chartId = useId();

  const cumulativePoints = reportData.comparisonData ?? [];
  const currentPoints = cumulativePoints.filter((point) => point.current !== null);
  const previousPoints = cumulativePoints.filter((point) => point.previous !== null);
  const total = reportData.totalSpent;
  const lastCurrentPoint = currentPoints[currentPoints.length - 1];
  const matchingPreviousPoint = lastCurrentPoint
    ? (cumulativePoints.find((p) => p.index === lastCurrentPoint.index) ?? previousPoints[previousPoints.length - 1])
    : previousPoints[previousPoints.length - 1];

  const { currentPath, previousPath, areaPath, yFn } = useMemo(() => {
    const maxY = Math.max(
      ...previousPoints.map((p) => p.previous),
      ...currentPoints.map((p) => p.current ?? 0),
      total,
      1,
    );
    const yFn = (v: number) => yCoord(v, maxY);

    const currPath = currentPoints.length
      ? currentPoints
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xCoord(p.index)} ${yFn(p.current ?? 0)}`)
          .join(' ')
      : '';

    const prevPath = previousPoints.length
      ? previousPoints
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xCoord(p.index)} ${yFn(p.previous)}`)
          .join(' ')
      : '';

    const lastPt = currentPoints[currentPoints.length - 1];
    const firstPt = currentPoints[0];
    const area =
      currPath && lastPt && firstPt
        ? `${currPath} L ${xCoord(lastPt.index)} ${CHART_H - CHART_PAD.b} L ${xCoord(firstPt.index)} ${CHART_H - CHART_PAD.b} Z`
        : '';

    return { currentPath: currPath, previousPath: prevPath, areaPath: area, yFn };
  }, [currentPoints, previousPoints, total]);

  const diff = Math.abs((lastCurrentPoint?.current ?? 0) - (matchingPreviousPoint?.previous ?? 0));
  const isLower = (lastCurrentPoint?.current ?? 0) <= (matchingPreviousPoint?.previous ?? 0);

  const resolveDayFromPointer = (svgEl: SVGSVGElement, clientX: number): number => {
    const rect = svgEl.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / rect.width) * CHART_W;
    return getDayFromSvgX(svgX);
  };

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const day = resolveDayFromPointer(e.currentTarget, e.clientX);
    setSelectedDay((prev) => (prev === day ? null : day));
  };

  const handleTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    setSelectedDay(resolveDayFromPointer(e.currentTarget, touch.clientX));
  };

  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    setSelectedDay(resolveDayFromPointer(e.currentTarget, touch.clientX));
  };

  const availableDays = cumulativePoints
    .map((point) => point.index)
    .filter((day) => Number.isFinite(day))
    .sort((a, b) => a - b);

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (availableDays.length === 0) return;
    const currentDay = selectedDay ?? lastCurrentPoint?.index ?? availableDays[0];
    const currentIndex = Math.max(0, availableDays.indexOf(currentDay));
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight') nextIndex = Math.min(availableDays.length - 1, currentIndex + 1);
    if (e.key === 'ArrowLeft') nextIndex = Math.max(0, currentIndex - 1);
    if (e.key === 'Home') nextIndex = 0;
    if (e.key === 'End') nextIndex = availableDays.length - 1;
    if (e.key === 'Escape') {
      setSelectedDay(null);
      e.preventDefault();
      return;
    }
    if (nextIndex !== null) {
      setSelectedDay(availableDays[nextIndex]);
      e.preventDefault();
    }
  };

  const selectedPoint =
    selectedDay !== null ? (cumulativePoints.find((p) => p.index === selectedDay) ?? null) : null;
  const indicatorX = selectedDay !== null ? xCoord(selectedDay) : null;
  const currentDotY = selectedPoint?.current != null ? yFn(selectedPoint.current) : null;
  const previousDotY = selectedPoint != null ? yFn(selectedPoint.previous) : null;

  return (
    <div className="ledger-mobile-card p-[18px]" style={{ background: 'var(--ledger-surface)' }}>
      <div className="mb-1 flex items-start justify-between gap-3">
        <div>
          <div
            className="label-caps"
            style={{ color: 'var(--ledger-ink-3)' }}
          >
            Kümülatif
          </div>
          <div
            className="mt-1 text-[24px] font-bold font-ledger-mono"
            style={{ color: 'var(--ledger-ink-1)' }}
          >
            {formatWholeCurrency(total, currencySymbol)}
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
            {isLower ? '▼' : '▲'} {formatWholeCurrency(diff, currencySymbol)}
          </span>
          <div className="mt-1 text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
            vs geçen ay
          </div>
        </div>
      </div>

      <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-semibold" aria-label="Grafik açıklaması">
        <span className="inline-flex items-center gap-2" style={{ color: 'var(--ledger-ink-2)' }}>
          <span className="h-0.5 w-4 rounded" style={{ background: 'var(--chart-current, var(--theme-accent))' }} /> Bu ay
        </span>
        <span className="inline-flex items-center gap-2" style={{ color: 'var(--ledger-ink-2)' }}>
          <span className="w-4 border-t border-dashed" style={{ borderColor: 'var(--ledger-ink-3)' }} /> Geçen ay
        </span>
        <span className="ml-auto text-[12px] font-medium" style={{ color: 'var(--ledger-ink-3)' }}>Dokun veya ok tuşlarıyla gün seç</span>
      </div>
      <Profiler id="mobile-cumulative" onRender={logChartRender}>
      <svg
        id={`${chartId}-chart`}
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        className="mt-2 block w-full"
        style={{ touchAction: 'none', cursor: 'crosshair', borderRadius: 8, outlineOffset: 3 }}
        role="group"
        tabIndex={0}
        aria-label="Kümülatif harcama grafiği. Bu ay ve geçen ayın günlere göre toplam harcamasını karşılaştırır. Gün seçmek için dokunabilir veya sol ve sağ ok tuşlarını kullanabilirsin. Başlangıç için Home, son gün için End, seçimi temizlemek için Escape tuşuna bas."
        aria-describedby={`${chartId}-instructions`}
        aria-keyshortcuts="ArrowLeft ArrowRight Home End Escape"
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onKeyDown={handleKeyDown}
      >
        <title>Kümülatif harcama karşılaştırması</title>
        <desc id={`${chartId}-instructions`}>Grafiği odakla. Sol ve sağ oklar günler arasında ilerler; Home ilk güne, End son güne gider, Escape seçimi temizler.</desc>
        <defs>
          <linearGradient id={`${chartId}-area`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-current, var(--theme-accent))" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--chart-current, var(--theme-accent))" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Grid lines spanning the chart area */}
        {[0, 0.33, 0.66, 1].map((ratio) => {
          const yPos = CHART_PAD.t + ratio * (CHART_H - CHART_PAD.t - CHART_PAD.b);
          return (
            <line
              key={ratio}
              x1={CHART_PAD.l}
              x2={CHART_W - CHART_PAD.r}
              y1={yPos}
              y2={yPos}
              stroke="var(--ledger-hairline)"
            />
          );
        })}

        {/* Previous period line (dashed) */}
        {previousPath ? (
          <path
            d={previousPath}
            fill="none"
            stroke="var(--ledger-ink-3)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.5"
          />
        ) : null}

        {/* Current period area fill */}
        {areaPath ? <path d={areaPath} fill={`url(#${chartId}-area)`} /> : null}

        {/* Current period line */}
        {currentPath ? (
          <path
            d={currentPath}
            fill="none"
            stroke="var(--chart-current, var(--theme-accent))"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
        ) : null}

        {/* X-axis day labels */}
        {CHART_X_LABEL_DAYS.map((day) => (
          <text
            key={day}
            x={xCoord(day)}
            y={CHART_H - 8}
            textAnchor="middle"
            fontSize="11"
            fill="var(--ledger-ink-3)"
            fontFamily="var(--ledger-font-mono, monospace)"
          >
            {day}
          </text>
        ))}

        {/* Vertical day indicator */}
        {indicatorX !== null && (
          <>
            <line
              x1={indicatorX}
              x2={indicatorX}
              y1={CHART_PAD.t}
              y2={CHART_H - CHART_PAD.b}
              stroke="var(--ledger-ink-2)"
              strokeWidth="1"
              opacity="0.5"
            />
            {previousDotY !== null && (
              <circle
                cx={indicatorX}
                cy={previousDotY}
                r="3"
                fill="var(--ledger-surface)"
                stroke="var(--ledger-ink-3)"
                strokeWidth="1.5"
              />
            )}
            {currentDotY !== null && (
              <>
                <circle cx={indicatorX} cy={currentDotY} r="5.5" fill="var(--chart-current, var(--theme-accent))" opacity="0.2" />
                <circle cx={indicatorX} cy={currentDotY} r="3" fill="var(--chart-current, var(--theme-accent))" />
              </>
            )}
          </>
        )}
      </svg>
      </Profiler>

      {/* Day detail card — appears when a day is selected */}
      {selectedDay !== null && selectedPoint !== null && (
        <div
          className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3"
          style={{ background: 'var(--ledger-sunken)' }}
        >
          <div
            className="shrink-0 text-[13px] font-bold"
            style={{ color: 'var(--ledger-ink-3)', fontFamily: 'var(--ledger-font-mono, monospace)' }}
          >
            {selectedDay}. Gün
          </div>
          <div className="ml-auto flex items-center gap-4">
            {selectedPoint.current !== null && (
              <div className="text-right">
                <div
                  className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--theme-accent)' }}
                >
                  Bu Ay
                </div>
                <div
                  className="text-[15px] font-bold"
                  style={{ color: 'var(--ledger-ink-1)', fontFamily: 'var(--ledger-font-mono, monospace)' }}
                >
                  {formatWholeCurrency(selectedPoint.current, currencySymbol)}
                </div>
              </div>
            )}
            <div className="text-right">
              <div
                className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--ledger-ink-3)' }}
              >
                Geçen Ay
              </div>
              <div
                className="text-[15px] font-bold"
                style={{ color: 'var(--ledger-ink-2)', fontFamily: 'var(--ledger-font-mono, monospace)' }}
              >
                {formatWholeCurrency(selectedPoint.previous, currencySymbol)}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {selectedDay !== null && selectedPoint !== null
          ? `${selectedDay}. gün: bu ay ${selectedPoint.current === null ? 'henüz veri yok' : formatWholeCurrency(selectedPoint.current, currencySymbol)}, geçen ay ${formatWholeCurrency(selectedPoint.previous, currencySymbol)}.`
          : ''}
      </div>
      <details className="mt-2">
        <summary
          className="flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-[12px] font-bold"
          style={{ background: 'var(--ledger-sunken)', color: 'var(--ledger-ink-2)' }}
        >
          Grafik veri tablosunu göster
        </summary>
        <div className="mt-2 overflow-x-auto rounded-xl" style={{ background: 'var(--ledger-sunken)' }}>
          <table className="w-full border-collapse text-left text-[12px]">
            <caption className="px-3 py-2 text-left font-semibold" style={{ color: 'var(--ledger-ink-2)' }}>Kümülatif harcama: gün bazında değerler</caption>
            <thead>
              <tr style={{ color: 'var(--ledger-ink-3)' }}>
                <th scope="col" className="px-3 py-2">Gün</th>
                <th scope="col" className="px-3 py-2">Bu ay</th>
                <th scope="col" className="px-3 py-2">Geçen ay</th>
              </tr>
            </thead>
            <tbody>
              {cumulativePoints.map((point) => (
                <tr key={point.index} style={{ borderTop: '1px solid var(--ledger-hairline)', color: 'var(--ledger-ink-1)' }}>
                  <th scope="row" className="px-3 py-2 font-semibold">{point.index}. gün</th>
                  <td className="px-3 py-2 font-ledger-mono">{point.current === null ? 'Henüz veri yok' : formatWholeCurrency(point.current, currencySymbol)}</td>
                  <td className="px-3 py-2 font-ledger-mono">{formatWholeCurrency(point.previous, currencySymbol)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
