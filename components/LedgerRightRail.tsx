import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

interface LedgerRightRailProps {
    reportData: ReportData;
    onSwitchToGelecek: () => void;
    onSwitchToZeka: () => void;
}

export const LedgerRightRail: React.FC<LedgerRightRailProps> = ({
    reportData, onSwitchToGelecek, onSwitchToZeka,
}) => {
    const upcoming = reportData.upcomingScheduled ?? [];
    const upcomingTotal = upcoming.reduce((s, u) => s + Math.abs(u.amount) / 1000, 0);

    // Build AI-style insights from reportData
    const insights = buildInsights(reportData);

    return (
        <div style={{
            width: 300, borderLeft: '0.5px solid var(--ledger-hairline)',
            background: 'var(--ledger-bg)', display: 'flex', flexDirection: 'column',
            overflowY: 'auto', flexShrink: 0,
        }}>
            {/* Upcoming payments */}
            <div style={{ padding: '16px 18px', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 10 }}>
                    <div style={{
                        fontFamily: '"Instrument Serif", serif', fontSize: 18, color: 'var(--ledger-ink)',
                        letterSpacing: -0.2, lineHeight: 1, flex: 1,
                    }}>Önümüzdeki 30 gün</div>
                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink3)' }}>
                        {upcoming.length} ödeme
                    </span>
                </div>

                <div style={{
                    fontFamily: '"JetBrains Mono", monospace', fontSize: 24, fontWeight: 500,
                    fontVariantNumeric: 'tabular-nums', color: 'var(--ledger-ink)', letterSpacing: -0.5,
                }}>
                    {formatCurrency(Math.round(upcomingTotal))}
                </div>

                {upcoming.length > 0 ? (
                    <div style={{ marginTop: 12 }}>
                        {upcoming.slice(0, 5).map((u, i) => {
                            const dueDate = new Date(u.date);
                            const now = new Date();
                            const days = Math.max(Math.round((dueDate.getTime() - now.getTime()) / 86400000), 0);
                            return (
                                <div key={i} style={{
                                    display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0',
                                    borderTop: '0.5px solid var(--ledger-hairline)',
                                }}>
                                    <div style={{ textAlign: 'center', width: 26, flexShrink: 0 }}>
                                        <div style={{
                                            fontFamily: '"JetBrains Mono", monospace', fontSize: 14,
                                            fontWeight: 600, color: 'var(--ledger-ink)', lineHeight: 1,
                                            fontVariantNumeric: 'tabular-nums',
                                        }}>{days}</div>
                                        <div style={{
                                            fontFamily: 'Plus Jakarta Sans', fontSize: 8, color: 'var(--ledger-ink4)',
                                            textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 1,
                                        }}>gün</div>
                                    </div>
                                    <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--ledger-hairline)' }} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{
                                            fontFamily: 'Plus Jakarta Sans', fontSize: 12, fontWeight: 600,
                                            color: 'var(--ledger-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                        }}>
                                            {u.payee_name ?? 'Bilinmeyen'}
                                        </div>
                                        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, color: 'var(--ledger-ink4)', marginTop: 1 }}>
                                            {u.frequency}
                                        </div>
                                    </div>
                                    <span style={{
                                        fontFamily: '"JetBrains Mono", monospace', fontSize: 12,
                                        color: 'var(--ledger-ink)', fontVariantNumeric: 'tabular-nums', flexShrink: 0,
                                    }}>
                                        {formatCurrency(Math.round(Math.abs(u.amount) / 1000))}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div style={{ marginTop: 14 }}>
                        <div style={{
                            padding: '14px', background: 'var(--ledger-surface)',
                            border: '0.5px solid var(--ledger-hairline)',
                            fontFamily: 'Plus Jakarta Sans', fontSize: 12, color: 'var(--ledger-ink3)',
                            textAlign: 'center', lineHeight: 1.5,
                        }}>
                            Yaklaşan ödeme bulunamadı
                        </div>
                    </div>
                )}

                <button
                    onClick={onSwitchToGelecek}
                    style={{
                        width: '100%', marginTop: 10, padding: '7px 12px',
                        background: 'transparent', border: '0.5px solid var(--ledger-hairline)',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        cursor: 'pointer', color: 'var(--ledger-ink2)',
                        fontFamily: 'Plus Jakarta Sans', fontSize: 11, fontWeight: 500,
                    }}
                >
                    <span>Tüm ödemeleri gör</span>
                    <ArrowRight size={12} />
                </button>
            </div>

            {/* AI Insights */}
            <div style={{ padding: '16px 18px', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <Sparkles size={12} color="var(--theme-accent)" />
                    <span style={{
                        fontFamily: 'Plus Jakarta Sans', fontSize: 10, fontWeight: 700,
                        color: 'var(--theme-accent)', letterSpacing: 0.6, textTransform: 'uppercase',
                    }}>Zeka</span>
                </div>

                <div style={{
                    fontFamily: '"Instrument Serif", serif', fontSize: 19, color: 'var(--ledger-ink)',
                    lineHeight: 1.3, marginBottom: 14, letterSpacing: -0.2,
                }}>
                    {insights.headline}
                </div>

                {insights.cards.map((ins, i) => (
                    <div key={i} style={{
                        padding: '10px 12px', background: 'var(--ledger-surface)',
                        border: '0.5px solid var(--ledger-hairline)',
                        borderLeft: `2px solid ${ins.color}`, marginBottom: 6,
                    }}>
                        <div style={{
                            display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 3,
                        }}>
                            <span style={{
                                fontFamily: 'Plus Jakarta Sans', fontSize: 9, fontWeight: 700,
                                color: ins.color, letterSpacing: 0.5, textTransform: 'uppercase',
                            }}>{ins.kind}</span>
                            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, color: 'var(--ledger-ink4)' }}>
                                0{i + 1}
                            </span>
                        </div>
                        <div style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 12, fontWeight: 600, color: 'var(--ledger-ink)', marginBottom: 3 }}>
                            {ins.title}
                        </div>
                        <div style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink3)', lineHeight: 1.45 }}>
                            {ins.body}
                        </div>
                    </div>
                ))}

                {/* Ask AI */}
                <button
                    onClick={onSwitchToZeka}
                    style={{
                        marginTop: 12, width: '100%', padding: '9px 12px',
                        background: 'var(--ledger-surface)', border: '0.5px solid var(--ledger-hairline)',
                        display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                    }}
                >
                    <Sparkles size={11} color="var(--ledger-ink3)" />
                    <span style={{ flex: 1, fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink3)', textAlign: 'left' }}>
                        Harcamalarınız hakkında sorun…
                    </span>
                    <ArrowRight size={11} color="var(--theme-accent)" />
                </button>
            </div>
        </div>
    );
};

