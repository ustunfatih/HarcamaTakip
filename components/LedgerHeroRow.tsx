import React from 'react';
import { Settings } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { useEffectiveBudget } from '../hooks/useEffectiveBudget';
import { prorateMonthlyTarget } from '../utils/budgets/prorateBudget';

interface LedgerHeroRowProps {
    reportData: ReportData;
    startDate: string;
    endDate: string;
    selectedDatePreset: string;
    selectedFlag?: string;
    onOpenBudgetSettings?: () => void;
}

const Num: React.FC<{ value: number; size: number; dec?: boolean }> = ({ value, size, dec = false }) => (
    <span style={{
        fontFamily: '"JetBrains Mono", monospace', fontSize: size, fontWeight: 500,
        fontVariantNumeric: 'tabular-nums', letterSpacing: -0.5,
        color: 'var(--ledger-ink)',
    }}>
        {dec ? formatCurrency(value) : formatCurrency(Math.round(value))}
    </span>
);

const TrendPill: React.FC<{ pct: number }> = ({ pct }) => {
    const isUp = pct > 0;
    return (
        <span style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600,
            color: isUp ? 'var(--ledger-neg)' : 'var(--ledger-pos)',
            display: 'inline-flex', alignItems: 'center', gap: 2,
        }}>
            <span style={{ fontSize: 9 }}>{isUp ? '▲' : '▼'}</span>
            %{Math.abs(pct)}
        </span>
    );
};

export const LedgerHeroRow: React.FC<LedgerHeroRowProps> = ({
    reportData, startDate, endDate, selectedDatePreset, selectedFlag = '', onOpenBudgetSettings,
}) => {
    const { totalSpent, budgetOverview, comparisonData, startDate: rStart, endDate: rEnd } = reportData;
    const effectiveBudget = useEffectiveBudget(selectedFlag);

    // User-level budget takes precedence over YNAB budget
    const useStart = selectedDatePreset === 'custom' ? startDate : rStart;
    const useEnd = selectedDatePreset === 'custom' ? endDate : rEnd;
    const userProratedTarget = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0
        ? prorateMonthlyTarget(effectiveBudget.monthlyTotal, useStart, useEnd)
        : 0;

    const totalBudgeted = userProratedTarget > 0 ? userProratedTarget : (budgetOverview?.totalBudgeted ?? 0);
    const budgetPct = totalBudgeted > 0 ? Math.min(Math.round((totalSpent / totalBudgeted) * 100), 999) : 0;
    const remaining = Math.max(totalBudgeted - totalSpent, 0);
    const budgetSourceLabel = userProratedTarget > 0 ? effectiveBudget.userLabel : undefined;

    // Days elapsed in the period
    const start = new Date(selectedDatePreset === 'custom' ? startDate : rStart);
    const end = new Date(selectedDatePreset === 'custom' ? endDate : rEnd);
    const today = new Date();
    const periodEnd = end < today ? end : today;
    const daysElapsed = Math.max(Math.round((periodEnd.getTime() - start.getTime()) / 86400000), 1);
    const totalDays = Math.max(Math.round((end.getTime() - start.getTime()) / 86400000), 1);
    const daysLeft = Math.max(totalDays - daysElapsed, 0);
    const dailyAvg = totalSpent / daysElapsed;
    const projected = dailyAvg * totalDays;

    // Trend vs previous
    let trendPct: number | null = null;
    if (comparisonData && comparisonData.length > 0) {
        const lastPoint = [...comparisonData].reverse().find(d => d.current !== null);
        if (lastPoint && lastPoint.previous > 0) {
            const curr = lastPoint.current ?? 0;
            trendPct = Math.round(((curr - lastPoint.previous) / lastPoint.previous) * 100);
        }
    }

    const dateLabel = selectedDatePreset === 'custom'
        ? `${startDate} – ${endDate}`
        : new Date(rStart).toLocaleString('tr-TR', { month: 'long', year: 'numeric' });

    const kpis = [
        {
            label: 'Toplam Harcama', big: true,
            content: <Num value={totalSpent} size={38} dec={true} />,
            hint: dateLabel,
            trend: trendPct,
            extra: daysLeft > 0 ? `${daysLeft} gün kaldı` : undefined,
        },
        {
            label: 'Bütçe Kullanımı',
            content: totalBudgeted > 0
                ? <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 24, fontWeight: 500, fontVariantNumeric: 'tabular-nums', color: budgetPct >= 100 ? 'var(--ledger-neg)' : budgetPct >= 85 ? 'var(--ledger-warn)' : 'var(--ledger-ink)' }}>%{budgetPct}</span>
                : <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 18, color: 'var(--ledger-ink3)' }}>—</span>,
            hint: totalBudgeted > 0 ? (budgetSourceLabel ?? formatCurrency(totalBudgeted)) : 'Bütçe yok',
            progress: totalBudgeted > 0 ? budgetPct : null,
            extra: totalBudgeted > 0 ? `${formatCurrency(remaining)} kalan` : undefined,
        },
        {
            label: 'Günlük Ort.',
            content: <Num value={dailyAvg} size={24} />,
            hint: `${daysElapsed} günde`,
        },
        {
            label: 'Ay Sonu Tahmini',
            content: <Num value={projected} size={24} />,
            hint: '₺ tahmini',
        },
    ];

    return (
        <div style={{
            display: 'grid', gridTemplateColumns: '2.2fr 1fr 1fr 1fr',
            borderBottom: '0.5px solid var(--ledger-hairline)', flexShrink: 0,
        }}>
            {kpis.map((k, i) => (
                <div key={i} style={{
                    padding: '18px 22px',
                    borderLeft: i > 0 ? '0.5px solid var(--ledger-hairline)' : 'none',
                }}>
                    <div style={{
                        fontFamily: 'Plus Jakarta Sans', fontSize: 10, fontWeight: 700,
                        textTransform: 'uppercase', letterSpacing: 0.7,
                        color: 'var(--ledger-ink3)',
                    }}>
                        {k.label}
                    </div>
                    <div style={{ marginTop: 6, display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                        {k.content}
                        {k.trend != null && <TrendPill pct={k.trend} />}
                    </div>
                    <div style={{
                        fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink3)', marginTop: 6,
                    }}>
                        {k.hint}
                    </div>
                    {k.progress != null && (
                        <div style={{ marginTop: 8, height: 3, background: 'var(--ledger-bar)', borderRadius: 2 }}>
                            <div style={{
                                width: `${Math.min(k.progress, 100)}%`, height: '100%',
                                background: 'var(--chart-current, var(--theme-accent))', borderRadius: 2,
                                transition: 'width 0.6s ease',
                            }} />
                        </div>
                    )}
                    {k.extra && (
                        <div style={{
                            marginTop: 6, fontFamily: '"JetBrains Mono", monospace',
                            fontSize: 11, color: 'var(--ledger-ink3)', fontVariantNumeric: 'tabular-nums',
                        }}>
                            {k.extra}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
