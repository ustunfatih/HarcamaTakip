import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ReportData, CategorySpending } from '../types';
import { formatCurrency } from '../utils';

const MUTED_PALETTE = [
    '#7C8C74','#B07A6B','#8C7A9A','#C8A36F','#6B8C94','#9A8476',
    '#7689A8','#A8856B','#748C84','#9A7A7A','#8C9474','#6B7A8C',
];

interface LedgerCategoryTableProps {
    reportData: ReportData;
    categoryTargets?: Record<string, number>; // prorated user-defined targets per categoryId
}

type SortKey = 'amount' | 'name' | 'trend' | 'count';

const Num: React.FC<{ value: number; size?: number }> = ({ value, size = 13 }) => (
    <span style={{
        fontFamily: '"JetBrains Mono", monospace', fontSize: size,
        fontVariantNumeric: 'tabular-nums', color: 'var(--ledger-ink)',
    }}>
        {formatCurrency(Math.round(value))}
    </span>
);

const TrendPill: React.FC<{ pct: number }> = ({ pct }) => {
    if (pct === 0) return <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: 'var(--ledger-ink4)' }}>—</span>;
    const isUp = pct > 0;
    return (
        <span style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600,
            color: isUp ? 'var(--ledger-neg)' : 'var(--ledger-pos)',
            display: 'inline-flex', alignItems: 'center', gap: 2,
        }}>
            <span style={{ fontSize: 9 }}>{isUp ? '▲' : '▼'}</span>%{Math.abs(pct).toFixed(1)}
        </span>
    );
};

const Th: React.FC<{
    children?: React.ReactNode; sortKey?: SortKey; currentSort: SortKey;
    onSort: (k: SortKey) => void; align?: 'left' | 'right' | 'center'; width?: number | string;
}> = ({ children, sortKey, currentSort, onSort, align = 'left', width }) => (
    <th
        onClick={() => sortKey && onSort(sortKey)}
        style={{
            padding: '10px 12px', textAlign: align,
            fontFamily: 'Plus Jakarta Sans', fontSize: 10, fontWeight: 700,
            color: 'var(--ledger-ink3)', textTransform: 'uppercase', letterSpacing: 0.6,
            borderBottom: '0.5px solid var(--ledger-hairline)',
            cursor: sortKey ? 'pointer' : 'default', userSelect: 'none',
            width, whiteSpace: 'nowrap',
        }}
    >
        {children}
        {sortKey && currentSort === sortKey && (
            <span style={{ marginLeft: 4, color: 'var(--ledger-ink)' }}>↓</span>
        )}
    </th>
);

