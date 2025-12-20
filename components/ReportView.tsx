import React from 'react';
import { ArrowLeft, RefreshCw, Share2, Download, Moon, Sun, TrendingUp, PieChart, LayoutGrid, Clock, Beaker } from 'lucide-react';
import HapticButton from './HapticButton';
import { CategoryCard } from './CategoryCard';
import { PieChartSection } from './PieChartSection';
import { MonthComparisonChart } from './MonthComparisonChart';
import { CollapsibleSection } from './CollapsibleSection';
import { AnimatedCounter } from './AnimatedCounter';
import { QuickStatsCards } from './QuickStatsCards';
import { DayOfWeekChart } from './DayOfWeekChart';
import { GelecekTab } from './GelecekTab';
import { DeneyselTab } from './DeneyselTab';
import { SegmentedControl } from './SegmentedControl';
import { ReportData } from '../types';
import { formatDateRange } from '../utils';
import { SkeletonReport } from './Skeleton';

interface ReportViewProps {
    reportData: ReportData | null; isLoading: boolean; error: string | null; isSharedView: boolean; copySuccess: boolean;
    handleShare: () => void; handleDownload: () => void; handleRefresh: () => void; isRefreshing: boolean;
    pullDistance: number; handleTouchStart: (e: React.TouchEvent) => void; handleTouchMove: (e: React.TouchEvent) => void; handleTouchEnd: () => void;
    isScrolled: boolean; setStep: (step: number) => void; selectedFlag: string; handleFlagChange: (flag: string) => void;
    activeTab: 'ana' | 'deneysel' | 'gelecek'; setActiveTab: (tab: 'ana' | 'deneysel' | 'gelecek') => void;
    selectedDatePreset: string; handleDatePreset: (preset: any) => void; showCustomDateInput: boolean;
    startDate: string; endDate: string; setStartDate: (date: string) => void; setEndDate: (date: string) => void;
    onGenerateReport: () => void; toggleTheme: () => void; theme: 'light' | 'dark';
    token: string; selectedBudget: string; selectedAccount: string;
    FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
}

