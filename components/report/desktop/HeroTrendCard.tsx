import React, { Profiler, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ComparisonConfig, ComparisonDataPoint } from '../../../types';
import { useReducedMotion } from '../../../hooks/useAccessibility';
import { LazyRender } from '../../ui';
import { LEDGER_SPRING } from './ledgerMotion';
import { logChartRender } from '../../../utils/chartPerformance';

export type LedgerKpiId = 'total' | 'budget' | 'avg' | 'forecast';

const METRIC_TITLES: Record<LedgerKpiId, string> = {
    total: 'Kümülatif Harcama',
    budget: 'Bütçe Kullanımı',
    avg: 'Günlük Ortalama',
    forecast: 'Projeksiyon',
};

interface HeroTrendCardProps {
    data: ComparisonDataPoint[];
    config?: ComparisonConfig;
    metric: LedgerKpiId;
    budgetTotal: number | null;
    totalDays: number;
    startDate: string;
    endDate: string;
    currencySymbol?: string;
    accent: string;
    dateOptions: ReadonlyArray<{ id: string; label: string }>;
    selectedDatePreset: string;
    onSelectDate: (id: string) => void;
}

const ACCENT = 'var(--theme-accent, #176B5B)';
const HATCH_ID = 'hero-hover-hatch';

const formatMoney = (value: number, symbol = '₺') =>
    `${symbol}${Math.round(value).toLocaleString('tr-TR')}`;

const formatValue = (metric: LedgerKpiId, value: number, symbol: string) =>
    metric === 'budget' ? `%${Math.round(value)}` : formatMoney(value, symbol);

// Recharts hands the custom cursor the hovered points and plot geometry; we
// render the reference design's diagonal-hatched day band instead of a line.
const HatchCursor: React.FC<any> = ({ points, height, bandWidth }) => {
    if (!points?.length) return null;
    const x = points[0].x - bandWidth / 2;
    return (
        <g>
            <rect x={x} y={10} width={bandWidth} height={height} fill={`url(#${HATCH_ID})`} opacity={0.6} />
            <rect x={x} y={10} width={bandWidth} height={height} fill="none" stroke={ACCENT} strokeOpacity={0.25} strokeWidth={1} />
        </g>
    );
};

