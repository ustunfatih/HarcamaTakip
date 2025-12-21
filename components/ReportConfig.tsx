import React from 'react';
import { Loader2, AlertCircle, Wallet, ListChecks, ArrowLeft, Users, ShieldCheck, LogOut } from 'lucide-react';
import HapticButton from './HapticButton';
import { ListSelector } from './ListSelector';
import { YNABBudgetSummary, YNABAccount } from '../types';
import { formatCurrency } from '../utils';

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
    requireBiometric: boolean; onRequireBiometricChange: (enabled: boolean) => void; biometricSupported: boolean;
    onDisconnect: () => void; isDisconnecting: boolean;
}

export const ReportConfig: React.FC<ReportConfigProps> = ({
    selectedBudget, onBudgetChange, budgets,
    selectedAccount, onAccountChange, accounts,
    selectedFlag, onFlagChange, flags,
    onGenerate, isLoading, error,
    requireBiometric, onRequireBiometricChange, biometricSupported,
    onDisconnect, isDisconnecting
}) => {
    const budgetOptions = budgets.map(b => ({ id: b.id, label: b.name }));
    const accountOptions = [
        { id: 'all', label: 'TÜM HESAPLAR' },
        ...accounts.map(a => ({ id: a.id, label: a.name, sublabel: formatCurrency(a.balance / 1000) }))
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

    return (
        <div className="min-h-screen flex flex-col p-6 max-w-md mx-auto animate-spring-in bg-[#F5F5F7] dark:bg-black">
            <div className="flex-1 pt-12 space-y-12">
                <header>
                    <HapticButton className="w-10 h-10 bg-black/5 dark:bg-white/10 rounded-full flex items-center justify-center mb-10"><ArrowLeft size={18} /></HapticButton>
                    <h1 className="text-4xl font-black tracking-tighter mb-2 text-[#191919] dark:text-white uppercase">AYARLAR</h1>
                    <p className="text-gray-400 font-bold text-sm tracking-tight leading-relaxed">Analiz için bütçe, hesap ve kullanıcı seçimi yapın.</p>
                </header>

                <div className="space-y-6">
                    <ListSelector
                        label="BÜTÇE"
                        value={selectedBudget}
                        displayValue={currentBudget}
                        options={budgetOptions}
                        onChange={onBudgetChange}
                        icon={<Wallet size={14} />}
                    />

                    <ListSelector
                        label="HESAP"
                        value={selectedAccount}
                        displayValue={currentAccount}
                        options={accountOptions}
                        onChange={onAccountChange}
                        icon={<ListChecks size={14} />}
                    />

                    <ListSelector
                        label="KULLANICI"
                        value={selectedFlag}
                        displayValue={currentFlagDisplay}
                        options={flagOptions}
                        onChange={onFlagChange}
                        icon={<Users size={14} />}
                    />

                    <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 shadow-sm space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-200 flex items-center justify-center">
                                <ShieldCheck size={18} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">GÜVENLİK</p>
                                <p className="text-lg font-black text-[#191919] dark:text-white">Face ID / Touch ID / Şifre</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                                    {biometricSupported
                                        ? 'Cihaz doğrulaması ile raporların ve token\'ın kilidini açın.'
                                        : 'Bu cihaz biyometrik doğrulama sunmuyor. Veri yine de cihazınızda güvenle tutulur.'}
                                </p>
                            </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => onRequireBiometricChange(!requireBiometric)}
                            disabled={!biometricSupported}
                            role="switch"
                            aria-checked={requireBiometric}
                            className={`w-full h-12 rounded-full flex items-center justify-between px-4 font-black text-sm tracking-wide transition-all border ${
                                requireBiometric
                                    ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-500/20'
                                    : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-300 border-black/5 dark:border-white/5'
                            } ${!biometricSupported ? 'opacity-60 cursor-not-allowed' : 'active:scale-95'}`}
                        >
                            <span>{requireBiometric ? 'ZORUNLU' : 'PASİF'}</span>
                            <span className={`w-5 h-5 rounded-full transition-all ${requireBiometric ? 'bg-white' : 'bg-gray-400 dark:bg-gray-500'}`} />
                        </button>
                    </div>

                    <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 shadow-sm space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-200 flex items-center justify-center">
                                <LogOut size={18} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">HESAP</p>
                                <p className="text-lg font-black text-[#191919] dark:text-white">Bağlantıyı Kes</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                                    Token, biyometrik kilit ve yerel önbellek temizlenerek bağlantı sıfırlanır.
                                </p>
                            </div>
                        </div>

                        <HapticButton
                            type="button"
                            onClick={onDisconnect}
                            disabled={isDisconnecting || isLoading}
                            className={`w-full h-12 rounded-full font-black text-sm tracking-wide transition-all border active:scale-95 flex items-center justify-center gap-2 ${
                                isDisconnecting || isLoading
                                    ? 'bg-gray-100 dark:bg-zinc-800 text-gray-500 border-black/5 dark:border-white/5'
                                    : 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-200 border-red-100 dark:border-red-500/30 shadow-sm'
                            }`}
                        >
                            {isDisconnecting ? <Loader2 className="animate-spin" size={16} /> : <LogOut size={16} />}
                            {isDisconnecting ? 'Çıkış yapılıyor...' : 'YNAB bağlantısını kaldır'}
                        </HapticButton>
                    </div>
                </div>

                {error && (
                    <div className="flex items-center gap-3 text-red-500 text-xs font-black bg-red-50 dark:bg-red-500/10 p-5 rounded-2xl border border-red-100 dark:border-red-500/20">
                        <AlertCircle size={18} /> <span>{error.toUpperCase()}</span>
                    </div>
                )}
            </div>

            <div className="pb-safe pt-8">
                <HapticButton
                    onClick={onGenerate}
                    disabled={isLoading}
                    className="w-full h-16 bg-blue-600 text-white rounded-full font-black text-lg transition-all flex justify-center items-center shadow-2xl shadow-blue-500/30 active:scale-95 group"
                >
                    {isLoading ? <Loader2 className="animate-spin" /> : 'ANALİZİ BAŞLAT'}
                </HapticButton>
                <p className="text-center text-[10px] text-gray-400 mt-4 uppercase font-black tracking-[0.2em] opacity-40">YNAB CLOUD SYNC ACTIVE</p>
            </div>
        </div>
    );
};
export default ReportConfig;