export const ReportView: React.FC<ReportViewProps> = (props) => {
    const { reportData, isLoading, error, isSharedView, handleShare, handleDownload, handleRefresh, isRefreshing, handleTouchStart, handleTouchMove, handleTouchEnd, isScrolled, setStep, selectedFlag, handleFlagChange, activeTab, setActiveTab, selectedDatePreset, handleDatePreset, toggleTheme, theme, token, selectedBudget, selectedAccount, FLAGS } = props;

    if (isLoading || !reportData) return <div className="min-h-screen flex flex-col items-center pb-32"><div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl" /><SkeletonReport /></div>;

    const dateOptions = [
        { id: 'thisMonth', label: 'BU AY' },
        { id: 'prevMonth', label: 'GEÇEN AY' },
        { id: 'thisYear', label: 'BU YIL' },
        { id: 'lastYear', label: 'SON 1 YIL' },
        { id: 'custom', label: 'ÖZEL' }
    ];

    return (
        <div className="min-h-screen pb-32" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
            <div className={`w-full px-4 transition-all duration-300 z-40 ${isScrolled ? 'fixed top-0 bg-white/90 dark:bg-black/90 backdrop-blur-xl border-b border-black/5 pt-safe pb-2' : 'pt-safe'}`}>
                <div className="max-w-xl mx-auto">
                    <div className="flex justify-between items-center py-2">
                        {!isSharedView ? (
                            <HapticButton onClick={() => setStep(2)} className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full group active:scale-90 transition-transform"><ArrowLeft size={18} /></HapticButton>
                        ) : <div className="w-10" />}

                        {isScrolled && (
                            <div className="flex flex-col items-center">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-0.5">TOPLAM</span>
                                <div className="text-lg font-black tracking-tighter"><AnimatedCounter value={reportData.totalSpent} format="currency" /></div>
                            </div>
                        )}

                        <HapticButton onClick={toggleTheme} className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full group active:scale-90 transition-transform">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</HapticButton>
                    </div>

                    {!isScrolled && (
                        <div className="py-8 flex flex-col items-center animate-spring-in">
                            <span className="text-gray-400 text-[11px] font-black mb-1 uppercase tracking-[0.2em]">HARCAMA ANALİZİ</span>
                            <div className="text-6xl font-black tracking-tighter mb-10 text-[#191919] dark:text-white"><AnimatedCounter value={reportData.totalSpent} format="currency" /></div>
                            <div className="flex gap-8">
                                {!isSharedView && (
                                    <div className="flex flex-col items-center gap-2">
                                        <HapticButton onClick={handleRefresh} disabled={isRefreshing} className="w-12 h-12 flex items-center justify-center bg-blue-600 rounded-full text-white shadow-xl shadow-blue-500/25 active:scale-90 transition-transform">
                                            <RefreshCw size={20} className={isRefreshing ? 'animate-spin' : ''} />
                                        </HapticButton>
                                        <span className="text-[10px] font-black text-gray-400 tracking-widest">YENİLE</span>
                                    </div>
                                )}
                                <div className="flex flex-col items-center gap-2">
                                    <HapticButton onClick={handleShare} className="w-12 h-12 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full active:scale-90 transition-transform"><Share2 size={20} /></HapticButton>
                                    <span className="text-[10px] font-black text-gray-400 tracking-widest">PAYLAŞ</span>
                                </div>
                                <div className="flex flex-col items-center gap-2">
                                    <HapticButton onClick={handleDownload} className="w-12 h-12 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full active:scale-90 transition-transform"><Download size={20} /></HapticButton>
                                    <span className="text-[10px] font-black text-gray-400 tracking-widest">KAYDET</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <main className="max-w-xl mx-auto px-4 mt-6 space-y-8">
                {!isSharedView && (
                    <div className={`space-y-6 ${isScrolled ? 'pt-16' : ''}`}>
                        <div className="flex justify-center gap-4 overflow-x-auto no-scrollbar py-1">
                            {FLAGS.map((f) => (
                                <button
                                    key={f.value}
                                    onClick={() => handleFlagChange(f.value)}
                                    className="flex flex-col items-center gap-1.5 group outline-none"
                                >
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all duration-300 ${selectedFlag === f.value ? 'bg-blue-600 shadow-lg shadow-blue-500/30 scale-110' : 'bg-black/5 dark:bg-white/5 opacity-40 grayscale group-hover:opacity-100 group-hover:grayscale-0'}`}>
                                        {f.icon}
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-widest transition-colors ${selectedFlag === f.value ? 'text-blue-600' : 'text-gray-400'}`}>
                                        {f.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <SegmentedControl options={dateOptions} selectedId={selectedDatePreset} onChange={handleDatePreset} />
                    </div>
                )}

                {activeTab === 'ana' && (
                    <div className="space-y-10 animate-spring-in">
                        <section>
                            <div className="flex justify-between items-end px-1 mb-4">
                                <h2 className="text-xl font-black text-[#191919] dark:text-white tracking-tight uppercase">ÖZET</h2>
                                <span className="text-[10px] font-black text-gray-400 tracking-widest">{formatDateRange(reportData.startDate, reportData.endDate)}</span>
                            </div>
                            <div className="space-y-6">
                                <PieChartSection categories={reportData.categories} />
                                <QuickStatsCards reportData={reportData} />
                                <DayOfWeekChart reportData={reportData} />
                            </div>
                        </section>

                        <section className="space-y-4">
                            {reportData.comparisonData && (
                                <CollapsibleSection title="KARŞILAŞTIRMA" subtitle="Dönem analizi" icon={<TrendingUp size={14} />} storageKey="comp">
                                    <MonthComparisonChart data={reportData.comparisonData} config={reportData.comparisonConfig} type={reportData.comparisonType || 'daily'} />
                                </CollapsibleSection>
                            )}
                            <CollapsibleSection title="KATEGORİLER" subtitle={`${reportData.categories.length} kategori`} icon={<LayoutGrid size={14} />} storageKey="cats">
                                <div className="space-y-3">
                                    {reportData.categories.map((c: any, i: number) => <CategoryCard key={c.categoryId} category={c} colorIndex={i} />)}
                                </div>
                            </CollapsibleSection>
                        </section>
                    </div>
                )}

                {activeTab === 'gelecek' && !isSharedView && <GelecekTab token={token} budgetId={selectedBudget} selectedFlag={selectedFlag} accountId={selectedAccount} />}
                {activeTab === 'deneysel' && !isSharedView && <DeneyselTab reportData={reportData} personName={FLAGS.find(f => f.value === selectedFlag)?.label || 'Tümü'} />}
            </main>

            {!isSharedView && (
                <div className="fixed bottom-6 left-0 right-0 z-50 px-6">
                    <nav className="max-w-[320px] mx-auto bg-[#191919]/95 dark:bg-white/95 backdrop-blur-xl rounded-[28px] p-1.5 flex justify-between shadow-[0_20px_50px_rgba(0,0,0,0.3)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
                        {[
                            { id: 'ana', i: PieChart, l: 'Özet' },
                            { id: 'gelecek', i: Clock, l: 'Gelecek' },
                            { id: 'deneysel', i: Beaker, l: 'Analiz' }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => { setActiveTab(t.id as any); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`flex-1 flex flex-col items-center py-2.5 rounded-[22px] transition-all duration-300 ${activeTab === t.id ? 'bg-white/10 dark:bg-black/10 text-blue-500 scale-105 shadow-inner' : 'text-gray-500 hover:text-gray-300 hover:scale-105 active:scale-95'}`}
                            >
                                <t.i size={20} />
                                <span className="text-[9px] font-black mt-1 uppercase tracking-widest leading-none">{t.l}</span>
                            </button>
                        ))}
                    </nav>
                </div>
            )}
        </div>
    );
};
export default ReportView;
