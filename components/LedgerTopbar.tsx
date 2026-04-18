import React from 'react';
import { Search, Bell, Moon, Sun } from 'lucide-react';

interface LedgerTopbarProps {
    budgetName?: string;
    theme: string;
    toggleTheme: (theme: string) => void;
}

export const LedgerTopbar: React.FC<LedgerTopbarProps> = ({ budgetName, theme, toggleTheme }) => {
    const isDark = theme === 'dark';
    return (
        <div style={{
            height: 52, display: 'flex', alignItems: 'center', gap: 16,
            padding: '0 22px', borderBottom: '0.5px solid var(--ledger-hairline)',
            background: 'var(--ledger-bg)', flexShrink: 0,
        }}>
            {/* Logo + wordmark */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <div style={{
                    width: 24, height: 24, borderRadius: 2, background: 'var(--theme-accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: '"Instrument Serif", serif', fontSize: 16, color: '#fff', fontStyle: 'italic',
                }}>H</div>
                <span style={{ fontFamily: '"Instrument Serif", serif', fontSize: 20, color: 'var(--ledger-ink)', letterSpacing: -0.2 }}>
                    HarcamaTakip
                </span>
            </div>

            <div style={{ width: 1, height: 20, background: 'var(--ledger-hairline)', flexShrink: 0 }} />

            {budgetName && (
                <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 12, color: 'var(--ledger-ink3)', flexShrink: 0 }}>
                    <span style={{ color: 'var(--ledger-ink)', fontWeight: 600 }}>{budgetName}</span>
                </span>
            )}

            <div style={{ flex: 1 }} />

            {/* Global search */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px',
                background: 'var(--ledger-surface)', border: '0.5px solid var(--ledger-hairline)',
                borderRadius: 2, width: 260, flexShrink: 0,
            }}>
                <Search size={13} color="var(--ledger-ink4)" />
                <span style={{ fontFamily: 'Plus Jakarta Sans', fontSize: 12, color: 'var(--ledger-ink4)', flex: 1 }}>
                    İşlem, satıcı, kategori…
                </span>
                <span style={{
                    fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: 'var(--ledger-ink4)',
                    padding: '1px 5px', border: '0.5px solid var(--ledger-hairline)', borderRadius: 2,
                }}>⌘K</span>
            </div>

            {/* Dark mode toggle */}
            <button
                onClick={() => toggleTheme(isDark ? 'light' : 'dark')}
                aria-label="Temayı değiştir"
                style={{
                    width: 30, height: 30, borderRadius: 15, background: 'transparent',
                    border: '0.5px solid var(--ledger-hairline)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--ledger-ink2)', cursor: 'pointer', flexShrink: 0,
                }}
            >
                {isDark ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            {/* Bell */}
            <button style={{
                width: 30, height: 30, borderRadius: 15, background: 'transparent',
                border: '0.5px solid var(--ledger-hairline)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--ledger-ink2)', cursor: 'pointer', flexShrink: 0,
            }}>
                <Bell size={14} />
            </button>

            {/* Avatar */}
            <div style={{
                width: 28, height: 28, borderRadius: 14, background: 'var(--theme-accent)',
                color: '#fff', fontFamily: 'Plus Jakarta Sans', fontWeight: 700, fontSize: 11,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>H</div>
        </div>
    );
};
