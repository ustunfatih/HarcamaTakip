import React from 'react';
import { PieChart, Clock, Beaker, FileText, Sparkles, ArrowLeft, RefreshCw } from 'lucide-react';
import { ReportData } from '../types';

type TabId = 'ana' | 'rapor' | 'deneysel' | 'gelecek' | 'yapayzeka';

interface Flag {
    value: string;
    label: string;
    icon: string;
}

interface LedgerSidebarProps {
    activeTab: TabId;
    setActiveTab: (tab: TabId) => void;
    selectedFlag: string;
    handleFlagChange: (flag: string) => void;
    FLAGS: Flag[];
    reportData: ReportData;
    lastCachedAt?: Date | null;
    onBack: () => void;
    isRefreshing: boolean;
    handleRefresh: () => void;
}

const NAV_ITEMS = [
    { id: 'ana',       label: 'Özet',    Icon: PieChart   },
    { id: 'rapor',     label: 'Rapor',   Icon: FileText   },
    { id: 'deneysel',  label: 'Analiz',  Icon: Beaker     },
    { id: 'gelecek',   label: 'Gelecek', Icon: Clock      },
    { id: 'yapayzeka', label: 'Zeka',    Icon: Sparkles   },
] as const;

export const LedgerSidebar: React.FC<LedgerSidebarProps> = ({
    activeTab, setActiveTab, selectedFlag, handleFlagChange, FLAGS,
    reportData, lastCachedAt, onBack, isRefreshing, handleRefresh,
}) => {
    const syncLabel = lastCachedAt
        ? lastCachedAt.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        : null;

    return (
        <div style={{
            width: 220, background: 'var(--ledger-sunken)',
            borderRight: '0.5px solid var(--ledger-hairline)',
            display: 'flex', flexDirection: 'column', flexShrink: 0, overflowY: 'auto',
        }}>
            {/* Back + Refresh */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '10px 12px 4px',
                borderBottom: '0.5px solid var(--ledger-hairline)',
            }}>
                <button
                    onClick={onBack}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 5, padding: '5px 8px',
                        background: 'transparent', border: '0.5px solid var(--ledger-hairline)',
                        borderRadius: 2, cursor: 'pointer', color: 'var(--ledger-ink3)',
                        fontFamily: 'Plus Jakarta Sans', fontSize: 11, fontWeight: 500,
                    }}
                >
                    <ArrowLeft size={12} />
                    Geri
                </button>
                <div style={{ flex: 1 }} />
                <button
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    style={{
                        width: 26, height: 26, borderRadius: 13, background: 'transparent',
                        border: '0.5px solid var(--ledger-hairline)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--ledger-ink3)', cursor: isRefreshing ? 'default' : 'pointer',
                        opacity: isRefreshing ? 0.5 : 1,
                    }}
                    aria-label="Yenile"
                >
                    <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Navigation */}
            <div style={{ padding: '14px 0 6px' }}>
                <div style={{
                    padding: '0 16px 8px',
                    fontFamily: 'Plus Jakarta Sans', fontSize: 9, color: 'var(--ledger-ink3)',
                    fontWeight: 800, letterSpacing: 0.8, textTransform: 'uppercase',
                }}>Görünüm</div>
                {NAV_ITEMS.map(({ id, label, Icon }) => {
                    const isActive = activeTab === id;
                    return (
                        <button
                            key={id}
                            onClick={() => setActiveTab(id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 10,
                                padding: '8px 16px', width: '100%', textAlign: 'left',
                                background: 'transparent', border: 'none', cursor: 'pointer',
                                borderLeft: `2px solid ${isActive ? 'var(--theme-accent)' : 'transparent'}`,
                                color: isActive ? 'var(--ledger-ink)' : 'var(--ledger-ink2)',
                                fontFamily: 'Plus Jakarta Sans', fontSize: 13,
                                fontWeight: isActive ? 600 : 500,
                                transition: 'color 0.15s',
                            }}
                        >
                            <Icon size={14} strokeWidth={isActive ? 2 : 1.5} />
                            {label}
                        </button>
                    );
                })}
            </div>

            {/* Persons */}
            <div style={{
                padding: '14px 0 6px',
                borderTop: '0.5px solid var(--ledger-hairline)',
                marginTop: 6,
            }}>
                <div style={{
                    padding: '0 16px 8px',
                    fontFamily: 'Plus Jakarta Sans', fontSize: 9, color: 'var(--ledger-ink3)',
                    fontWeight: 800, letterSpacing: 0.8, textTransform: 'uppercase',
                }}>Kişiler</div>
                {FLAGS.map((flag) => {
                    const isActive = selectedFlag === flag.value;
                    return (
                        <button
                            key={flag.value}
                            onClick={() => handleFlagChange(flag.value)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 10,
                                padding: '7px 16px', width: '100%', textAlign: 'left',
                                background: isActive ? 'rgba(17,17,17,0.04)' : 'transparent',
                                border: 'none', cursor: 'pointer',
                                color: 'var(--ledger-ink)',
                                fontFamily: 'Plus Jakarta Sans', fontSize: 12,
                            }}
                        >
                            <div style={{
                                width: 20, height: 20, borderRadius: 10,
                                background: isActive ? 'var(--theme-accent)' : 'var(--ledger-bar)',
                                color: isActive ? '#fff' : 'var(--ledger-ink2)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 9, fontWeight: 700,
                            }}>
                                {flag.label[0]}
                            </div>
                            <span style={{ flex: 1, fontWeight: isActive ? 600 : 500 }}>{flag.label}</span>
                        </button>
                    );
                })}
            </div>

            <div style={{ flex: 1 }} />

            {/* Sync timestamp */}
            {syncLabel && (
                <div style={{
                    padding: '12px 16px',
                    borderTop: '0.5px solid var(--ledger-hairline)',
                }}>
                    <div style={{
                        fontFamily: 'Plus Jakarta Sans', fontSize: 10, color: 'var(--ledger-ink3)', lineHeight: 1.5,
                    }}>
                        Son senkronizasyon<br />
                        <span style={{
                            fontFamily: '"JetBrains Mono", monospace',
                            color: 'var(--ledger-ink2)', fontWeight: 600,
                        }}>{syncLabel}</span>
                    </div>
                </div>
            )}
        </div>
    );
};
