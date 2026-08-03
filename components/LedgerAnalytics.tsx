import React, { useMemo } from 'react';
import { ReportData, ComparisonDataPoint } from '../types';
import { formatCurrency } from '../utils';

const MUTED_PALETTE = ['#7C8C74','#B07A6B','#8C7A9A','#C8A36F','#6B8C94','#9A8476'];
const DOW_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

interface LedgerAnalyticsProps {
    reportData: ReportData;
}

const Card: React.FC<{
    title: string;
    right?: React.ReactNode;
    children: React.ReactNode;
    pad?: number;
}> = ({ title, right, children, pad = 18 }) => (
    <div style={{ background: 'var(--ledger-surface)', border: '0.5px solid var(--ledger-hairline)' }}>
        <div style={{
            padding: '12px 18px', borderBottom: '0.5px solid var(--ledger-hairline)',
            display: 'flex', alignItems: 'center',
        }}>
            <div style={{
                fontFamily: '"Instrument Serif", serif', fontSize: 18,
                color: 'var(--ledger-ink)', letterSpacing: -0.2, flex: 1,
            }}>{title}</div>
            {right}
        </div>
        <div style={{ padding: pad }}>{children}</div>
    </div>
);

export const LedgerAnalytics: React.FC<LedgerAnalyticsProps> = ({ reportData }) => {
    const { comparisonData, comparisonConfig, categories, dayOfWeekStats, dayOfWeekCounts } = reportData;

    // Cumulative chart
    const CW = 620, CH = 220, PAD = { l: 52, r: 20, t: 20, b: 30 };

    const chartData = useMemo(() => {
        if (!comparisonData || comparisonData.length === 0) return { curr: [], prev: [], maxY: 1 };
        const curr = comparisonData.filter(d => d.current !== null);
        const maxVal = Math.max(
            ...comparisonData.map(d => Math.max(d.current ?? 0, d.previous)),
            1
        );
        const roundedMax = Math.ceil(maxVal / 10000) * 10000;
        return { curr, prev: comparisonData, maxY: roundedMax };
    }, [comparisonData]);

    const xS = (idx: number) => {
        if (!comparisonData || comparisonData.length === 0) return PAD.l;
        const first = comparisonData[0].index;
        const last = comparisonData[comparisonData.length - 1].index;
        const range = Math.max(last - first, 1);
        return PAD.l + ((idx - first) / range) * (CW - PAD.l - PAD.r);
    };
    const yS = (v: number) => CH - PAD.b - (v / chartData.maxY) * (CH - PAD.t - PAD.b);

    const currPath = chartData.curr
        .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xS(d.index)} ${yS(d.current ?? 0)}`)
        .join(' ');
    const prevPath = chartData.prev
        .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xS(d.index)} ${yS(d.previous)}`)
        .join(' ');
    const areaClose = chartData.curr.length > 0
        ? ` L ${xS(chartData.curr[chartData.curr.length - 1].index)} ${yS(0)} L ${xS(chartData.curr[0].index)} ${yS(0)} Z`
        : '';
    const areaPath = currPath + areaClose;

    // Diff vs prev
    const lastCurr = chartData.curr[chartData.curr.length - 1];
    const lastPrev = chartData.prev.find(d => d.index === lastCurr?.index);
    const diff = lastCurr && lastPrev ? (lastCurr.current ?? 0) - lastPrev.previous : 0;

    // Y-axis ticks
    const yTicks = [0, 0.25, 0.5, 0.75, 1.0].map(f => Math.round(chartData.maxY * f / 1000) * 1000);

    // X-axis ticks
    const xTicks = useMemo(() => {
        if (!comparisonData || comparisonData.length === 0) return [];
        const step = comparisonData.length <= 12 ? 1 : Math.ceil(comparisonData.length / 7);
        return comparisonData.filter((_, i) => i % step === 0);
    }, [comparisonData]);

    // Donut
    const top6 = useMemo(() => categories.slice(0, 6), [categories]);
    const total = useMemo(() => categories.reduce((s, c) => s + c.totalAmount, 0), [categories]);

    const donutArcs = useMemo(() => {
        const R = 48, C = 2 * Math.PI * R;
        let acc = 0;
        return top6.map((cat, i) => {
            const pct = cat.totalAmount / total;
            const len = C * pct;
            const off = C * acc;
            acc += pct;
            return { cat, color: MUTED_PALETTE[i], len, off, R, C };
        });
    }, [top6, total]);

    // DOW bars
    const dowData = useMemo(() => {
        // dayOfWeekStats is indexed 0=Sun...6=Sat in YNAB. Reorder to Mon-Sun.
        const raw = dayOfWeekStats?.length === 7 ? dayOfWeekStats : Array(7).fill(0);
        // Rearrange: [1,2,3,4,5,6,0] → Mon=1, Tue=2, ..., Sun=0
        const reordered = [1, 2, 3, 4, 5, 6, 0].map(i => raw[i]);
        return reordered;
    }, [dayOfWeekStats]);
    const maxDow = Math.max(...dowData, 1);

    // Top merchants (net: expenses positive, refunds negative)
    const topMerchants = useMemo(() => {
        const map = new Map<string, { amount: number; count: number; cat: string }>();
        categories.forEach(cat => {
            cat.transactions.forEach(tx => {
                const name = tx.payee_name || 'Bilinmeyen';
                const amt = -(tx.amount / 1000); // expense=positive, refund=negative
                const prev = map.get(name) || { amount: 0, count: 0, cat: cat.categoryName };
                map.set(name, { amount: prev.amount + amt, count: prev.count + 1, cat: cat.categoryName });
            });
        });
        return Array.from(map.entries())
            .map(([name, data]) => ({ name, ...data }))
            .filter(m => m.amount > 0)
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 6);
    }, [categories]);

    const currentLabel = comparisonConfig?.currentLabel ?? 'Bu Ay';
    const previousLabel = comparisonConfig?.previousLabel ?? 'Geçen Ay';

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, padding: 16 }}>
            {/* Cumulative chart */}
            <Card
                title={`Kümülatif — ${currentLabel} vs ${previousLabel}`}
                right={diff !== 0 ? (
                    <span style={{
                        padding: '3px 8px',
                        background: diff < 0 ? 'rgba(27,94,74,0.12)' : 'rgba(178,58,44,0.12)',
                        color: diff < 0 ? 'var(--ledger-pos)' : 'var(--ledger-neg)',
                        fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600, borderRadius: 2,
                    }}>
                        {diff < 0 ? '▼' : '▲'} {formatCurrency(Math.abs(diff))} {diff < 0 ? 'daha az' : 'daha fazla'}
                    </span>
                ) : undefined}
            >
                {comparisonData && comparisonData.length > 0 ? (
                    <>
                        <svg width="100%" viewBox={`0 0 ${CW} ${CH}`} style={{ display: 'block' }}>
                            <defs>
                                <linearGradient id="ldAreaGrad" x1="0" x2="0" y1="0" y2="1">
                                    <stop offset="0%" stopColor="var(--chart-current, var(--theme-accent))" stopOpacity="0.14" />
                                    <stop offset="100%" stopColor="var(--chart-current, var(--theme-accent))" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            {yTicks.map(y => (
                                <g key={y}>
                                    <line x1={PAD.l} x2={CW - PAD.r} y1={yS(y)} y2={yS(y)}
                                        stroke="var(--ledger-hairline)" strokeWidth="1" />
                                    <text x={PAD.l - 8} y={yS(y) + 3} textAnchor="end"
                                        style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fill: 'var(--ledger-ink4)' }}>
                                        ₺{(y / 1000).toFixed(0)}k
                                    </text>
                                </g>
                            ))}
                            {xTicks.map(d => (
                                <text key={d.index} x={xS(d.index)} y={CH - 8} textAnchor="middle"
                                    style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fill: 'var(--ledger-ink4)' }}>
                                    {d.label}
                                </text>
                            ))}
                            <path d={prevPath} stroke="var(--ledger-ink4)" strokeWidth="1.25" fill="none" strokeDasharray="4 4" opacity="0.8" />
                            {currPath && <path d={areaPath} fill="url(#ldAreaGrad)" />}
                            {currPath && <path d={currPath} stroke="var(--chart-current, var(--theme-accent))" strokeWidth="2" fill="none" />}
                            {lastCurr && (
                                <>
                                    <circle cx={xS(lastCurr.index)} cy={yS(lastCurr.current ?? 0)} r="4"
                                        fill="var(--ledger-surface)" stroke="var(--chart-current, var(--theme-accent))" strokeWidth="2" />
                                    <text x={xS(lastCurr.index)} y={yS(lastCurr.current ?? 0) - 10} textAnchor="middle"
                                        style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600, fill: 'var(--ledger-ink)' }}>
                                        {formatCurrency(Math.round(lastCurr.current ?? 0))}
                                    </text>
                                </>
                            )}
                        </svg>
                        <div style={{
                            display: 'flex', gap: 18, marginTop: 4, paddingTop: 12,
                            borderTop: '0.5px solid var(--ledger-hairline)',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{ width: 14, height: 2, background: 'var(--chart-current, var(--theme-accent))' }} />
                                <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink2)' }}>{currentLabel}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{ width: 14, borderTop: '1.5px dashed var(--ledger-ink4)' }} />
                                <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink3)' }}>{previousLabel}</span>
                            </div>
                        </div>
                    </>
                ) : (
                    <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ledger-ink3)', fontFamily: 'Plus Jakarta Sans', fontSize: 13 }}>
                        Karşılaştırma verisi yok
                    </div>
                )}
            </Card>

            {/* Donut distribution */}
            <Card title="Dağılım">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <svg width="120" height="120" viewBox="0 0 120 120" style={{ flexShrink: 0 }}>
                        {donutArcs.map(({ color, len, off, R, C }, i) => (
                            <circle key={i} cx="60" cy="60" r={R} fill="none" stroke={color} strokeWidth="14"
                                strokeDasharray={`${len - 2} ${C - len + 2}`} strokeDashoffset={-off}
                                transform="rotate(-90 60 60)" />
                        ))}
                        <text x="60" y="58" textAnchor="middle"
                            style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 600, fill: 'var(--ledger-ink)' }}>
                            {formatCurrency(Math.round(total))}
                        </text>
                        <text x="60" y="71" textAnchor="middle"
                            style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 9, fill: 'var(--ledger-ink3)', letterSpacing: 0.5 }}>
                            TOPLAM
                        </text>
                    </svg>
                    <div style={{ flex: 1 }}>
                        {top6.map((cat, i) => (
                            <div key={i} style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '4px 0', borderBottom: i < 5 ? '0.5px solid var(--ledger-hairline)' : 'none',
                            }}>
                                <div style={{ width: 3, height: 12, background: MUTED_PALETTE[i], flexShrink: 0 }} />
                                <span style={{ flex: 1, fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {cat.categoryName}
                                </span>
                                <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink)', fontWeight: 600, flexShrink: 0 }}>
                                    %{total > 0 ? ((cat.totalAmount / total) * 100).toFixed(1) : '0.0'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </Card>

            {/* DOW bars */}
            <Card
                title="Hafta Ritmi"
                right={<span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink4)' }}>
                    ort. {formatCurrency(Math.round(dowData.reduce((s, v) => s + v, 0) / 7))}/gün
                </span>}
            >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 100 }}>
                    {dowData.map((val, i) => {
                        const h = (val / maxDow) * 88;
                        const isWeekend = i >= 5;
                        return (
                            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                                <span style={{
                                    fontFamily: '"JetBrains Mono", monospace', fontSize: 9,
                                    color: 'var(--ledger-ink3)', fontVariantNumeric: 'tabular-nums',
                                }}>
                                    {(val / 1000).toFixed(1)}k
                                </span>
                                <div style={{
                                    width: '100%', height: h,
                                    background: isWeekend ? 'var(--chart-current, var(--theme-accent))' : 'var(--ledger-bar)',
                                    borderRadius: 1,
                                }} />
                                <span style={{
                                    fontFamily: 'Plus Jakarta Sans', fontSize: 10,
                                    color: isWeekend ? 'var(--ledger-ink2)' : 'var(--ledger-ink4)',
                                    fontWeight: isWeekend ? 600 : 500,
                                }}>
                                    {DOW_LABELS[i]}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </Card>

            {/* Top merchants */}
            <Card title="Top Satıcılar">
                <div>
                    {topMerchants.map((m, i) => (
                        <div key={i} style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '6px 0', borderTop: i > 0 ? '0.5px solid var(--ledger-hairline)' : 'none',
                        }}>
                            <span style={{
                                fontFamily: '"JetBrains Mono", monospace', fontSize: 10,
                                color: 'var(--ledger-ink4)', width: 14, flexShrink: 0,
                            }}>{i + 1}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 12, color: 'var(--ledger-ink)', fontWeight: 600 }}>
                                    {m.name}
                                </div>
                                <div style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 10, color: 'var(--ledger-ink4)', marginTop: 1 }}>
                                    {m.cat} · {m.count} işlem
                                </div>
                            </div>
                            <span style={{
                                fontFamily: '"JetBrains Mono", monospace', fontSize: 12,
                                color: 'var(--ledger-ink)', fontVariantNumeric: 'tabular-nums', flexShrink: 0,
                            }}>
                                {formatCurrency(Math.round(m.amount))}
                            </span>
                        </div>
                    ))}
                    {topMerchants.length === 0 && (
                        <div style={{ textAlign: 'center', color: 'var(--ledger-ink3)', fontFamily: 'Plus Jakarta Sans', fontSize: 13, padding: '20px 0' }}>
                            Satıcı verisi yok
                        </div>
                    )}
                </div>
            </Card>
        </div>
    );
};
