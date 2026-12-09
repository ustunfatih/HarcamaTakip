import React, { useEffect, useState } from 'react';
import { AlertCircle, Wallet, ListChecks, ArrowLeft, Users, ChevronRight, Check } from 'lucide-react';
import { YNABBudgetSummary, YNABAccount } from '../types';
import { formatCurrency } from '../utils';
import Loader from './ui/Loader';
import { SelectionAvatar } from './ui/SelectionAvatar';

interface FlagOption {
    value: string;
    label: string;
    color: string;
    icon: string;
}

interface ReportConfigProps {
    selectedBudget: string; onBudgetChange: (budgetId: string) => void; budgets: YNABBudgetSummary[];
    selectedAccount: string; onAccountChange: (accountId: string) => void; accounts: YNABAccount[];
    selectedFlag: string; onFlagChange: (flagValue: string) => void; flags: FlagOption[];
    onGenerate: () => void; isLoading: boolean; error: string | null;
}

type SelectorKey = 'budget' | 'account' | 'flag';

export const ReportConfig: React.FC<ReportConfigProps> = ({
    selectedBudget, onBudgetChange, budgets,
    selectedAccount, onAccountChange, accounts,
    selectedFlag, onFlagChange, flags,
    onGenerate, isLoading, error
}) => {
    const [isBudgetChanging, setIsBudgetChanging] = useState(false);
    const [openSelector, setOpenSelector] = useState<SelectorKey | null>(null);

    // Warm only the report shell on idle, and skip prefetching on constrained mobile links.
    useEffect(() => {
        const nav = window.navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
        const connection = nav.connection;
        const isConstrained = Boolean(
            connection?.saveData ||
            connection?.effectiveType === 'slow-2g' ||
            connection?.effectiveType === '2g'
        );
        if (isConstrained) return undefined;

        const preload = () => {
            void import('./ReportView');
        };
        if (typeof requestIdleCallback !== 'undefined') {
            const id = requestIdleCallback(preload, { timeout: 2500 });
            return () => cancelIdleCallback(id);
        }
        const id = window.setTimeout(preload, 1600);
        return () => window.clearTimeout(id);
    }, []);

    const budgetOptions = budgets.map(b => ({ id: b.id, label: b.name }));
    const accountOptions = [
        { id: 'all', label: 'TÜM HESAPLAR', sublabel: null as string | null },
        ...accounts.map(a => ({ id: a.id, label: a.name, sublabel: formatCurrency(a.balance / 1000) })),
    ];
    const flagOptions = flags.map(f => ({ id: f.value, label: f.label }));

    const currentBudget = budgets.find(b => b.id === selectedBudget);
    const currentAccount = selectedAccount === 'all'
        ? 'Tüm Hesaplar'
        : accounts.find(a => a.id === selectedAccount)?.name ?? 'Seçiniz';
    const currentFlag = flags.find(f => f.value === selectedFlag);
    const currentFlagDisplay = currentFlag?.label ?? 'Tümü';

    const handleBudgetChange = async (budgetId: string) => {
        setOpenSelector(null);
        setIsBudgetChanging(true);
        try {
            await onBudgetChange(budgetId);
        } catch (err) {
            console.error('Budget change error:', err);
        } finally {
            setIsBudgetChanging(false);
        }
    };

    const toggle = (key: SelectorKey) => {
        if (!isBudgetChanging) setOpenSelector(prev => prev === key ? null : key);
    };

    const iconBoxStyle: React.CSSProperties = {
        background: 'rgba(var(--theme-accent-rgb, 74, 158, 186), 0.12)',
    };
    const accentTextStyle: React.CSSProperties = { color: 'var(--theme-accent, #4A9EBA)' };
    const chevronActiveStyle: React.CSSProperties = { color: 'var(--theme-accent, #4A9EBA)' };
    const optionActiveStyle: React.CSSProperties = { background: 'var(--theme-accent, #4A9EBA)', color: 'var(--theme-on-accent, #fff)' };
    const ctaStyle: React.CSSProperties = {
        background: 'var(--theme-accent, #4A9EBA)',
        color: 'var(--theme-on-accent, #fff)',
        boxShadow: '0 8px 28px rgba(var(--theme-accent-rgb, 74, 158, 186), 0.35)',
    };

    return (
        <div className="min-h-screen animate-spring-in">
            <div className="mx-auto max-w-lg px-5">
                <div className="pt-14 pb-10">

                    {/* Top bar */}
                    <div className="flex items-center gap-3 mb-8">
                        <button
                            onClick={() => window.history.back()}
                            aria-label="Geri"
                            className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/10 border border-black/5 dark:border-white/10 flex items-center justify-center flex-shrink-0"
                        >
                            <ArrowLeft size={16} />
                        </button>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/70 dark:bg-white/5 border border-black/5 dark:border-white/10 text-[9.5px] font-black uppercase tracking-[0.18em] text-gray-400">
                            <Wallet size={11} />
                            Finans Kokpiti
                        </div>
                    </div>

                    {/* Hero */}
                    <h1 className="text-[40px] sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.05] mb-3" style={{ color: 'var(--ledger-ink-1)' }}>
                        Analizi hazırlayın
                        <span style={accentTextStyle}>.</span>
                    </h1>
                    <p className="text-[15px] font-semibold leading-relaxed mb-8 max-w-sm" style={{ color: 'var(--ink-narrative)' }}>
                        Bütçe, hesap ve kullanıcı seçimini yapın, ardından analizi başlatın.
                    </p>

                    {/* Unified glass card */}
                    <div className="fintech-card overflow-hidden">

                        {/* Budget row */}
                        <button
                            onClick={() => toggle('budget')}
                            disabled={isBudgetChanging}
                            className="w-full flex items-center gap-4 px-5 py-4 text-left transition-colors active:bg-black/5 dark:active:bg-white/5 disabled:opacity-60"
                        >
                            <div className="w-9 h-9 rounded-[11px] flex items-center justify-center flex-shrink-0" style={iconBoxStyle}>
                                {currentBudget ? (
                                    <SelectionAvatar kind="budget" selectionId={currentBudget.id} size={36} />
                                ) : <Wallet size={15} style={accentTextStyle} aria-hidden="true" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[9px] font-black uppercase tracking-[0.18em] text-gray-400 mb-0.5">Bütçe</div>
                                <div className="text-[16px] font-bold tracking-tight text-gray-900 dark:text-white truncate">
                                    {isBudgetChanging ? 'Yükleniyor…' : currentBudget?.name ?? 'Seçiniz'}
                                </div>
                            </div>
                            <ChevronRight
                                size={16}
                                className={`flex-shrink-0 transition-transform ${openSelector === 'budget' ? 'rotate-90' : 'text-gray-300'}`}
                                style={openSelector === 'budget' ? chevronActiveStyle : undefined}
                            />
                        </button>
                        {openSelector === 'budget' && (
                            <div className="px-4 pb-4 space-y-1.5 animate-spring-in" role="listbox" aria-label="Bütçe seçin">
                                {budgetOptions.map(opt => (
                                    <button
                                        key={opt.id}
                                        role="option"
                                        aria-selected={selectedBudget === opt.id}
                                        onClick={() => handleBudgetChange(opt.id)}
                                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all text-left ${
                                            selectedBudget === opt.id ? '' : 'bg-black/5 dark:bg-white/5 text-gray-900 dark:text-white'
                                        }`}
                                        style={selectedBudget === opt.id ? optionActiveStyle : undefined}
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <SelectionAvatar kind="budget" selectionId={opt.id} size={28} />
                                            <span className="text-sm font-black uppercase tracking-tight">{opt.label}</span>
                                        </div>
                                        {selectedBudget === opt.id && <Check size={15} className="shrink-0" aria-hidden="true" />}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="mx-5 h-px bg-black/[0.06] dark:bg-white/[0.06]" />

                        {/* Account row */}
                        <button
                            onClick={() => toggle('account')}
                            disabled={isBudgetChanging}
                            className="w-full flex items-center gap-4 px-5 py-4 text-left transition-colors active:bg-black/5 dark:active:bg-white/5 disabled:opacity-60"
                        >
                            <div className="w-9 h-9 rounded-[11px] flex items-center justify-center flex-shrink-0" style={iconBoxStyle}>
                                <ListChecks size={15} style={accentTextStyle} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[9px] font-black uppercase tracking-[0.18em] text-gray-400 mb-0.5">Hesap</div>
                                <div className="text-[16px] font-bold tracking-tight text-gray-900 dark:text-white truncate">
                                    {isBudgetChanging ? 'Yükleniyor…' : currentAccount}
                                </div>
                            </div>
                            <ChevronRight
                                size={16}
                                className={`flex-shrink-0 transition-transform ${openSelector === 'account' ? 'rotate-90' : 'text-gray-300'}`}
                                style={openSelector === 'account' ? chevronActiveStyle : undefined}
                            />
                        </button>
                        {openSelector === 'account' && (
                            <div className="px-4 pb-4 space-y-1.5 animate-spring-in" role="listbox" aria-label="Hesap seçin">
                                {accountOptions.map(opt => (
                                    <button
                                        key={opt.id}
                                        role="option"
                                        aria-selected={selectedAccount === opt.id}
                                        onClick={() => { onAccountChange(opt.id); setOpenSelector(null); }}
                                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all text-left ${
                                            selectedAccount === opt.id ? '' : 'bg-black/5 dark:bg-white/5 text-gray-900 dark:text-white'
                                        }`}
                                        style={selectedAccount === opt.id ? optionActiveStyle : undefined}
                                    >
                                        <div>
                                            <div className="text-sm font-black uppercase tracking-tight">{opt.label}</div>
                                            {opt.sublabel && (
                                                <div className={`text-xs font-bold mt-0.5 font-financial ${selectedAccount === opt.id ? 'opacity-75' : 'text-gray-400'}`}>
                                                    {opt.sublabel}
                                                </div>
                                            )}
                                        </div>
                                        {selectedAccount === opt.id && <Check size={15} />}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="mx-5 h-px bg-black/[0.06] dark:bg-white/[0.06]" />

                        {/* Flag / User row */}
                        <button
                            onClick={() => toggle('flag')}
                            className="w-full flex items-center gap-4 px-5 py-4 text-left transition-colors active:bg-black/5 dark:active:bg-white/5"
                        >
                            <div className="w-9 h-9 rounded-[11px] flex items-center justify-center flex-shrink-0" style={iconBoxStyle}>
                                {currentFlag ? (
                                    <SelectionAvatar kind="profile" selectionId={currentFlag.value} size={36} />
                                ) : <Users size={15} style={accentTextStyle} aria-hidden="true" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[9px] font-black uppercase tracking-[0.18em] text-gray-400 mb-0.5">Kullanıcı</div>
                                <div className="text-[16px] font-bold tracking-tight text-gray-900 dark:text-white truncate">
                                    {currentFlagDisplay}
                                </div>
                            </div>
                            <ChevronRight
                                size={16}
                                className={`flex-shrink-0 transition-transform ${openSelector === 'flag' ? 'rotate-90' : 'text-gray-300'}`}
                                style={openSelector === 'flag' ? chevronActiveStyle : undefined}
                            />
                        </button>
                        {openSelector === 'flag' && (
                            <div className="px-4 pb-4 space-y-1.5 animate-spring-in" role="listbox" aria-label="Kullanıcı seçin">
                                {flagOptions.map(opt => (
                                    <button
                                        key={opt.id}
                                        role="option"
                                        aria-selected={selectedFlag === opt.id}
                                        onClick={() => { onFlagChange(opt.id); setOpenSelector(null); }}
                                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all text-left ${
                                            selectedFlag === opt.id ? '' : 'bg-black/5 dark:bg-white/5 text-gray-900 dark:text-white'
                                        }`}
                                        style={selectedFlag === opt.id ? optionActiveStyle : undefined}
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <SelectionAvatar kind="profile" selectionId={opt.id} size={28} />
                                            <span className="text-sm font-black uppercase tracking-tight">{opt.label}</span>
                                        </div>
                                        {selectedFlag === opt.id && <Check size={15} className="shrink-0" aria-hidden="true" />}
                                    </button>
                                ))}
                            </div>
                        )}

                    </div>

                    {/* Error */}
                    {error && (
                        <div role="alert" className="mt-4 flex items-center gap-3 text-[13px] font-semibold p-4 rounded-2xl" style={{ color: 'var(--ledger-neg)', background: 'color-mix(in srgb, var(--ledger-neg) 9%, transparent)' }}>
                            <AlertCircle size={16} className="flex-shrink-0" /><span>{error}</span>
                        </div>
                    )}

                    {/* CTA */}
                    <div className="mt-4 pb-safe">
                        <button
                            onClick={onGenerate}
                            disabled={isLoading}
                            className="w-full h-[58px] rounded-[20px] font-black text-[15px] flex items-center justify-center transition-all active:scale-[0.97] uppercase tracking-wide"
                            style={ctaStyle}
                        >
                            {isLoading ? <Loader size={22} /> : 'Harcamaları Göster'}
                        </button>
                        <p className="label-caps text-center mt-4 opacity-40" style={{ color: 'var(--ledger-ink-3)' }}>
                            YNAB bulut senkronu aktif
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
};
export default ReportConfig;