const PillTooltip: React.FC<any> = ({ active, payload, label, metric, currencySymbol, previousLabel }) => {
    if (!active || !payload?.length) return null;
    const current = payload.find((p: any) => p.dataKey === 'current')?.value;
    const previous = payload.find((p: any) => p.dataKey === 'previous')?.value;
    if (current === undefined && previous === undefined) return null;
    return (
        <div
            style={{
                background: 'var(--ledger-surface, #fff)',
                color: 'var(--ledger-ink-1, #141414)',
                border: '1px solid var(--ledger-hairline)',
                borderRadius: 12,
                padding: '10px 12px',
                fontFamily: 'var(--font-body)',
                fontSize: 12,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 14px rgba(17,17,17,0.12)',
                minWidth: 168,
            }}
        >
            <div style={{ marginBottom: 7, color: 'var(--ledger-ink-3)', fontSize: 11, fontWeight: 700 }}>{label}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', columnGap: 14, rowGap: 6, alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--ledger-ink-2)' }}>
                    <span aria-hidden="true" style={{ height: 8, width: 8, borderRadius: 999, background: ACCENT }} />
                    Bu dönem
                </span>
                <strong style={{ fontFamily: 'var(--font-financial)', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
                    {typeof current === 'number' && Number.isFinite(current) ? formatValue(metric, current, currencySymbol) : 'Veri yok'}
                </strong>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--ledger-ink-2)' }}>
                    <span aria-hidden="true" style={{ height: 2, width: 10, borderTop: '2px dashed var(--ledger-ink-3)' }} />
                    {previousLabel}
                </span>
                <strong style={{ fontFamily: 'var(--font-financial)', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
                    {typeof previous === 'number' && Number.isFinite(previous) ? formatValue(metric, previous, currencySymbol) : 'Veri yok'}
                </strong>
            </div>
        </div>
    );
};

export const HeroTrendCard: React.FC<HeroTrendCardProps> = ({
    data, config, metric, budgetTotal, totalDays, startDate, endDate, currencySymbol = '₺', accent,
    dateOptions, selectedDatePreset, onSelectDate,
}) => {
    const prefersReducedMotion = useReducedMotion();
    const [hoverLabel, setHoverLabel] = useState<string | null>(null);
    const chartType = config?.type || 'daily';
    const previousLabel = config?.previousLabel || (chartType === 'daily' ? 'Geçen Ay' : 'Geçen Yıl');
    const now = new Date();
    const currentMonthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const currentMonthEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(currentMonthDays).padStart(2, '0')}`;

    // Trim future days like MonthComparisonChart, then project the selected
    // metric onto the same timeline so recharts tweens between metrics in place.
    const chartData = useMemo(() => {
        const today = now.getDate();
        const isCurrentMonth = chartType === 'daily'
            && startDate === currentMonthStart
            && endDate >= todayKey
            && endDate <= currentMonthEnd;
        const horizon = chartType === 'daily'
            ? (isCurrentMonth && metric === 'forecast' ? currentMonthDays : totalDays)
            : 12;
        return data.map((d, idx) => {
            const dayCount = chartType === 'daily' ? d.index : idx + 1;
            const rawCurrent = isCurrentMonth && d.index > today ? null : d.current;
            const project = (value: number | null): number | null => {
                if (value === null) return null;
                if (metric === 'avg') return value / Math.max(1, dayCount);
                if (metric === 'forecast') return (value / Math.max(1, dayCount)) * horizon;
                if (metric === 'budget') return budgetTotal ? (value / budgetTotal) * 100 : value;
                return value;
            };
            return { ...d, current: project(rawCurrent), previous: project(d.previous) as number };
        });
    }, [data, chartType, metric, budgetTotal, totalDays, currentMonthDays, now, startDate, endDate, currentMonthStart, currentMonthEnd, todayKey]);

    const { headerValue, deltaPct } = useMemo(() => {
        const lastCurrent = [...chartData].reverse().find(d => d.current !== null);
        const value = lastCurrent?.current ?? 0;
        const prev = lastCurrent?.previous ?? 0;
        return {
            headerValue: value,
            deltaPct: prev > 0 ? ((value - prev) / prev) * 100 : null,
        };
    }, [chartData]);

    // Spending up vs the previous period reads as bad → red; down → green.
    const deltaImproved = deltaPct !== null && deltaPct <= 0;

    return (
        <div
            style={{
                background: 'var(--ledger-surface)',
                border: '0.5px solid var(--ledger-hairline)',
                borderRadius: 12,
                boxShadow: '0 1px 2px rgba(17,17,17,0.04)',
                padding: '18px 20px 8px',
            }}
        >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <AnimatePresence mode="popLayout" initial={false}>
                        <motion.div
                            key={metric}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={LEDGER_SPRING}
                        >
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 700, color: 'var(--ledger-ink-3)', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                                {METRIC_TITLES[metric]}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
                                <span style={{ fontFamily: 'var(--font-financial)', fontVariantNumeric: 'tabular-nums', fontSize: 30, fontWeight: 500, color: 'var(--ledger-ink-1)', letterSpacing: -0.5, lineHeight: 1 }}>
                                    {formatValue(metric, headerValue, currencySymbol)}
                                </span>
                                {deltaPct !== null && (
                                    <span
                                        style={{
                                            display: 'inline-flex', alignItems: 'center', gap: 3,
                                            padding: '3px 8px', borderRadius: 999,
                                            background: `color-mix(in srgb, ${deltaImproved ? 'var(--ledger-pos)' : 'var(--ledger-neg)'} 13%, transparent)`,
                                            color: deltaImproved ? 'var(--ledger-pos)' : 'var(--ledger-neg)',
                                            fontFamily: 'var(--font-financial)', fontSize: 11, fontWeight: 700,
                                        }}
                                    >
                                        {deltaImproved ? '▼' : '▲'} {Math.abs(deltaPct).toFixed(1)}%
                                    </span>
                                )}
                                <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ledger-ink-3)' }}>
                                    {previousLabel.toLocaleLowerCase('tr-TR')} ile karşılaştırma
                                </span>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
                <div style={{ display: 'flex', background: 'var(--ledger-sunken)', borderRadius: 8, padding: 2, flexShrink: 0 }}>
                    {dateOptions.map(opt => {
                        const active = selectedDatePreset === opt.id;
                        return (
                            <button
                                key={opt.id}
                                onClick={() => onSelectDate(opt.id)}
                                style={{
                                    padding: '4px 10px', border: 'none', cursor: 'pointer', borderRadius: 6,
                                    background: active ? 'var(--ledger-surface)' : 'transparent',
                                    boxShadow: active ? '0 1px 3px rgba(17,17,17,0.10)' : 'none',
                                    fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: active ? 700 : 500,
                                    color: active ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)',
                                }}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div style={{ height: 240, marginTop: 10 }}>
                <LazyRender minHeight={240} fillParent>
                    <Profiler id="desktop-hero-trend" onRender={logChartRender}>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                            data={chartData}
                            margin={{ top: 10, right: 4, left: -14, bottom: 0 }}
                            onMouseMove={(state: any) => setHoverLabel(state?.activeLabel ?? null)}
                            onMouseLeave={() => setHoverLabel(null)}
                        >
                            <defs>
                                <pattern id={HATCH_ID} width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                                    <line x1="0" y1="0" x2="0" y2="6" stroke={ACCENT} strokeOpacity={0.3} strokeWidth={2} />
                                </pattern>
                                <linearGradient id="hero-fill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={accent} stopOpacity={0.16} />
                                    <stop offset="100%" stopColor={accent} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--ledger-hairline)" vertical={false} />
                            <XAxis
                                dataKey="label"
                                axisLine={false}
                                tickLine={false}
                                interval="preserveStartEnd"
                                tick={({ x, y, payload }: any) => (
                                    <text
                                        x={x} y={y + 12} textAnchor="middle"
                                        style={{
                                            fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: payload.value === hoverLabel ? 700 : 500,
                                            fill: payload.value === hoverLabel ? accent : 'var(--ledger-ink-3)',
                                        }}
                                    >
                                        {payload.value}
                                    </text>
                                )}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                width={58}
                                tick={{ fontFamily: 'var(--font-financial)', fontSize: 10, fill: 'var(--ledger-ink-3)' } as any}
                                tickFormatter={(v: number) => {
                                    if (metric === 'budget') return `%${Math.round(v)}`;
                                    if (v >= 10000) return `${currencySymbol}${Math.round(v / 1000)}k`;
                                    return `${currencySymbol}${(v / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}k`;
                                }}
                            />
                            <Tooltip
                                content={<PillTooltip metric={metric} currencySymbol={currencySymbol} previousLabel={previousLabel} />}
                                cursor={<HatchCursor bandWidth={Math.max(12, 560 / Math.max(1, chartData.length))} />}
                                isAnimationActive={false}
                            />
                            <Area
                                type="monotone" dataKey="previous" name={previousLabel}
                                stroke="var(--ledger-ink-3)" strokeWidth={1.5} strokeDasharray="4 4"
                                fill="none" activeDot={false}
                                isAnimationActive={!prefersReducedMotion} animationDuration={600} animationBegin={350}
                            />
                            <Area
                                type="monotone" dataKey="current" name="Bu dönem"
                                stroke={accent} strokeWidth={2.5}
                                fill="url(#hero-fill)" fillOpacity={1}
                                activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--ledger-surface)', fill: accent }}
                                connectNulls={false}
                                isAnimationActive={!prefersReducedMotion} animationDuration={600} animationBegin={350}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                    </Profiler>
                </LazyRender>
            </div>
        </div>
    );
};

export default HeroTrendCard;