export const LedgerCategoryTable: React.FC<LedgerCategoryTableProps> = ({ reportData, categoryTargets }) => {
    const [sort, setSort] = useState<SortKey>('amount');
    const [expanded, setExpanded] = useState<string | null>(null);

    // Build group name map from budgetOverview
    const groupMap = useMemo(() => {
        const m = new Map<string, string>();
        reportData.budgetOverview?.categories?.forEach(bc => {
            m.set(bc.id, bc.groupName);
        });
        return m;
    }, [reportData.budgetOverview]);

    // Aggregate top merchants per category (net: expenses positive, refunds negative)
    const merchantMap = useMemo(() => {
        const m = new Map<string, Array<{ name: string; amount: number; count: number }>>();
        reportData.categories.forEach(cat => {
            const payeeTotals = new Map<string, { amount: number; count: number }>();
            cat.transactions.forEach(tx => {
                const name = tx.payee_name || 'Bilinmeyen';
                const amt = -(tx.amount / 1000); // expense=positive, refund=negative
                const prev = payeeTotals.get(name) || { amount: 0, count: 0 };
                payeeTotals.set(name, { amount: prev.amount + amt, count: prev.count + 1 });
            });
            const sorted = Array.from(payeeTotals.entries())
                .map(([name, data]) => ({ name, ...data }))
                .filter(m => m.amount > 0)
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 5);
            m.set(cat.categoryId, sorted);
        });
        return m;
    }, [reportData.categories]);

    const sorted = useMemo(() => {
        return [...reportData.categories].sort((a, b) => {
            if (sort === 'amount') return b.totalAmount - a.totalAmount;
            if (sort === 'name') return a.categoryName.localeCompare(b.categoryName, 'tr');
            if (sort === 'trend') return (b.trendPct ?? 0) - (a.trendPct ?? 0);
            if (sort === 'count') return b.transactions.length - a.transactions.length;
            return 0;
        });
    }, [reportData.categories, sort]);

    const max = useMemo(() => Math.max(...reportData.categories.map(c => c.totalAmount), 1), [reportData.categories]);
    const total = useMemo(() => reportData.categories.reduce((s, c) => s + c.totalAmount, 0), [reportData.categories]);

    return (
        <div style={{ background: 'var(--ledger-surface)', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
            {/* Header */}
            <div style={{
                display: 'flex', alignItems: 'center', padding: '14px 20px',
                borderBottom: '0.5px solid var(--ledger-hairline)',
            }}>
                <div>
                    <div style={{
                        fontFamily: '"Instrument Serif", serif', fontSize: 22,
                        color: 'var(--ledger-ink)', letterSpacing: -0.2, lineHeight: 1,
                    }}>Kategoriler</div>
                    <div style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink3)', marginTop: 3 }}>
                        {reportData.categories.length} kategori · {reportData.categories.reduce((s, c) => s + c.transactions.length, 0)} işlem
                    </div>
                </div>
                <div style={{ flex: 1 }} />
                {/* group filters — static for now */}
                {['Hepsi', 'Yaşam', 'Sabit', 'Kişisel'].map(g => (
                    <button key={g} style={{
                        padding: '4px 9px', background: 'transparent',
                        border: '0.5px solid var(--ledger-hairline)', borderRadius: 2,
                        cursor: 'pointer', fontFamily: 'Plus Jakarta Sans', fontSize: 11,
                        color: 'var(--ledger-ink2)', fontWeight: 500, marginLeft: 4,
                    }}>{g}</button>
                ))}
            </div>

            {/* Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr>
                        <Th currentSort={sort} onSort={setSort} width={36} />
                        <Th sortKey="name" currentSort={sort} onSort={setSort}>Kategori</Th>
                        <Th sortKey="count" currentSort={sort} onSort={setSort} align="right" width={70}>İşlem</Th>
                        <Th currentSort={sort} onSort={setSort} align="left" width={200}>Bütçe</Th>
                        <Th sortKey="amount" currentSort={sort} onSort={setSort} align="right" width={120}>Tutar</Th>
                        <Th sortKey="trend" currentSort={sort} onSort={setSort} align="right" width={80}>Trend</Th>
                        <Th currentSort={sort} onSort={setSort} align="right" width={40} />
                    </tr>
                </thead>
                <tbody>
                    {sorted.map((cat, i) => {
                        const color = MUTED_PALETTE[i % MUTED_PALETTE.length];
                        const userTarget = categoryTargets?.[cat.categoryId];
                        const hasUserTarget = userTarget !== undefined && userTarget > 0;
                        // Prefer user-defined target over YNAB budget
                        const effectiveBudgetAmount = hasUserTarget ? userTarget : cat.budgetedAmount;
                        const rawPct = effectiveBudgetAmount && effectiveBudgetAmount > 0
                            ? (cat.totalAmount / effectiveBudgetAmount) * 100
                            : cat.budgetUsedPct ?? null;
                        const bPct = rawPct;
                        const over = bPct !== null && bPct > 100;
                        const isOpen = expanded === cat.categoryId;
                        const merchants = merchantMap.get(cat.categoryId);
                        const groupName = groupMap.get(cat.categoryId);

                        return (
                            <React.Fragment key={cat.categoryId}>
                                <tr
                                    onClick={() => setExpanded(isOpen ? null : cat.categoryId)}
                                    style={{
                                        background: 'transparent',
                                        borderLeft: `2px solid transparent`,
                                        cursor: 'pointer',
                                        transition: 'background 0.1s',
                                    }}
                                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(17,17,17,0.02)')}
                                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                                >
                                    {/* Color bar */}
                                    <td style={{ padding: '10px 0 10px 20px', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                        <div style={{ width: 4, height: 20, background: color, borderRadius: 1 }} />
                                    </td>
                                    {/* Name + group */}
                                    <td style={{ padding: '10px 12px', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 13, fontWeight: 600, color: 'var(--ledger-ink)' }}>
                                                {cat.categoryName}
                                            </span>
                                            {hasUserTarget && (
                                                <span style={{
                                                    padding: '1px 5px', borderRadius: 4,
                                                    background: 'color-mix(in srgb, var(--theme-accent) 18%, transparent)',
                                                    color: 'var(--theme-accent)',
                                                    fontFamily: '"JetBrains Mono", monospace',
                                                    fontSize: 9, fontWeight: 700, letterSpacing: 0.3,
                                                }}>B</span>
                                            )}
                                        </div>
                                        {groupName && (
                                            <div style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 10, color: 'var(--ledger-ink4)', marginTop: 1 }}>
                                                {groupName}
                                            </div>
                                        )}
                                    </td>
                                    {/* Count */}
                                    <td style={{
                                        padding: '10px 12px', textAlign: 'right',
                                        fontFamily: '"JetBrains Mono", monospace', fontSize: 12,
                                        color: 'var(--ledger-ink2)', fontVariantNumeric: 'tabular-nums',
                                        borderBottom: '0.5px solid var(--ledger-hairline)',
                                    }}>
                                        {cat.transactions.length}
                                    </td>
                                    {/* Budget bar */}
                                    <td style={{ padding: '10px 12px', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                        {effectiveBudgetAmount && effectiveBudgetAmount > 0 ? (
                                            <div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                                                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink3)' }}>
                                                        {formatCurrency(effectiveBudgetAmount!)}
                                                    </span>
                                                    <span style={{
                                                        fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 600,
                                                        color: over ? 'var(--ledger-neg)' : 'var(--ledger-ink2)',
                                                    }}>%{Math.round(bPct ?? 0)}</span>
                                                </div>
                                                <div style={{ height: 3, background: 'var(--ledger-bar)', borderRadius: 2, overflow: 'hidden' }}>
                                                    <div style={{
                                                        height: '100%', width: `${Math.min(bPct ?? 0, 100)}%`,
                                                        background: over ? 'var(--ledger-neg)' : color, borderRadius: 2,
                                                    }} />
                                                </div>
                                            </div>
                                        ) : (
                                            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink4)' }}>—</span>
                                        )}
                                    </td>
                                    {/* Amount */}
                                    <td style={{ padding: '10px 12px', textAlign: 'right', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                        <Num value={cat.totalAmount} />
                                    </td>
                                    {/* Trend */}
                                    <td style={{ padding: '10px 12px', textAlign: 'right', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                        <TrendPill pct={cat.trendPct ?? 0} />
                                    </td>
                                    {/* Expand toggle */}
                                    <td style={{ padding: '10px 12px', textAlign: 'right', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                        <button
                                            onClick={e => { e.stopPropagation(); setExpanded(isOpen ? null : cat.categoryId); }}
                                            style={{ width: 22, height: 22, border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ledger-ink3)' }}
                                        >
                                            {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                        </button>
                                    </td>
                                </tr>
                                {/* Merchant rows */}
                                {isOpen && merchants && merchants.length > 0 && merchants.map((m, j) => (
                                    <tr key={j} style={{ background: 'var(--ledger-sunken)' }}>
                                        <td style={{ borderBottom: '0.5px solid var(--ledger-hairline)' }} />
                                        <td colSpan={2} style={{ padding: '7px 12px 7px 44px', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                            <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 12, color: 'var(--ledger-ink2)' }}>{m.name}</span>
                                            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink4)', marginLeft: 8 }}>
                                                {m.count} işlem
                                            </span>
                                        </td>
                                        <td style={{ borderBottom: '0.5px solid var(--ledger-hairline)' }} />
                                        <td style={{ padding: '7px 12px', textAlign: 'right', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
                                            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: 'var(--ledger-ink2)', fontVariantNumeric: 'tabular-nums' }}>
                                                {formatCurrency(Math.round(m.amount))}
                                            </span>
                                        </td>
                                        <td colSpan={2} style={{ borderBottom: '0.5px solid var(--ledger-hairline)' }} />
                                    </tr>
                                ))}
                                {isOpen && merchants && merchants.length === 0 && (
                                    <tr style={{ background: 'var(--ledger-sunken)' }}>
                                        <td style={{ borderBottom: '0.5px solid var(--ledger-hairline)' }} />
                                        <td colSpan={6} style={{ padding: '7px 12px 7px 44px', borderBottom: '0.5px solid var(--ledger-hairline)', fontFamily: 'Plus Jakarta Sans', fontSize: 11, color: 'var(--ledger-ink4)' }}>
                                            Bu dönemde net harcama yok
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
