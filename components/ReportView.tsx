import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type PanInfo, type Variants } from 'framer-motion';
import { ArrowLeft, TrendingUp, LayoutGrid, Clock, Beaker, Calendar, ArrowRight, PieChart, User, CalendarDays, X, Check, RefreshCw, Sparkles, FileText } from 'lucide-react';
import HapticButton from './HapticButton';
import { CategoryCard } from './CategoryCard';
import { PieChartSection, PIE_COLORS } from './PieChartSection';
import { MonthComparisonChart } from './MonthComparisonChart';
import { AnimatedCounter } from './AnimatedCounter';
import { QuickStatsCards } from './QuickStatsCards';
import { DayOfWeekChart } from './DayOfWeekChart';
import { GroupBreakdownCard } from './GroupBreakdownCard';
import { SpendingTrendCard } from './SpendingTrendCard';
import { CashFlowSummaryCard } from './CashFlowSummaryCard';
import { SegmentedControl } from './SegmentedControl';
import { TransactionSearch } from './TransactionSearch';
import { useTransactionSearch } from '../hooks/useTransactionSearch';
import { ReportData } from '../types';
import { formatDateRange } from '../utils';
import { THEMES } from '../utils/themes';
import { SkeletonReport, SkeletonQuickStats, SkeletonPieChart, SkeletonChart, SkeletonCategoryList } from './Skeleton';
import { FinancialHealthCard } from './FinancialHealthCard';
import { InsightTicker } from './InsightTicker';
import { Aurora } from './ui/Aurora';
import { ThemePicker } from './ThemePicker';
import { Hamburger } from './ui/Hamburger';
import { Loader } from './ui';
import { LazyRender } from './ui/LazyRender';

interface ReportViewProps {
    reportData: ReportData | null; isLoading: boolean; isBackgroundRefreshing?: boolean; error: string | null; isSharedView: boolean; copySuccess: boolean;
    handleShare: () => void; handleDownload: () => void; handleRefresh: () => void; isRefreshing: boolean;
    pullDistance: number; handleTouchStart: (e: React.TouchEvent) => void; handleTouchMove: (e: React.TouchEvent) => void; handleTouchEnd: () => void;
    isScrolled: boolean; setStep: (step: number) => void; selectedFlag: string; handleFlagChange: (flag: string) => void;
    activeTab: 'ana' | 'deneysel' | 'gelecek' | 'yapayzeka'; setActiveTab: (tab: 'ana' | 'deneysel' | 'gelecek' | 'yapayzeka') => void;
    selectedDatePreset: string; handleDatePreset: (preset: any) => void; showCustomDateInput: boolean;
    startDate: string; endDate: string; setStartDate: (date: string) => void; setEndDate: (date: string) => void;
    onGenerateReport: () => void; toggleTheme: (themeId: string) => void; theme: string;
    selectedBudget: string; selectedAccount: string;
    FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
    onRulesChanged?: () => void;
}

const GelecekTab = lazy(() => import('./GelecekTab'));
const DeneyselTab = lazy(() => import('./DeneyselTab'));
const YapayZekaTab = lazy(() => import('./YapayZekaTab'));
const INITIAL_CATEGORY_BATCH = 24;
const CATEGORY_BATCH_SIZE = 20;
const REPORT_TABS = [
    { id: 'ana', Icon: PieChart, label: 'Özet', subtitle: 'Genel görünüm' },
    { id: 'gelecek', Icon: Clock, label: 'Gelecek', subtitle: 'Yaklaşan akış' },
    { id: 'deneysel', Icon: Beaker, label: 'Analiz', subtitle: 'Finansal lab' },
    { id: 'yapayzeka', Icon: Sparkles, label: 'Yapay Zeka', subtitle: 'AI içgörüler' },
] as const;

interface ReportSearchPanelProps {
    reportData: ReportData;
    disabled: boolean;
    onTransactionClick: (categoryId: string, transactionId: string) => void;
}

const ReportSearchPanel = React.memo<ReportSearchPanelProps>(({ reportData, disabled, onTransactionClick }) => {
    const search = useTransactionSearch({ reportData: disabled ? null : reportData });

    if (disabled) {
        return null;
    }

    return (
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
            onTransactionClick={onTransactionClick}
        />
    );
});

ReportSearchPanel.displayName = 'ReportSearchPanel';

