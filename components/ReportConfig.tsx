import React, { useEffect, useState } from 'react';
import { AlertCircle, Wallet, ListChecks, ArrowLeft, Users } from 'lucide-react';
import HapticButton from './HapticButton';
import { ListSelector } from './ListSelector';
import { YNABBudgetSummary, YNABAccount } from '../types';
import { formatCurrency } from '../utils';
import { Loader } from './ui';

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

export const ReportConfig: React.FC<ReportConfigProps> = ({
    selectedBudget, onBudgetChange, budgets,
    selectedAccount, onAccountChange, accounts,
    selectedFlag, onFlagChange, flags,
    onGenerate, isLoading, error
}) => {
    const [isBudgetChanging, setIsBudgetChanging] = useState(false);

    // Prefetch lazy chunks while user is on this config screen so report loads instantly
    useEffect(() => {
        void import('./ReportView');
        void import('./DeneyselTab');
        void import('./GelecekTab');
    }, []);

    const budgetOptions = budgets.map(b => ({ id: b.id, label: b.name }));
    const accountOptions = [
        { id: 'all', label: 'TÜM HESAPLAR' },
        ...accounts.map(a => ({ id: a.id, label: a.name, sublabel: <span className="font-financial">{formatCurrency(a.balance / 1000)}</span> }))
    ];
    const flagOptions = flags.map(f => ({
        id: f.value,
        label: f.label,
        sublabel: f.icon
    }));

    const currentBudget = budgets.find(b => b.id === selectedBudget)?.name || 'Seçiniz';
    const currentAccount = selectedAccount === 'all' ? 'Tüm Hesaplar' : accounts.find(a => a.id === selectedAccount)?.name || 'Seçiniz';
    const currentFlag = flags.find(f => f.value === selectedFlag);
    const currentFlagDisplay = currentFlag ? `${currentFlag.icon} ${currentFlag.label}` : 'Tümü';

    const handleBudgetChange = async (budgetId: string) => {
        setIsBudgetChanging(true);
        try {
            await onBudgetChange(budgetId);
        } catch (err) {
            console.error('Budget change error:', err);
        } finally {
            setIsBudgetChanging(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F5F5F7] dark:bg-black animate-spring-in">
            <div className="content-wrap py-6 md:py-8 xl:py-10">
                <div className="dashboard-config-grid pt-8 md:pt-10 xl:pt-12">
                    <div className="section-stack min-w-0">
                        <header className="max-w-2xl">
                            <HapticButton onClick={() => window.history.back()} aria-label="Geri" className="w-10 h-10 bg-black/5 dark:bg-white/10 rounded-full flex items-center justify-center mb-8 md:mb-10"><ArrowLeft size={18} /></HapticButton>
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 dark:bg-white/5 border border-black/5 dark:border-white/10 text-hig-caption2 font-black uppercase tracking-[0.2em] text-gray-400 mb-5">
                                <Wallet size={12} />
                                Finans Kokpiti
                            </div>
                            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tighter mb-3 text-[#191919] dark:text-white uppercase leading-none">
                                Analizi
                                <br />
                                Hazırlayın
                            </h1>
                            <p className="text-gray-500 dark:text-gray-400 font-bold text-sm md:text-base tracking-tight leading-relaxed max-w-xl">
                                Bütçe, hesap ve kullanıcı seçiminizi yapın. Telefonlarda akış tek kolon kalır, tablet ve masaüstünde ise ekran kontrol paneli gibi davranır.
                            </p>
                        </header>

                        <div className="section-stack-tight">
                            <ListSelector
                                label="BÜTÇE"
                                value={selectedBudget}
                                displayValue={isBudgetChanging ? 'Yükleniyor...' : currentBudget}
                                options={budgetOptions}
                                onChange={handleBudgetChange}
                                icon={<Wallet size={14} />}
                                disabled={isBudgetChanging}
                            />

                            <ListSelector
                                label="HESAP"
                                value={selectedAccount}
                                displayValue={isBudgetChanging ? 'Yükleniyor...' : currentAccount}
                                options={accountOptions}
                                onChange={onAccountChange}
                                icon={<ListChecks size={14} />}
                                disabled={isBudgetChanging}
                            />

                            <ListSelector
                                label="KULLANICI"
                                value={selectedFlag}
                                displayValue={currentFlagDisplay}
                                options={flagOptions}
                                onChange={onFlagChange}
                                icon={<Users size={14} />}
                            />
                        </div>

                        {error && (
                            <div role="alert" className="md:hidden flex items-center gap-3 text-red-500 text-xs font-black bg-red-50 dark:bg-red-500/10 p-5 rounded-2xl border border-red-100 dark:border-red-500/20">
                                <AlertCircle size={18} /> <span>{error.toUpperCase()}</span>
                            </div>
                        )}
                    </div>

                    <aside className="hidden md:grid dashboard-panel-stack dashboard-sticky md:pt-12 xl:pt-20">
                        <div className="fintech-card rounded-[28px] border border-white/60 bg-white/80 p-6 shadow-xl shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/70 dark:shadow-black/30">
                            <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400">Hazır görünüm</div>
                            <div className="mt-4 space-y-4">
                                <div className="rounded-[22px] bg-black/5 dark:bg-white/5 p-4">
                                    <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">Bütçe</div>
                                    <div className="mt-1 text-lg font-black text-[#191919] dark:text-white">{currentBudget}</div>
                                </div>
                                <div className="rounded-[22px] bg-black/5 dark:bg-white/5 p-4">
                                    <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">Hesap</div>
                                    <div className="mt-1 text-lg font-black text-[#191919] dark:text-white">{currentAccount}</div>
                                </div>
                                <div className="rounded-[22px] bg-black/5 dark:bg-white/5 p-4">
                                    <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">Kullanıcı</div>
                                    <div className="mt-1 text-lg font-black text-[#191919] dark:text-white">{currentFlagDisplay}</div>
                                </div>
                            </div>
                            <p className="mt-5 text-sm font-semibold leading-relaxed text-gray-500 dark:text-gray-400">
                                Bu panel seçimlerinizi sabit tutar, böylece ana form akışı büyük ekranlarda çok daha ferah hissedilir.
                            </p>
                        </div>

                        <div className="rounded-[28px] border border-black/5 bg-black/[0.03] p-5 dark:border-white/10 dark:bg-white/[0.04]">
                            <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400">Son adım</div>
                            <p className="mt-3 text-sm font-semibold leading-relaxed text-gray-600 dark:text-gray-300">
                                Rapor açıldığında mobilde akış korunur, tablet ve masaüstünde ise daha geniş bir dashboard düzeni etkinleşir.
                            </p>

                            {error && (
                                <div role="alert" className="mt-4 flex items-center gap-3 text-red-500 text-xs font-black bg-red-50 dark:bg-red-500/10 p-4 rounded-2xl border border-red-100 dark:border-red-500/20">
                                    <AlertCircle size={18} /> <span>{error.toUpperCase()}</span>
                                </div>
                            )}

                            <div className="pb-safe pt-6">
                                <HapticButton
                                    onClick={onGenerate}
                                    disabled={isLoading}
                                    className="w-full h-16 bg-blue-600 text-white rounded-[24px] font-black text-lg transition-all flex justify-center items-center shadow-2xl shadow-blue-500/30 active:scale-95 group"
                                >
                                    {isLoading ? <Loader size={24} /> : 'ANALİZİ BAŞLAT'}
                                </HapticButton>
                                <p className="text-center text-hig-caption2 text-gray-400 mt-4 uppercase font-black tracking-[0.2em] opacity-40">YNAB CLOUD SYNC ACTIVE</p>
                            </div>
                        </div>
                    </aside>
                </div>

                <div className="pb-safe pt-8 md:hidden">
                    <HapticButton
                        onClick={onGenerate}
                        disabled={isLoading}
                        className="w-full h-16 bg-blue-600 text-white rounded-full font-black text-lg transition-all flex justify-center items-center shadow-2xl shadow-blue-500/30 active:scale-95 group"
                    >
                        {isLoading ? <Loader size={24} /> : 'ANALİZİ BAŞLAT'}
                    </HapticButton>
                    <p className="text-center text-hig-caption2 text-gray-400 mt-4 uppercase font-black tracking-[0.2em] opacity-40">YNAB CLOUD SYNC ACTIVE</p>
                </div>
            </div>
        </div>
    );
};
export default ReportConfig;