// Generate insight cards from real report data
function buildInsights(reportData: ReportData) {
    const { categories, comparisonData, budgetOverview } = reportData;
    const cards: Array<{ kind: string; title: string; body: string; color: string }> = [];

    // Budget warnings
    const overBudget = categories
        .filter(c => c.budgetUsedPct != null && c.budgetUsedPct > 100)
        .sort((a, b) => (b.budgetUsedPct ?? 0) - (a.budgetUsedPct ?? 0))
        .slice(0, 1);

    if (overBudget.length > 0) {
        const cat = overBudget[0];
        cards.push({
            kind: 'Dikkat',
            title: `${cat.categoryName} bütçeyi aştı`,
            body: `Bu kategoride %${Math.round(cat.budgetUsedPct ?? 0)} oranında bütçe kullanımı var.`,
            color: 'var(--ledger-warn)',
        });
    }

    // Top spending trend
    const trending = categories
        .filter(c => c.trendPct != null && c.trendPct > 20)
        .sort((a, b) => (b.trendPct ?? 0) - (a.trendPct ?? 0))
        .slice(0, 1);

    if (trending.length > 0) {
        const cat = trending[0];
        cards.push({
            kind: 'Desen',
            title: `${cat.categoryName} harcaması artıyor`,
            body: `Geçen dönemine göre %${Math.abs(cat.trendPct ?? 0)} daha fazla harcadınız.`,
            color: 'var(--theme-accent)',
        });
    }

    // Savings vs prev period
    if (comparisonData && comparisonData.length > 0) {
        const last = [...comparisonData].reverse().find(d => d.current !== null);
        if (last && last.previous > 0) {
            const diff = (last.current ?? 0) - last.previous;
            if (diff < 0) {
                cards.push({
                    kind: 'Kazanç',
                    title: `Geçen döneme göre ${formatCurrency(Math.abs(diff))} tasarruf`,
                    body: 'Bu dönem harcamalarınız önceki döneme kıyasla düşük seyrediyor.',
                    color: 'var(--ledger-pos)',
                });
            }
        }
    }

    // Budget utilization
    if (budgetOverview && budgetOverview.totalBudgeted > 0) {
        const pct = Math.round((reportData.totalSpent / budgetOverview.totalBudgeted) * 100);
        if (pct < 80) {
            cards.push({
                kind: 'Tahmin',
                title: `Bütçe kullanımı %${pct}`,
                body: `Henüz bütçenizin ${pct}%'sini kullandınız. Ay sonunda rahatlıkla bitirebilirsiniz.`,
                color: 'var(--ledger-ink2)',
            });
        }
    }

    // Headline
    const topCat = [...categories].sort((a, b) => b.totalAmount - a.totalAmount)[0];
    const headline = topCat
        ? `En yüksek harcama ${topCat.categoryName} kategorisinde gerçekleşti.`
        : 'Harcama özeti hazır.';

    return { headline, cards: cards.slice(0, 4) };
}