export const ReportView: React.FC<ReportViewProps> = (props) => {
    const {
        reportData, isLoading, isBackgroundRefreshing, error, isSharedView, isScrolled, setStep,
        selectedFlag, handleFlagChange, activeTab, setActiveTab,
        selectedDatePreset, handleDatePreset, showCustomDateInput,
        startDate, endDate, setStartDate, setEndDate, onGenerateReport,
        handleRefresh, isRefreshing,
        toggleTheme, theme, FLAGS, selectedBudget, selectedAccount, onRulesChanged
    } = props;

    const [isTabPending, startTabTransition] = useTransition();
    const prefersReducedMotion = useReducedMotion();

    const TAB_ORDER: Array<'ana' | 'deneysel' | 'gelecek' | 'yapayzeka'> = ['ana', 'gelecek', 'deneysel', 'yapayzeka'];
    const handleTabSwipe = useCallback((_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        const { velocity, offset } = info;
        // Only act on predominantly horizontal swipes (not inside scrollable charts)
        if (Math.abs(offset.y) > Math.abs(offset.x) * 0.75) return;
        const isSwipe = Math.abs(velocity.x) > 250 || Math.abs(offset.x) > 80;
        if (!isSwipe) return;
        const current = TAB_ORDER.indexOf(activeTab);
        if (velocity.x < 0 && current < TAB_ORDER.length - 1) {
            // Swipe left → next tab
            if ('vibrate' in navigator) navigator.vibrate(10);
            startTabTransition(() => setActiveTab(TAB_ORDER[current + 1]));
        } else if (velocity.x > 0 && current > 0) {
            // Swipe right → previous tab
            if ('vibrate' in navigator) navigator.vibrate(10);
            startTabTransition(() => setActiveTab(TAB_ORDER[current - 1]));
        }
    }, [activeTab, setActiveTab, startTabTransition]);
    const [isLiteMode, setIsLiteMode] = useState(prefersReducedMotion);
    const isSummaryShare = Boolean(isSharedView && reportData?.sharedMode === 'summary');
    const [breakdownMode, setBreakdownMode] = useState<'category' | 'group'>('category');
    const [visibleCategoryCount, setVisibleCategoryCount] = useState(INITIAL_CATEGORY_BATCH);
    const [isCompactMenuOpen, setIsCompactMenuOpen] = useState(true);
    const { scrollYProgress, scrollY } = useScroll();
    const heroY = useTransform(scrollY, [0, 180], [0, -18]);
    const heroOpacity = useTransform(scrollY, [0, 180], [1, 0.6]);
    const backgroundY = useTransform(scrollY, [0, 600], [0, -40]);
    const backgroundOpacity = useTransform(scrollY, [0, 600], [1, 0.7]);
    const headerGlowOpacity = useTransform(scrollY, [0, 240], [0, 0.35]);
    const progressScale = isLiteMode ? 0 : scrollYProgress;

    useEffect(() => {
        if (typeof window === 'undefined') {
            setIsLiteMode(prefersReducedMotion);
            return;
        }

        const nav = window.navigator as Navigator & {
            connection?: { saveData?: boolean };
            deviceMemory?: number;
        };

        const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
        const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
        const saveData = Boolean(nav.connection?.saveData);

        setIsLiteMode(prefersReducedMotion || lowCpu || lowMemory || saveData);
    }, [prefersReducedMotion]);

    const groupBreakdown = useMemo(() => {
        const budgetCategories = reportData?.budgetOverview?.categories || [];
        if (budgetCategories.length === 0) return [];

        const grouped = new Map<string, number>();
        budgetCategories.forEach((category) => {
            const spent = Math.abs(category.activity || 0);
            if (spent <= 0) return;
            grouped.set(category.groupName, (grouped.get(category.groupName) || 0) + spent);
        });

        const total = Array.from(grouped.values()).reduce((sum, value) => sum + value, 0) || 1;
        return Array.from(grouped.entries())
            .map(([name, amount]) => ({
                name,
                amount,
                percentage: (amount / total) * 100,
            }))
            .sort((a, b) => b.amount - a.amount);
    }, [reportData?.budgetOverview]);

    const breakdownModeSafe = groupBreakdown.length > 0 ? breakdownMode : 'category';
    const groupAsCategories = useMemo(() => (
        groupBreakdown.map((group, index) => ({
            categoryId: `group-${index}`,
            categoryName: group.name,
            totalAmount: group.amount,
            transactions: [],
            color: PIE_COLORS[index % PIE_COLORS.length],
        }))
    ), [groupBreakdown]);
    const visibleCategories = useMemo(
        () => reportData?.categories?.slice(0, visibleCategoryCount) ?? [],
        [reportData?.categories, visibleCategoryCount]
    );

    useEffect(() => {
        if (breakdownModeSafe === 'category') {
            setVisibleCategoryCount(INITIAL_CATEGORY_BATCH);
        }
    }, [breakdownModeSafe, reportData?.categories?.length]);

    // Handle clicking on a search result
    const handleSearchResultClick = useCallback((categoryId: string, transactionId: string) => {
        const scrollToCategory = () => {
            const categoryElement = document.getElementById(`category-${categoryId}`);
            if (!categoryElement) return false;
            categoryElement.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'center' });
            categoryElement.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
            setTimeout(() => {
                categoryElement.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2');
                categoryElement.click();
            }, 500);
            return true;
        };

        if (scrollToCategory()) return;

        const indexInList = reportData?.categories?.findIndex((category) => category.categoryId === categoryId) ?? -1;
        if (indexInList >= 0) {
            setVisibleCategoryCount((prev) => Math.max(prev, indexInList + 1));
            window.setTimeout(() => {
                scrollToCategory();
            }, 60);
        }
    }, [isLiteMode, reportData?.categories]);
    const activeTheme = THEMES[theme] || THEMES.light;
    const heroGradient = activeTheme.heroGradient;

    if (isLoading || !reportData) return (
        <div className="min-h-screen flex flex-col items-center pb-32">
            {/* Sticky header placeholder */}
            <div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl" />
            {/* Progressive per-section skeletons — shows structure before data arrives */}
            <div className="w-full max-w-xl px-4 space-y-4 mt-6 animate-fade-in">
                {/* Hero placeholder */}
                <div className="flex flex-col items-center py-6 gap-3">
                    <div className="h-3 w-24 rounded-full bg-gray-200 dark:bg-zinc-700 animate-pulse" />
                    <div className="h-14 w-56 rounded-xl bg-gray-200 dark:bg-zinc-700 animate-pulse" />
                    <div className="flex gap-8 mt-2">
                        {[0,1,2].map(i => <div key={i} className="w-12 h-12 rounded-full bg-gray-200 dark:bg-zinc-700 animate-pulse" />)}
                    </div>
                </div>
                <SkeletonQuickStats />
                <SkeletonChart />
                <SkeletonPieChart />
                <SkeletonCategoryList count={5} />
            </div>
        </div>
    );

    const dateOptions = [
        { id: 'thisMonth', label: 'Bu Ay', compact: 'BA' },
        { id: 'prevMonth', label: 'Geçen Ay', compact: 'GA' },
        { id: 'thisYear', label: 'Bu Yıl', compact: 'BY' },
        { id: 'lastYear', label: 'Son 1 Yıl', compact: '1Y' },
        { id: 'custom', label: 'Özel', compact: 'ÖZ' }
    ];
    const activeTabMeta = REPORT_TABS.find((item) => item.id === activeTab) ?? REPORT_TABS[0];
    const selectedFlagMeta = FLAGS.find((f) => f.value === selectedFlag);

    const stackVariants: Variants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: isLiteMode
                ? { duration: 0 }
                : { staggerChildren: 0.08, delayChildren: 0.05 }
        }
    };

    const itemVariants: Variants = {
        hidden: { opacity: 0, y: 12 },
        show: isLiteMode
            ? { opacity: 1, y: 0, transition: { duration: 0 } }
            : { opacity: 1, y: 0, transition: { duration: 0.2, ease: 'easeOut' as const } }
    };

    const tabVariants: Variants = {
        active: { opacity: 1, y: 0 },
        inactive: { opacity: 0, y: isLiteMode ? 0 : 10 }
    };

    return (
        <div className="relative min-h-screen pb-32 bg-transparent transition-colors duration-700">
            {!isLiteMode && (
                <motion.div className="fixed inset-0 z-0" style={{ y: backgroundY, opacity: backgroundOpacity }}>
                    <Aurora />
                </motion.div>
            )}
            {/* Custom Date Modal */}
            <AnimatePresence>
                {showCustomDateInput && (
                    <motion.div
                        className="fixed inset-0 z-[100] flex items-end justify-center"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        {/* Backdrop */}
                        <motion.div
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                            onClick={() => handleDatePreset('custom')}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: isLiteMode ? 0 : 0.2 }}
                        />

                        {/* Modal Sheet */}
                        <motion.div
                            className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-t-[32px] p-6 pb-10 shadow-2xl"
                            initial={{ y: 30, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 40, opacity: 0 }}
                            transition={isLiteMode ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
                        >
                        {/* Handle */}
                        <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6" />

                        {/* Title */}
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-xl font-black text-[#191919] dark:text-white">Özel Tarih Aralığı</h3>
                            <button
                                onClick={() => handleDatePreset('custom')}
                                aria-label="Özel tarih aralığını kapat"
                                className="w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-all active:scale-90"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Date Inputs */}
                        <div className="space-y-4">
                            {/* Start Date */}
                            <div>
                                <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-2">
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
                                <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-2">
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
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header Layer (Floating above content - Liquid Glass) */}
            <header
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-spring pt-safe
                ${isScrolled
                        ? 'pb-2 bg-white/85 dark:bg-black/70 backdrop-blur-3xl border-b border-black/5 dark:border-white/5 shadow-sm'
                        : ''}`}
            >
                {!isLiteMode && (
                    <motion.div
                        className="absolute inset-0 pointer-events-none"
                        style={{ opacity: headerGlowOpacity }}
                    >
                        <div
                            className="absolute inset-0"
                            style={{
                                background: 'radial-gradient(circle at 50% -40%, rgba(47, 107, 255, 0.55), transparent 65%)'
                            }}
                        />
                    </motion.div>
                )}
                <motion.div
                    className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[color:var(--neo-blue)] via-[color:var(--neo-cyan)] to-[color:var(--neo-magenta)] origin-left"
                    style={{ scaleX: progressScale }}
                />
                <div className="content-wrap">
                    {/* Navigation Row */}
                    <div className="flex justify-between items-center py-2 h-12 gap-2">
                        {!isSharedView ? (
                            <div className="flex items-center gap-1.5">
                                <HapticButton onClick={() => setStep(2)} aria-label="Geri" className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full transition-all"><ArrowLeft size={18} /></HapticButton>
                                <HapticButton
                                    onClick={handleRefresh}
                                    aria-label="Raporu yenile"
                                    disabled={isRefreshing || isLoading}
                                    className="w-10 h-10 flex items-center justify-center bg-black/5 dark:bg-white/10 rounded-full transition-all disabled:opacity-40"
                                >
                                    <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                                </HapticButton>
                                {selectedFlag && selectedFlag !== '' && (
                                    <HapticButton
                                        onClick={() => window.open(`/api/reports/preview?flag=${encodeURIComponent(selectedFlag)}`, '_blank')}
                                        aria-label="Haftalık rapor oluştur"
                                        className="w-10 h-10 flex items-center justify-center bg-blue-500/10 dark:bg-blue-400/15 text-blue-600 dark:text-blue-400 rounded-full transition-all"
                                    >
                                        <FileText size={16} />
                                    </HapticButton>
                                )}
                            </div>
                        ) : <div className="w-10" />}

                        {isScrolled && (
                            <div className="flex-1 flex items-center justify-center px-4 animate-spring-in">
                                <div className="text-xl font-black tracking-tighter text-[#191919] dark:text-white font-display">
                                    <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                                </div>
                            </div>
                        )}

                        <div className="flex items-center gap-2">
                            <div className="xl:hidden">
                                <ThemePicker currentTheme={theme} onThemeChange={toggleTheme} />
                            </div>
                            {!isSharedView && isScrolled && (
                                <Hamburger
                                    open={isCompactMenuOpen}
                                    onToggle={() => setIsCompactMenuOpen((prev) => !prev)}
                                    label="Hızlı filtre menüsünü aç/kapat"
                                    className="xl:hidden"
                                />
                            )}
                        </div>
                    </div>

                    {/* Compact Selectors (Sticky Version) */}
                    {isScrolled && !isSharedView && isCompactMenuOpen && (
                        <div className="space-y-2 pb-2 animate-spring-in xl:hidden">
                            <div className="flex flex-wrap gap-2">
                                {REPORT_TABS.map((tab) => {
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => {
                                                if ('vibrate' in navigator) navigator.vibrate(10);
                                                startTabTransition(() => setActiveTab(tab.id));
                                                window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
                                            }}
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.18em] transition-all ${
                                                isActive
                                                    ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-800'
                                                    : 'bg-black/5 text-gray-400 dark:bg-white/5 dark:text-gray-500'
                                            }`}
                                        >
                                            <tab.Icon size={12} strokeWidth={isActive ? 2.4 : 2} />
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5 rounded-full bg-black/5 p-1 dark:bg-white/5">
                                    {FLAGS.map(f => (
                                        <button
                                            key={f.value}
                                            onClick={() => { if ('vibrate' in navigator) navigator.vibrate(10); handleFlagChange(f.value); }}
                                            type="button"
                                            aria-pressed={selectedFlag === f.value}
                                            aria-label={`Kullanıcı: ${f.label || 'Tümü'}`}
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] transition-all ${
                                                selectedFlag === f.value
                                                    ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-800'
                                                    : 'text-gray-400 dark:text-gray-500'
                                            }`}
                                        >
                                            <span>{f.icon}</span>
                                            {f.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex flex-wrap gap-1.5 rounded-full bg-black/5 p-1 dark:bg-white/5">
                                    {dateOptions.map(opt => (
                                        <button
                                            key={opt.id}
                                            onClick={() => handleDatePreset(opt.id)}
                                            type="button"
                                            aria-pressed={selectedDatePreset === opt.id}
                                            aria-label={`Tarih aralığı: ${opt.label}`}
                                            className={`rounded-full px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] transition-all ${
                                                selectedDatePreset === opt.id
                                                    ? 'bg-white text-blue-600 shadow-sm dark:bg-zinc-800'
                                                    : 'text-gray-400 dark:text-gray-500'
                                            }`}
                                        >
                                            {opt.compact}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </header>

            {/* Content Layer (Standard backgrounds) */}
            <main className="content-wrap pt-20 xl:pt-24">
                <div className="dashboard-shell">
                    {!isSharedView && (
                        <aside className="dashboard-rail">
                            <div className="dashboard-panel-stack">
                                <div className="dashboard-panel p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <div className="text-[11px] font-black uppercase tracking-[0.24em] text-gray-400">Çalışma Alanı</div>
                                            <div className="mt-1 text-xl font-black tracking-tight text-[#191919] dark:text-white">{activeTabMeta.label}</div>
                                            <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">{activeTabMeta.subtitle}</p>
                                        </div>
                                        <ThemePicker currentTheme={theme} onThemeChange={toggleTheme} />
                                    </div>
                                </div>

                                <div className="dashboard-panel p-3">
                                    <div className="text-[11px] font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">Sekmeler</div>
                                    <div className="space-y-1.5">
                                        {REPORT_TABS.map((tab) => {
                                            const isActive = activeTab === tab.id;
                                            return (
                                                <button
                                                    key={tab.id}
                                                    type="button"
                                                    onClick={() => {
                                                        if ('vibrate' in navigator) navigator.vibrate(10);
                                                        startTabTransition(() => setActiveTab(tab.id));
                                                        window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
                                                    }}
                                                    className={`w-full rounded-2xl px-4 py-3 text-left transition-all ${
                                                        isActive
                                                            ? 'text-white shadow-lg'
                                                            : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5'
                                                    }`}
                                                    style={isActive ? {
                                                        background: 'linear-gradient(135deg, var(--theme-accent) 0%, color-mix(in srgb, var(--theme-accent) 70%, white 12%) 100%)',
                                                        boxShadow: `0 12px 28px color-mix(in srgb, var(--theme-accent) 30%, transparent)`,
                                                    } : undefined}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <tab.Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                                                        <div className="min-w-0">
                                                            <div className="text-[12px] font-black uppercase tracking-wider">{tab.label}</div>
                                                            <div className={`text-[11px] font-semibold ${isActive ? 'text-white/70' : 'text-gray-400 dark:text-gray-500'}`}>
                                                                {tab.subtitle}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="dashboard-panel p-3">
                                    <div className="text-[11px] font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">Kullanıcı</div>
                                    <div className="space-y-1.5">
                                        {FLAGS.map((flag) => {
                                            const isActive = selectedFlag === flag.value;
                                            return (
                                                <button
                                                    key={flag.value}
                                                    type="button"
                                                    onClick={() => handleFlagChange(flag.value)}
                                                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 transition-all ${
                                                        isActive
                                                            ? 'text-[color:var(--theme-text-primary)] bg-white/80 dark:bg-white/8 shadow-sm'
                                                            : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5'
                                                    }`}
                                                >
                                                    <span className="text-base leading-none">{flag.icon}</span>
                                                    <span className="text-[12px] font-black uppercase tracking-wider">{flag.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="dashboard-panel p-3">
                                    <div className="text-[11px] font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">Tarih Aralığı</div>
                                    <div className="space-y-1.5">
                                        {dateOptions.map((option) => {
                                            const isActive = selectedDatePreset === option.id;
                                            return (
                                                <button
                                                    key={option.id}
                                                    type="button"
                                                    onClick={() => handleDatePreset(option.id)}
                                                    className={`w-full rounded-2xl px-4 py-3 text-left transition-all ${
                                                        isActive
                                                            ? 'bg-white/80 dark:bg-white/8 text-blue-600 shadow-sm'
                                                            : 'text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5'
                                                    }`}
                                                >
                                                    <div className="text-[12px] font-black uppercase tracking-wider">{option.label}</div>
                                                    <div className="text-[11px] font-semibold text-gray-400 dark:text-gray-500">
                                                        {option.id === 'custom' ? 'Özel tarih alanı açılır' : 'Rapor anında güncellenir'}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </aside>
                    )}

                    <div className="dashboard-main section-stack">
                {/* ── Hero Section ── Bold gradient panel, always visible when not scrolled */}
                {!isScrolled && (
                    <motion.div
                        className="relative overflow-hidden rounded-3xl mb-6"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={isLiteMode ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
                        style={isLiteMode ? undefined : { y: heroY, opacity: heroOpacity }}
                    >
                        {/* Gradient background */}
                        <div
                            className="absolute inset-0"
                            style={{ background: heroGradient }}
                        />
                        {/* Subtle noise texture overlay */}
                        <div className="absolute inset-0 opacity-20" style={{
                            backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(255,255,255,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.1) 0%, transparent 50%)'
                        }} />

                        <div className="relative z-10 px-6 pt-7 pb-6 flex flex-col items-center text-center md:px-8 xl:min-h-[17rem] xl:items-start xl:justify-end xl:text-left">
                            {/* Person chip */}
                            {selectedFlag !== '' && (
                                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 backdrop-blur-sm">
                                    <span className="text-white/90 text-[11px] font-black uppercase tracking-widest">
                                        {FLAGS.find(f => f.value === selectedFlag)?.icon} {FLAGS.find(f => f.value === selectedFlag)?.label}
                                    </span>
                                </div>
                            )}

                            <span className="text-white/60 text-[10px] font-black uppercase tracking-[0.25em] mb-2">
                                TOPLAM HARCAMA
                            </span>

                            {/* Main amount — large & bold */}
                            <div className="text-5xl sm:text-6xl font-black tracking-tighter text-white font-display leading-none mb-1">
                                <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                            </div>

                            {/* Date range */}
                            <span className="text-white/50 text-[11px] font-semibold mt-2">
                                {selectedDatePreset === 'custom' ? `${startDate} – ${endDate}` : formatDateRange(reportData.startDate, reportData.endDate)}
                            </span>

                            {activeTab === 'ana' && (
                                <div className="mt-4 w-full xl:max-w-2xl">
                                    <InsightTicker reportData={reportData} />
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}

                {!isSharedView && (
                    <>
                        <div className={`hidden md:block xl:hidden transition-all duration-300 ${isScrolled ? 'pointer-events-none h-0 overflow-hidden opacity-0 -translate-y-3' : 'sticky top-[4.9rem] z-30 opacity-100'}`}>
                            <div className="dashboard-panel mt-2 p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    {REPORT_TABS.map((tab) => {
                                        const isActive = activeTab === tab.id;
                                        return (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => {
                                                    if ('vibrate' in navigator) navigator.vibrate(10);
                                                    startTabTransition(() => setActiveTab(tab.id));
                                                    window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
                                                }}
                                                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-black uppercase tracking-wider transition-all ${
                                                    isActive
                                                        ? 'text-white shadow-lg'
                                                        : 'bg-black/5 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                                                }`}
                                                style={isActive ? {
                                                    background: 'var(--theme-accent)',
                                                    boxShadow: `0 10px 24px color-mix(in srgb, var(--theme-accent) 30%, transparent)`,
                                                } : undefined}
                                            >
                                                <tab.Icon size={14} strokeWidth={isActive ? 2.5 : 2} />
                                                {tab.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                                    <div className="flex gap-2 overflow-x-auto no-scrollbar">
                                        {FLAGS.map((f) => {
                                            const isActive = selectedFlag === f.value;
                                            return (
                                                <button
                                                    key={f.value}
                                                    onClick={() => handleFlagChange(f.value)}
                                                    type="button"
                                                    aria-pressed={isActive}
                                                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[12px] font-black uppercase tracking-wider transition-all ${
                                                        isActive
                                                            ? 'text-[color:var(--theme-text-primary)] shadow-sm'
                                                            : 'bg-black/5 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                                                    }`}
                                                    style={isActive ? { background: 'rgba(255,255,255,0.82)' } : undefined}
                                                >
                                                    <span>{f.icon}</span>
                                                    {f.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className="rounded-full bg-black/5 p-1 dark:bg-white/5">
                                        <SegmentedControl options={dateOptions} selectedId={selectedDatePreset} onChange={handleDatePreset} ariaLabel="Tarih aralığı" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className={`space-y-4 transition-all duration-500 md:hidden ${isScrolled ? 'opacity-0 scale-95 pointer-events-none h-0 p-0 overflow-hidden' : ''}`}>
                        {/* ── Pill Carousel Flag Selector ── */}
                        <div className="flex gap-2 overflow-x-auto py-2 px-1 no-scrollbar">
                            {FLAGS.map((f) => {
                                const isActive = selectedFlag === f.value;
                                return (
                                    <button
                                        key={f.value}
                                        onClick={() => { if ('vibrate' in navigator) navigator.vibrate(10); handleFlagChange(f.value); }}
                                        type="button"
                                        aria-pressed={isActive}
                                        aria-label={`Kullanıcı: ${f.label || 'Tümü'}`}
                                        className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl shrink-0 transition-all duration-300 border font-black text-[13px] uppercase tracking-wider
                                        ${isActive
                                            ? 'dark:text-white text-[color:var(--theme-text-primary)] border-transparent shadow-lg scale-105'
                                            : 'bg-black/5 dark:bg-white/8 border-black/8 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:scale-102'
                                        }`}
                                        style={isActive ? {
                                            background: 'var(--theme-accent)',
                                            boxShadow: `0 4px 20px color-mix(in srgb, var(--theme-accent) 40%, transparent)`,
                                        } : {}}
                                    >
                                        <span className="text-base leading-none">{f.icon}</span>
                                        <span>{f.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Date Preset Selector */}
                        <SegmentedControl options={dateOptions} selectedId={selectedDatePreset} onChange={handleDatePreset} ariaLabel="Tarih aralığı" />
                        </div>
                    </>
                )}

                {!isSharedView && (
                    <motion.div
                        className="relative"
                        drag={isLiteMode ? false : "x"}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.08}
                        onDragEnd={handleTabSwipe}
                    >
                        {isTabPending && (
                            <div className="absolute inset-0 z-10 pointer-events-none rounded-2xl overflow-hidden">
                                <div className="absolute inset-0 animate-pulse bg-white/5 dark:bg-white/3" />
                            </div>
                        )}
                        {activeTab === 'ana' && (
                            <motion.div
                                id="panel-ana"
                                role="tabpanel"
                                aria-labelledby="tab-ana"
                                className="space-y-4 xl:space-y-5"
                                variants={tabVariants}
                                initial={false}
                                animate="active"
                                transition={isLiteMode ? { duration: 0 } : { duration: 0.25 }}
                            >
                                <section className="animate-fade-in space-y-4 pt-2 xl:space-y-5">
                                    {isSummaryShare && (
                                        <div className="rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-900/60 px-4 py-3 text-[11px] text-gray-500 dark:text-gray-400 font-semibold">
                                            Bu paylaşım özet modundadır. Mağaza ve işlem detayları gizlenmiştir.
                                        </div>
                                    )}

                                    <ReportSearchPanel
                                        reportData={reportData}
                                        disabled={isSummaryShare}
                                        onTransactionClick={handleSearchResultClick}
                                    />

                                    <motion.div
                                        className="space-y-4 xl:space-y-5"
                                        variants={stackVariants}
                                        initial={false}
                                        animate="show"
                                    >
                                        {/* Background refresh banner */}
                                        {isBackgroundRefreshing && (
                                            <div
                                                className="flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-semibold uppercase tracking-wide text-blue-500 bg-blue-500/10"
                                                role="status"
                                                aria-live="polite"
                                            >
                                                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" aria-hidden="true" />
                                                Veri yenileniyor...
                                            </div>
                                        )}

                                        <div className="dashboard-content-grid">
                                            <div className="space-y-4 xl:space-y-5">
                                                {/* 2. Cumulative Comparison Chart */}
                                                {reportData.comparisonData && reportData.comparisonData.length > 0 && (
                                                    <motion.div variants={itemVariants}>
                                                        <LazyRender minHeight={240}>
                                                            <MonthComparisonChart
                                                                data={reportData.comparisonData}
                                                                config={reportData.comparisonConfig}
                                                            />
                                                        </LazyRender>
                                                    </motion.div>
                                                )}

                                                {/* 4. Breakdown Toggle */}
                                                {groupBreakdown.length > 0 && (
                                                    <motion.div variants={itemVariants} className="flex items-center justify-between gap-3 px-1">
                                                        <div className="flex items-center gap-2 text-gray-400">
                                                            <PieChart size={14} />
                                                            <span className="text-[11px] font-black uppercase tracking-widest">DAĞILIM MODU</span>
                                                        </div>
                                                        <SegmentedControl
                                                            options={[
                                                                { id: 'category', label: 'Kategoriler' },
                                                                { id: 'group', label: 'Gruplar' }
                                                            ]}
                                                            selectedId={breakdownModeSafe}
                                                            onChange={(id) => setBreakdownMode(id as 'category' | 'group')}
                                                            ariaLabel="Harcama dağılımı görüntüsü"
                                                        />
                                                    </motion.div>
                                                )}

                                                {/* 5. Pie Chart */}
                                                <motion.div variants={itemVariants}>
                                                    <LazyRender minHeight={260}>
                                                        <PieChartSection
                                                            categories={breakdownModeSafe === 'group' ? groupAsCategories : reportData.categories}
                                                            onCategoryClick={breakdownModeSafe === 'category'
                                                                ? (_categoryName, categoryId) => {
                                                                    const categoryElement = document.getElementById(`category-${categoryId}`);
                                                                    if (categoryElement) {
                                                                        categoryElement.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'center' });
                                                                        categoryElement.classList.add('ring-2', 'ring-blue-500', 'ring-offset-2');
                                                                        setTimeout(() => {
                                                                            categoryElement.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-2');
                                                                            categoryElement.click();
                                                                        }, 500);
                                                                    }
                                                                }
                                                                : undefined}
                                                        />
                                                    </LazyRender>
                                                </motion.div>

                                                {/* 6. Categories / Groups */}
                                                <motion.section variants={itemVariants} className="space-y-4 xl:max-w-4xl" id="categories-section">
                                                    <div className="mb-2 flex items-center gap-2 px-1 text-gray-400">
                                                        <LayoutGrid size={14} />
                                                        <span className="text-[11px] font-black uppercase tracking-widest">
                                                            {breakdownModeSafe === 'group'
                                                                ? `GRUPLAR (${groupBreakdown.length})`
                                                                : `KATEGORİLER (${reportData.categories.length})`}
                                                        </span>
                                                    </div>
                                                    <div className="space-y-2">
                                                        {breakdownModeSafe === 'group'
                                                            ? groupBreakdown.map((group, index) => (
                                                                <motion.div key={group.name} variants={itemVariants}>
                                                                    <GroupBreakdownCard
                                                                        name={group.name}
                                                                        amount={group.amount}
                                                                        percentage={group.percentage}
                                                                        accentColor={PIE_COLORS[index % PIE_COLORS.length]}
                                                                    />
                                                                </motion.div>
                                                            ))
                                                            : visibleCategories.map((c: any, i: number) => (
                                                                <motion.div key={c.categoryId} variants={itemVariants} id={`category-${c.categoryId}`} className="transition-all duration-300">
                                                                    <CategoryCard
                                                                        category={c}
                                                                        colorIndex={i}
                                                                        spendPct={reportData.totalSpent > 0 ? (c.totalAmount / reportData.totalSpent) * 100 : 0}
                                                                    />
                                                                </motion.div>
                                                            ))}
                                                    </div>
                                                    {breakdownModeSafe === 'category' && reportData.categories.length > visibleCategories.length && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setVisibleCategoryCount((prev) => Math.min(prev + CATEGORY_BATCH_SIZE, reportData.categories.length))}
                                                            className="w-full rounded-xl bg-gray-100 py-3 text-xs font-bold uppercase tracking-widest text-gray-600 transition-colors hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-300 dark:hover:bg-zinc-700"
                                                        >
                                                            {Math.min(CATEGORY_BATCH_SIZE, reportData.categories.length - visibleCategories.length)} kategori daha yükle
                                                        </button>
                                                    )}
                                                </motion.section>
                                            </div>

                                            <div className="dashboard-panel-stack">
                                                {/* 0. Financial Health Summary */}
                                                <motion.div variants={itemVariants}>
                                                    <FinancialHealthCard reportData={reportData} />
                                                </motion.div>

                                                {/* 1. Quick Stats */}
                                                <motion.div variants={itemVariants}>
                                                    <LazyRender minHeight={140}>
                                                        <QuickStatsCards reportData={reportData} />
                                                    </LazyRender>
                                                </motion.div>

                                                {/* 3. Weekly Distribution */}
                                                <motion.div variants={itemVariants}>
                                                    <LazyRender minHeight={200}>
                                                        <DayOfWeekChart reportData={reportData} />
                                                    </LazyRender>
                                                </motion.div>
                                            </div>
                                        </div>
                                    </motion.div>
                                </section>
                            </motion.div>
                        )}

                        {activeTab === 'gelecek' && (
                            <motion.div
                                id="panel-gelecek"
                                role="tabpanel"
                                aria-labelledby="tab-gelecek"
                                className="transition-opacity duration-200"
                                variants={tabVariants}
                                initial={false}
                                animate="active"
                                transition={isLiteMode ? { duration: 0 } : { duration: 0.22 }}
                            >
                                <Suspense fallback={<div className="py-14 flex justify-center"><Loader /></div>}>
                                    <GelecekTab budgetId={selectedBudget} selectedFlag={selectedFlag} accountId={selectedAccount} />
                                </Suspense>
                            </motion.div>
                        )}

                        {activeTab === 'deneysel' && (
                            <motion.div
                                id="panel-deneysel"
                                role="tabpanel"
                                aria-labelledby="tab-deneysel"
                                className="transition-opacity duration-200"
                                variants={tabVariants}
                                initial={false}
                                animate="active"
                                transition={isLiteMode ? { duration: 0 } : { duration: 0.22 }}
                            >
                                <motion.div
                                    className="space-y-3 mb-3"
                                    variants={stackVariants}
                                    initial="hidden"
                                    animate="show"
                                >
                                    <motion.div variants={itemVariants}>
                                        <CashFlowSummaryCard reportData={reportData} />
                                    </motion.div>
                                    <motion.div variants={itemVariants}>
                                        <SpendingTrendCard reportData={reportData} />
                                    </motion.div>
                                </motion.div>
                                <Suspense fallback={<div className="py-14 flex justify-center"><Loader /></div>}>
                                    <DeneyselTab reportData={reportData} personName={FLAGS.find(f => f.value === selectedFlag)?.label || 'Tümü'} onRulesChanged={onRulesChanged} />
                                </Suspense>
                            </motion.div>
                        )}
                        {activeTab === 'yapayzeka' && (
                            <motion.div
                                id="panel-yapayzeka"
                                role="tabpanel"
                                aria-labelledby="tab-yapayzeka"
                                className="transition-opacity duration-200"
                                variants={tabVariants}
                                initial={false}
                                animate="active"
                                transition={isLiteMode ? { duration: 0 } : { duration: 0.22 }}
                            >
                                <Suspense fallback={
                                    <div className="py-14 flex flex-col items-center gap-3">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center animate-pulse" style={{ background: 'var(--theme-accent)' }}>
                                            <Sparkles size={20} className="text-white" />
                                        </div>
                                        <p className="text-sm font-black text-gray-400 uppercase tracking-widest">Yapay Zeka Yükleniyor...</p>
                                    </div>
                                }>
                                    <YapayZekaTab
                                        reportData={reportData}
                                        selectedFlag={selectedFlag}
                                        personName={FLAGS.find(f => f.value === selectedFlag)?.label || 'Tümü'}
                                    />
                                </Suspense>
                            </motion.div>
                        )}
                    </motion.div>
                )}
                    </div>
                </div>
            </main>

            {/* Footer Tab Bar — 4 tabs with accent highlight */}
            {!isSharedView && (
                <div className="fixed bottom-6 left-0 right-0 z-50 px-4 md:hidden">
                    <nav
                        className="relative max-w-[400px] mx-auto bg-white/40 dark:bg-black/60 backdrop-blur-2xl rounded-[32px] p-1.5 flex justify-between shadow-2xl shadow-black/15 dark:shadow-black/50 border border-white/50 dark:border-white/8"
                        role="tablist"
                        aria-label="Ana sekmeler"
                    >
                        {([
                            { id: 'ana',        Icon: PieChart,  label: 'Özet'    },
                            { id: 'gelecek',    Icon: Clock,     label: 'Gelecek' },
                            { id: 'deneysel',   Icon: Beaker,    label: 'Analiz'  },
                            { id: 'yapayzeka',  Icon: Sparkles,  label: 'Yapay Zeka' },
                        ] as const).map(t => {
                            const isActive = activeTab === t.id;
                            return (
                                <button
                                    key={t.id}
                                    onClick={() => {
                                        if ('vibrate' in navigator) navigator.vibrate(10);
                                        startTabTransition(() => setActiveTab(t.id));
                                        window.scrollTo({ top: 0, behavior: isLiteMode ? 'auto' : 'smooth' });
                                    }}
                                    id={`tab-${t.id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-controls={`panel-${t.id}`}
                                    className={`relative z-10 flex-1 flex flex-col items-center py-2.5 rounded-[26px] transition-all duration-200 border ${
                                        isActive
                                            ? 'border-transparent shadow-lg scale-105 text-white'
                                            : 'text-gray-400 dark:text-gray-500 border-transparent hover:text-gray-600 dark:hover:text-gray-400'
                                    }`}
                                    style={isActive ? {
                                        background: 'var(--theme-accent)',
                                        boxShadow: `0 4px 16px color-mix(in srgb, var(--theme-accent) 40%, transparent)`,
                                    } : {}}
                                >
                                    <t.Icon
                                        size={18}
                                        className="transition-all duration-200"
                                        strokeWidth={isActive ? 2.5 : 2}
                                    />
                                    <span className="text-[9px] font-black mt-0.5 uppercase tracking-wide leading-none">
                                        {t.label}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>
            )}
        </div>
    );
};

export default ReportView;
