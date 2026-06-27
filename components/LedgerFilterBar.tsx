import React from 'react';
import { Plus } from 'lucide-react';
import { ReportData } from '../types';

type TabId = 'ana' | 'rapor' | 'deneysel' | 'gelecek' | 'yapayzeka';

interface Flag {
    value: string;
    label: string;
    icon: string;
}

interface DateOption {
    id: string;
    label: string;
}

interface LedgerFilterBarProps {
    activeTab: TabId;
    setActiveTab: (tab: TabId) => void;
    selectedFlag: string;
    handleFlagChange: (flag: string) => void;
    FLAGS: Flag[];
    selectedDatePreset: string;
    handleDatePreset: (preset: string) => void;
    dateOptions: DateOption[];
    reportData: ReportData | null;
}

const TABS = [
    { id: 'ana',       label: 'Özet'    },
    { id: 'rapor',     label: 'Rapor'   },
    { id: 'deneysel',  label: 'Analiz'  },
    { id: 'gelecek',   label: 'Gelecek' },
    { id: 'yapayzeka', label: 'Zeka'    },
] as const;

export const LedgerFilterBar: React.FC<LedgerFilterBarProps> = ({
    activeTab, setActiveTab,
    selectedFlag, handleFlagChange, FLAGS,
    selectedDatePreset, handleDatePreset, dateOptions,
    reportData,
}) => {
    const totalSpent = reportData?.totalSpent ?? 0;
    const totalBudgeted = reportData?.budgetOverview?.totalBudgeted ?? 0;
    const budgetPct = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : null;

    return (
        <div style={{
            display: 'flex', alignItems: 'stretch', height: 40,
            borderBottom: '0.5px solid var(--ledger-hairline)',
            background: 'var(--ledger-bg)', flexShrink: 0,
        }}>
            {/* Tab underline nav */}
            <div style={{
                display: 'flex', alignItems: 'stretch',
                borderRight: '0.5px solid var(--ledger-hairline)', paddingRight: 0,
            }}>
                {TABS.map((t) => {
                    const isActive = activeTab === t.id;
                    return (
                        <button
                            key={t.id}
                            onClick={() => setActiveTab(t.id)}
                            style={{
                                padding: '0 14px', background: 'transparent', border: 'none', cursor: 'pointer',
                                fontFamily: 'Plus Jakarta Sans', fontSize: 12,
                                fontWeight: isActive ? 700 : 500,
                                color: isActive ? 'var(--ledger-ink)' : 'var(--ledger-ink3)',
                                borderBottom: `2px solid ${isActive ? 'var(--theme-accent)' : 'transparent'}`,
                                position: 'relative', top: 1,
                                transition: 'color 0.15s, border-color 0.15s',
                            }}
                        >
                            {t.label}
                        </button>
                    );
                })}
            </div>

            {/* Date range */}
            <div style={{
                display: 'flex', alignItems: 'stretch',
                borderRight: '0.5px solid var(--ledger-hairline)', paddingLeft: 8,
            }}>
                {dateOptions.map((opt) => {
                    const isActive = selectedDatePreset === opt.id;
                    return (
                        <button
                            key={opt.id}
                            onClick={() => handleDatePreset(opt.id)}
                            style={{
                                padding: '0 10px', background: 'transparent', border: 'none', cursor: 'pointer',
                                fontFamily: 'Plus Jakarta Sans', fontSize: 11,
                                fontWeight: isActive ? 700 : 500,
                                color: isActive ? 'var(--ledger-ink)' : 'var(--ledger-ink3)',
                                borderBottom: `2px solid ${isActive ? 'var(--theme-accent)' : 'transparent'}`,
                                position: 'relative', top: 1,
                            }}
                        >
                            {opt.label}
                        </button>
                    );
                })}
            </div>

            {/* Flag chips */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0 10px' }}>
                {FLAGS.map((f) => {
                    const isActive = selectedFlag === f.value;
                    return (
                        <button
                            key={f.value}
                            onClick={() => handleFlagChange(f.value)}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '4px 10px',
                                background: isActive ? 'var(--ledger-ink)' : 'transparent',
                                border: `0.5px solid ${isActive ? 'var(--ledger-ink)' : 'var(--ledger-hairline)'}`,
                                borderRadius: 2,
                                color: isActive ? 'var(--ledger-bg)' : 'var(--ledger-ink2)',
                                fontFamily: 'Plus Jakarta Sans', fontSize: 11, fontWeight: 600,
                                cursor: 'pointer', transition: 'all 0.15s',
                            }}
                        >
                            <div style={{
                                width: 14, height: 14, borderRadius: 7,
                                background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--ledger-bar)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 9, fontWeight: 700,
                                color: isActive ? '#fff' : 'var(--ledger-ink2)',
                            }}>
                                {f.label[0]}
                            </div>
                            {f.label}
                        </button>
                    );
                })}
            </div>

            <div style={{ flex: 1 }} />

            {/* Budget status */}
            {budgetPct !== null && (
                <div style={{
                    display: 'flex', alignItems: 'center', padding: '0 12px',
                    borderLeft: '0.5px solid var(--ledger-hairline)',
                    fontFamily: '"JetBrains Mono", monospace', fontSize: 11,
                    color: 'var(--ledger-ink3)', fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                }}>
                    %{budgetPct} kullanıldı
                </div>
            )}

            {/* New Transaction button */}
            <div style={{
                display: 'flex', alignItems: 'center', padding: '0 14px',
                borderLeft: '0.5px solid var(--ledger-hairline)',
            }}>
                <button style={{
                    display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px',
                    background: 'var(--theme-accent)', color: '#fff',
                    border: 'none', cursor: 'pointer',
                    fontFamily: 'Plus Jakarta Sans', fontSize: 12, fontWeight: 600, borderRadius: 2,
                }}>
                    <Plus size={12} strokeWidth={2.5} />
                    Yeni İşlem
                </button>
            </div>
        </div>
    );
};
