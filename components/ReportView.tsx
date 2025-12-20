import React from 'react';
import { ArrowLeft, Moon, Sun, TrendingUp, PieChart, LayoutGrid, Clock, Beaker, Calendar, ArrowRight } from 'lucide-react';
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
    const { reportData, isLoading, error, isSharedView, isScrolled, setStep, selectedFlag, handleFlagChange, activeTab, setActiveTab, selectedDatePreset, handleDatePreset, showCustomDateInput, startDate, endDate, setStartDate, setEndDate, onGenerateReport, toggleTheme, theme, FLAGS } = props;

    if (isLoading || !reportData) return <div className="min-h-screen flex flex-col items-center pb-32"><div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl" /><SkeletonReport /></div>;

    const dateOptions = [
        { id: 'thisMonth', label: 'BU AY' },
        { id: 'prevMonth', label: 'GEÇEN AY' },
        { id: 'thisYear', label: 'BU YIL' },
        { id: 'lastYear', label: 'SON 1 YIL' },
        { id: 'custom', label: 'ÖZEL' }
    ];

    const compactDateLabels: Record<string, string> = {
        'thisMonth': 'BA',
        'prevMonth': 'GA',
        'thisYear': 'BY',
        'lastYear': '1Y',
        'custom': 'ÖZ'
    };

    return (
        <div className="min-h-screen pb-32 bg-[#F5F5F7] dark:bg-black">
            {/* Header Layer (Floating above content - Liquid Glass) */}
            <header
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-spring px-4 
                ${isScrolled
                        ? 'bg-white/80 dark:bg-black/80 backdrop-blur-3xl border-b border-black/5 dark:border-white/5 shadow-sm pt-safe pb-3'
                        : 'pt-safe'}`}
            >
                <div className="max-w-xl mx-auto">
                    {/* Navigation Row - Always contains balance or hero title */}
                    <div className="flex justify-between items-center py-2 h-14">
                        {!isSharedView ? (
                            <HapticButton onClick={() => setStep(2)} className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full group transition-all"><ArrowLeft size={18} /></HapticButton>
                        ) : <div className="w-10" />}

                        <div className={`flex-1 flex flex-col items-center transition-all duration-300 ${isScrolled ? 'translate-y-0 opacity-100' : 'opacity-0 translate-y-2'}`}>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-0.5">TOPLAM</span>
                            <div className="text-xl font-black tracking-tighter text-[#191919] dark:text-white">
                                <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                            </div>
                        </div>

                        <HapticButton onClick={toggleTheme} className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full group transition-all">
                            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                        </HapticButton>
                    </div>

                    {/* Compact Selectors Row (Visible when scrolled) */}
                    {isScrolled && !isSharedView && (
                        <div className="flex items-center justify-between mt-2 animate-spring-in">
                            {/* Larger Compact Flags for touchability */}
                            <div className="flex p-1 bg-black/5 dark:bg-white/5 rounded-full shrink-0 gap-1.5">
                                {FLAGS.map(f => (
                                    <button
                                        key={f.value}
                                        onClick={() => handleFlagChange(f.value)}
                                        className={`w-8 h-8 flex items-center justify-center rounded-full text-lg transition-all active:scale-90
                                        ${selectedFlag === f.value ? 'bg-blue-600 shadow-md shadow-blue-500/20' : 'opacity-30 grayscale'}
                                        `}
                                    >
                                        {f.icon}
                                    </button>
                                ))}
                            </div>

                            {/* Larger Compact Dates for touchability */}
                            <div className="flex p-1 bg-black/5 dark:bg-white/5 rounded-full shrink-0 gap-1">
                                {dateOptions.map(opt => (
                                    <button
                                        key={opt.id}
                                        onClick={() => handleDatePreset(opt.id)}
                                        className={`px-3 py-1.5 rounded-full text-[10px] font-black transition-all active:scale-95
                                        ${selectedDatePreset === opt.id ? 'bg-white dark:bg-zinc-800 text-blue-600 shadow-sm' : 'text-gray-400 opacity-60'}
                                        `}
                                    >
                                        {compactDateLabels[opt.id]}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </header>

            {/* Content Layer (Standard backgrounds) */}
            <main className="max-w-xl mx-auto px-4 pt-20 space-y-6">
                {/* Hero Section */}
                <div className={`pt-10 transition-all duration-300 ${isScrolled ? 'opacity-0 h-0 p-0 overflow-hidden' : 'pb-4 opacity-100'}`}>
                    <div className="flex flex-col items-center">
                        <span className="text-gray-400 text-[11px] font-black mb-1 uppercase tracking-[0.2em] opacity-60">TOPLAM HARCAMA</span>
                        <div className="text-6xl font-black tracking-tighter text-[#191919] dark:text-white">
                            <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                        </div>
                    </div>
                </div>

                {!isSharedView && (activeTab === 'ana') && (
                    <div className="space-y-4">
                        {/* Flag Selector (Main) - Reduced spacing below Hero */}
                        <div className={`flex justify-center gap-5 transition-all duration-500 ${isScrolled ? 'opacity-0 scale-95 pointer-events-none h-0 p-0 overflow-hidden' : 'p-1 mb-2'}`}>
                            {FLAGS.map((f) => (
                                <button
                                    key={f.value}
                                    onClick={() => handleFlagChange(f.value)}
                                    className="flex flex-col items-center gap-2 group outline-none"
                                >
                                    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl transition-all duration-300 active:scale-90
                                    ${selectedFlag === f.value
                                            ? 'bg-blue-600 shadow-xl shadow-blue-500/40 scale-110 border-2 border-white dark:border-black'
                                            : 'bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 opacity-40 grayscale group-hover:opacity-100 group-hover:grayscale-0'}`}>
                                        {f.icon}
                                    </div>
                                    <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${selectedFlag === f.value ? 'text-blue-600' : 'text-gray-400'}`}>
                                        {f.label}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {/* Date Preset Selector (Main) */}
                        <div className={`transition-all duration-500 ${isScrolled ? 'opacity-0 scale-95 pointer-events-none h-0 p-0 overflow-hidden' : 'mb-4'}`}>
                            <SegmentedControl options={dateOptions} selectedId={selectedDatePreset} onChange={handleDatePreset} />
                        </div>

                        {/* Custom Date Inputs */}
                        {showCustomDateInput && !isScrolled && (
                            <div className="fintech-card p-6 space-y-4 bg-white dark:bg-zinc-900 animate-spring-in">
                                <div className="flex items-center gap-2 text-gray-400 font-black text-[10px] uppercase tracking-widest mb-2">
                                    <Calendar size={14} /> <span>ÖZEL TARİH ARALIĞI</span>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-tighter ml-1">BAŞLANGIÇ</label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            onChange={(e) => setStartDate(e.target.value)}
                                            className="w-full bg-black/5 dark:bg-white/5 border-none rounded-xl h-12 px-4 font-bold text-sm focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-tighter ml-1">BİTİŞ</label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            className="w-full bg-black/5 dark:bg-white/5 border-none rounded-xl h-12 px-4 font-bold text-sm focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                                <HapticButton
                                    onClick={onGenerateReport}
                                    className="w-full h-12 bg-[#191919] dark:bg-white text-white dark:text-[#191919] rounded-xl font-black text-xs uppercase tracking-widest flex gap-2 items-center justify-center mt-2 group"
                                >
                                    RAPORU GÜNCELLE <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                </HapticButton>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'ana' && (
                    <div className={`space-y-10 animate-spring-in transition-all duration-300 ${isScrolled ? 'pt-24' : ''}`}>
                        <section>
                            <div className="flex justify-between items-end px-1 mb-5">
                                <h2 className="text-[22px] font-black text-[#191919] dark:text-white tracking-tight uppercase">ÖZET</h2>
                                <span className="text-[10px] font-black text-gray-400 tracking-widest uppercase">
                                    {selectedDatePreset === 'custom' ? `${startDate} / ${endDate}` : formatDateRange(reportData.startDate, reportData.endDate)}
                                </span>
                            </div>
                            <div className="space-y-6">
                                <PieChartSection categories={reportData.categories} />
                                <QuickStatsCards reportData={reportData} />
                                <DayOfWeekChart reportData={reportData} />
                            </div>
                        </section>

                        <section className="space-y-4">
                            {reportData.comparisonData && (
                                <CollapsibleSection title="KARŞILAŞTIRMA" subtitle="Dönem bazlı derin analiz" icon={<TrendingUp size={14} />} storageKey="comp">
                                    <div className="fintech-card p-6 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10">
                                        <MonthComparisonChart data={reportData.comparisonData} config={reportData.comparisonConfig} type={reportData.comparisonType || 'daily'} />
                                    </div>
                                </CollapsibleSection>
                            )}
                            <CollapsibleSection title="KATEGORİLER" subtitle={`${reportData.categories.length} HARCAMA GRUBU`} icon={<LayoutGrid size={14} />} storageKey="cats">
                                <div className="space-y-4">
                                    {reportData.categories.map((c: any, i: number) => <CategoryCard key={c.categoryId} category={c} colorIndex={i} />)}
                                </div>
                            </CollapsibleSection>
                        </section>
                    </div>
                )}

                {activeTab === 'gelecek' && !isSharedView && (
                    <div className={isScrolled ? 'pt-24' : ''}>
                        <GelecekTab token={token} budgetId={selectedBudget} selectedFlag={selectedFlag} accountId={selectedAccount} />
                    </div>
                )}
                {activeTab === 'deneysel' && !isSharedView && (
                    <div className={isScrolled ? 'pt-24' : ''}>
                        <DeneyselTab reportData={reportData} personName={FLAGS.find(f => f.value === selectedFlag)?.label || 'Tümü'} />
                    </div>
                )}
            </main>

            {!isSharedView && (
                <div className="fixed bottom-6 left-0 right-0 z-50 px-6">
                    <nav className="max-w-[340px] mx-auto bg-[#191919]/95 dark:bg-[#1C1C1E]/95 backdrop-blur-2xl rounded-[32px] p-1.5 flex justify-between shadow-2xl border border-white/10">
                        {[
                            { id: 'ana', i: PieChart, l: 'Özet' },
                            { id: 'gelecek', i: Clock, l: 'Gelecek' },
                            { id: 'deneysel', i: Beaker, l: 'Analiz' }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => { setActiveTab(t.id as any); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`flex-1 flex flex-col items-center py-3 rounded-[26px] transition-all duration-300 ${activeTab === t.id ? 'bg-white/10 text-blue-500 scale-105 shadow-inner' : 'text-gray-500'}`}
                            >
                                <t.i size={20} />
                                <span className="text-[10px] font-black mt-1 uppercase tracking-widest leading-none">{t.l}</span>
                            </button>
                        ))}
                    </nav>
                </div>
            )}
        </div>
    );
};
export default ReportView;
