import React from 'react';
import { ArrowLeft, Moon, Sun, TrendingUp, LayoutGrid, Clock, Beaker, Calendar, ArrowRight, PieChart, User, CalendarDays, X, Check } from 'lucide-react';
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
import { TransactionSearch } from './TransactionSearch';
import { useTransactionSearch } from '../hooks/useTransactionSearch';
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
    selectedBudget: string; selectedAccount: string;
    FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
}

export const ReportView: React.FC<ReportViewProps> = (props) => {
    const {
        reportData, isLoading, error, isSharedView, isScrolled, setStep,
        selectedFlag, handleFlagChange, activeTab, setActiveTab,
        selectedDatePreset, handleDatePreset, showCustomDateInput,
        startDate, endDate, setStartDate, setEndDate, onGenerateReport,
        toggleTheme, theme, FLAGS, selectedBudget, selectedAccount
    } = props;

    // Transaction search functionality
    const search = useTransactionSearch({ reportData });

    // Debug: Log isScrolled changes
    React.useEffect(() => {
        console.log('[HEADER DEBUG] isScrolled changed to:', isScrolled);
    }, [isScrolled]);

    // Handle clicking on a search result
    const handleSearchResultClick = (categoryId: string, transactionId: string) => {
        const categoryElement = document.getElementById(`category-${categoryId}`);
        if (categoryElement) {
            categoryElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            categoryElement.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
            setTimeout(() => {
                categoryElement.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2');
                categoryElement.click();
            }, 500);
        }
    };

    if (isLoading || !reportData) return <div className="min-h-screen flex flex-col items-center pb-32"><div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl" /><SkeletonReport /></div>;

    const dateOptions = [
        { id: 'thisMonth', label: 'Bu Ay', compact: 'BA' },
        { id: 'prevMonth', label: 'Geçen Ay', compact: 'GA' },
        { id: 'thisYear', label: 'Bu Yıl', compact: 'BY' },
        { id: 'lastYear', label: 'Son 1 Yıl', compact: '1Y' },
        { id: 'custom', label: 'Özel', compact: 'ÖZ' }
    ];

    return (
        <div className="min-h-screen pb-32 bg-[#F5F5F7] dark:bg-black transition-colors duration-700">
            {/* Custom Date Modal */}
            {showCustomDateInput && (
                <div className="fixed inset-0 z-[100] flex items-end justify-center">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
                        onClick={() => handleDatePreset('custom')}
                    />

                    {/* Modal Sheet */}
                    <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-t-[32px] p-6 pb-10 animate-slide-up shadow-2xl">
                        {/* Handle */}
                        <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6" />

                        {/* Title */}
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-black text-[#191919] dark:text-white">Özel Tarih Aralığı</h3>
                            <button
                                onClick={() => handleDatePreset('custom')}
                                className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-all active:scale-90"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Date Inputs */}
                        <div className="space-y-4">
                            {/* Start Date */}
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                                    Başlangıç Tarihi
                                </label>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-100 dark:bg-zinc-800 rounded-xl text-[#191919] dark:text-white font-bold text-base border-2 border-transparent focus:border-blue-500 focus:outline-none transition-all"
                                />
                            </div>

                            {/* End Date */}
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                                    Bitiş Tarihi
                                </label>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-100 dark:bg-zinc-800 rounded-xl text-[#191919] dark:text-white font-bold text-base border-2 border-transparent focus:border-blue-500 focus:outline-none transition-all"
                                />
                            </div>
                        </div>

                        {/* Apply Button */}
                        <button
                            onClick={() => {
                                handleDatePreset('custom'); // Close modal
                                onGenerateReport(); // Generate with new dates
                            }}
                            className="w-full mt-6 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-blue-500/30"
                        >
                            <Check size={18} />
                            Uygula
                        </button>
                    </div>
                </div>
            )}

            {/* Header Layer (Sticky with selectors) */}
            <header
                ref={(el) => {
                    if (el) {
                        console.log('[HEADER DEBUG] Header element:', {
                            position: window.getComputedStyle(el).position,
                            top: window.getComputedStyle(el).top,
                            zIndex: window.getComputedStyle(el).zIndex,
                            isScrolled
                        });
                    }
                }}
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    zIndex: 9999,
                    willChange: 'transform, background-color'
                }}
                className={`px-4 transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)]
                ${isScrolled
                        ? 'bg-white/95 dark:bg-black/95 backdrop-blur-2xl border-b border-black/5 dark:border-white/5 shadow-lg pt-safe pb-3'
                        : 'bg-transparent pt-safe'}`}
            >
                <div className="max-w-xl mx-auto">
                    {/* Navigation Row */}
                    <div className="flex justify-between items-center py-2 h-14">
                        {!isSharedView ? (
                            <HapticButton onClick={() => setStep(2)} className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full group transition-all duration-300 hover:scale-105 active:scale-95"><ArrowLeft size={18} /></HapticButton>
                        ) : <div className="w-10" />}

                        {/* Total Amount - Smooth transition */}
                        <div className={`flex-1 flex flex-col items-center transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] ${isScrolled ? 'translate-y-0 opacity-100 scale-100' : 'opacity-0 translate-y-4 scale-90'}`}>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-0.5">TOPLAM</span>
                            <div className="text-xl font-black tracking-tighter text-[#191919] dark:text-white">
                                <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                            </div>
                        </div>

                        <HapticButton onClick={toggleTheme} className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full group transition-all duration-300 hover:scale-105 active:scale-95">
                            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                        </HapticButton>
                    </div>

                    {/* Compact Selectors Row (Visible when scrolled) - Smooth transition */}
                    <div className={`flex items-center justify-between gap-2 overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] ${isScrolled && !isSharedView ? 'max-h-12 opacity-100 mt-1 mb-1' : 'max-h-0 opacity-0'}`}>
                        {/* Person Selector - Compact (emoji only) */}
                        <div className="flex items-center p-0.5 bg-black/5 dark:bg-white/5 rounded-full shrink-0 gap-0.5">
                            {FLAGS.map(f => (
                                <button
                                    key={f.value}
                                    onClick={() => handleFlagChange(f.value)}
                                    className={`w-7 h-7 flex items-center justify-center rounded-full text-sm transition-all duration-300 active:scale-90 ${selectedFlag === f.value ? 'bg-blue-500 shadow-md shadow-blue-500/30 scale-105' : 'opacity-40 grayscale'}`}
                                >
                                    {f.icon}
                                </button>
                            ))}
                        </div>

                        {/* Date Selector - Compact (abbreviations only) */}
                        <div className="flex items-center p-0.5 bg-black/5 dark:bg-white/5 rounded-full shrink-0 gap-0.5">
                            {dateOptions.map(opt => (
                                <button
                                    key={opt.id}
                                    onClick={() => handleDatePreset(opt.id)}
                                    className={`px-2 py-1 h-7 flex items-center justify-center rounded-full text-[9px] font-black uppercase transition-all duration-300 active:scale-95 ${selectedDatePreset === opt.id ? 'bg-white dark:bg-zinc-800 text-blue-600 shadow-sm' : 'text-gray-400'}`}
                                >
                                    {opt.compact}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-xl mx-auto px-4 pt-20 space-y-6">
                {/* Hero Section (Visible when not scrolled) - Smooth transition */}
                <div className={`pt-10 transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] origin-top ${isScrolled ? 'opacity-0 scale-95 max-h-0 overflow-hidden p-0' : 'pb-4 opacity-100 scale-100 max-h-[400px]'}`}>
                    {/* Total Amount - Large */}
                    <div className="flex flex-col items-center mb-8">
                        <span className="text-gray-400 text-[11px] font-black mb-1 uppercase tracking-[0.2em] opacity-60">TOPLAM HARCAMA</span>
                        <div className="text-6xl font-black tracking-tighter text-[#191919] dark:text-white">
                            <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                        </div>
                    </div>

                    {/* Full-size Selectors (Visible when not scrolled) */}
                    {!isSharedView && (
                        <div className="flex flex-col items-center gap-4">
                            {/* Person Selector - Full Size with Names */}
                            <div className="flex items-center p-1.5 bg-white/60 dark:bg-zinc-800/60 backdrop-blur-xl rounded-2xl border border-black/5 dark:border-white/10 shadow-sm gap-1">
                                {FLAGS.map(f => (
                                    <button
                                        key={f.value}
                                        onClick={() => handleFlagChange(f.value)}
                                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all duration-300 active:scale-95 ${selectedFlag === f.value ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5'}`}
                                    >
                                        <span className="text-lg">{f.icon}</span>
                                        <span className="text-[11px] font-black uppercase tracking-wide">{f.label}</span>
                                    </button>
                                ))}
                            </div>

                            {/* Date Selector - Full Size with Labels */}
                            <div className="flex items-center p-1 bg-white/60 dark:bg-zinc-800/60 backdrop-blur-xl rounded-2xl border border-black/5 dark:border-white/10 shadow-sm gap-1 flex-wrap justify-center">
                                {dateOptions.map(opt => (
                                    <button
                                        key={opt.id}
                                        onClick={() => handleDatePreset(opt.id)}
                                        className={`px-4 py-2.5 flex items-center justify-center rounded-xl text-[11px] font-black uppercase transition-all duration-300 active:scale-95 ${selectedDatePreset === opt.id ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'text-gray-500 hover:bg-black/5 dark:hover:bg-white/5'}`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {!isSharedView && (
                    <>
                        {/* Ana Tab - Keep mounted, toggle visibility */}
                        <div className={`space-y-4 transition-opacity duration-200 ${activeTab === 'ana' ? 'block' : 'hidden'}`}>
                            {/* Date Range Info */}
                            <section className="pt-2 space-y-6 animate-fade-in">
                                <div className="text-center">
                                    <span className="text-[10px] font-black text-gray-400 tracking-widest uppercase">{selectedDatePreset === 'custom' ? `${startDate} / ${endDate}` : formatDateRange(reportData.startDate, reportData.endDate)}</span>
                                </div>

                                {/* Transaction Search */}
                                <TransactionSearch
                                    query={search.query}
                                    onQueryChange={search.setQuery}
                                    activeFilters={search.activeFilters}
                                    onToggleFilter={search.toggleFilter}
                                    onClearFilters={search.clearFilters}
                                    results={search.results}
                                    resultCount={search.resultCount}
                                    categoryCount={search.categoryCount}
                                    hasActiveSearch={search.hasActiveSearch}
                                    onTransactionClick={handleSearchResultClick}
                                />

                                <div className="space-y-8">
                                    {/* 1. Quick Stats */}
                                    <QuickStatsCards reportData={reportData} />

                                    {/* 2. Weekly Distribution */}
                                    <DayOfWeekChart reportData={reportData} />

                                    {/* 3. Cumulative Comparison Chart */}
                                    {reportData.comparisonData && reportData.comparisonData.length > 0 && (
                                        <MonthComparisonChart
                                            data={reportData.comparisonData}
                                            config={reportData.comparisonConfig}
                                        />
                                    )}

                                    {/* 4. Pie Chart */}
                                    <PieChartSection
                                        categories={reportData.categories}
                                        onCategoryClick={(categoryName, categoryId) => {
                                            // Scroll to categories section and find the category card
                                            const categoryElement = document.getElementById(`category-${categoryId}`);
                                            if (categoryElement) {
                                                categoryElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                                // Trigger a visual highlight
                                                categoryElement.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
                                                setTimeout(() => {
                                                    categoryElement.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2');
                                                    // Click to expand
                                                    categoryElement.click();
                                                }, 500);
                                            }
                                        }}
                                    />

                                    {/* 5. Categories */}
                                    <section className="space-y-4" id="categories-section">
                                        <div className="flex items-center gap-2 px-1 mb-2 text-gray-400">
                                            <LayoutGrid size={14} />
                                            <span className="text-[10px] font-black uppercase tracking-widest">KATEGORİLER ({reportData.categories.length})</span>
                                        </div>
                                        <div className="space-y-2">
                                            {reportData.categories.map((c: any, i: number) => (
                                                <div key={c.categoryId} id={`category-${c.categoryId}`} className="transition-all duration-300">
                                                    <CategoryCard category={c} colorIndex={i} />
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                </div>
                            </section>
                        </div>

                        {/* Gelecek Tab - Keep mounted, toggle visibility */}
                        <div className={`transition-opacity duration-200 ${activeTab === 'gelecek' ? 'block' : 'hidden'} ${isScrolled ? 'pt-24' : ''}`}>
                            <GelecekTab budgetId={selectedBudget} selectedFlag={selectedFlag} accountId={selectedAccount} />
                        </div>

                        {/* Deneysel Tab - Keep mounted, toggle visibility */}
                        <div className={`transition-opacity duration-200 ${activeTab === 'deneysel' ? 'block' : 'hidden'} ${isScrolled ? 'pt-24' : ''}`}>
                            <DeneyselTab reportData={reportData} personName={FLAGS.find(f => f.value === selectedFlag)?.label || 'Tümü'} />
                        </div>
                    </>
                )}
            </main>

            {/* Footer Tab Bar - Liquid Glass with Morphing Indicator */}
            {!isSharedView && (
                <div className="fixed bottom-6 left-0 right-0 z-50 px-6">
                    <nav className="relative max-w-[340px] mx-auto bg-white/40 dark:bg-white/5 backdrop-blur-2xl rounded-[32px] p-1.5 flex justify-between shadow-2xl shadow-black/10 dark:shadow-black/40 border border-white/50 dark:border-white/10">
                        {/* Morphing Background Indicator */}
                        <div
                            className={`absolute top-1.5 bottom-1.5 w-[calc(33.333%-4px)] rounded-[26px] transition-all duration-300 ease-smooth ${
                                activeTab === 'ana' ? 'left-1.5 bg-gradient-to-br from-blue-500 to-blue-600 shadow-glow-ocean' :
                                activeTab === 'gelecek' ? 'left-[calc(33.333%+0.5px)] bg-gradient-to-br from-orange-500 to-orange-600 shadow-glow-coral' :
                                'left-[calc(66.666%+2px)] bg-gradient-to-br from-teal-500 to-teal-600 shadow-glow-sky'
                            }`}
                            style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}
                        />

                        {[
                            { id: 'ana', i: PieChart, l: 'Özet', color: 'text-blue-600 dark:text-blue-400' },
                            { id: 'gelecek', i: Clock, l: 'Gelecek', color: 'text-orange-600 dark:text-orange-400' },
                            { id: 'deneysel', i: Beaker, l: 'Analiz', color: 'text-teal-600 dark:text-teal-400' }
                        ].map(t => (
                            <button
                                key={t.id}
                                onClick={() => { setActiveTab(t.id as any); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`relative z-10 flex-1 flex flex-col items-center py-3 rounded-[26px] transition-all duration-200 ${
                                    activeTab === t.id
                                        ? 'text-white scale-105'
                                        : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 hover:scale-102'
                                }`}
                            >
                                <t.i
                                    size={20}
                                    className={`transition-all duration-200 ${activeTab === t.id ? 'scale-110' : ''}`}
                                    strokeWidth={activeTab === t.id ? 2.5 : 2}
                                />
                                <span className={`text-[10px] font-black mt-1 uppercase tracking-widest leading-none transition-all duration-200 ${activeTab === t.id ? 'font-extrabold' : ''}`}>
                                    {t.l}
                                </span>
                            </button>
                        ))}
                    </nav>
                </div>
            )}
        </div>
    );
};

export default ReportView;
