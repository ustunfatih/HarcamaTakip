import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type PanInfo, type Variants } from 'framer-motion';
import { ArrowLeft, LayoutGrid, Clock, Beaker, PieChart, X, Check, RefreshCw, Sparkles } from 'lucide-react';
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
import { ReportBriefEntryCard, ReportBriefSheet } from './ReportBriefSheet';
import { useTransactionSearch } from '../hooks/useTransactionSearch';
import { ReportBrief, ReportData } from '../types';
import { formatDateRange } from '../utils';
import { THEMES } from '../utils/themes';
import { SkeletonReport, SkeletonQuickStats, SkeletonPieChart, SkeletonChart, SkeletonCategoryList } from './Skeleton';
import { FinancialHealthCard } from './FinancialHealthCard';
import { InsightTicker } from './InsightTicker';
import { ThemePicker } from './ThemePicker';
import { Hamburger } from './ui/Hamburger';
import { Loader } from './ui';
import { LazyRender } from './ui/LazyRender';
import { ProgressiveBlurHeaderLayer } from './ui/ProgressiveBlurHeaderLayer';
import { LedgerTopbar } from './LedgerTopbar';
import { LedgerSidebar } from './LedgerSidebar';
import { LedgerHeroRow } from './LedgerHeroRow';
import { LedgerFilterBar } from './LedgerFilterBar';
import { LedgerCategoryTable } from './LedgerCategoryTable';
import { LedgerAnalytics } from './LedgerAnalytics';
import { LedgerRightRail } from './LedgerRightRail';
import { WeeklyRecapCard } from './WeeklyRecapCard';

interface ReportViewProps {
    reportData: ReportData | null; reportBrief: ReportBrief | null; isLoading: boolean; isBackgroundRefreshing?: boolean; error: string | null; isSharedView: boolean;
    handleRefresh: () => void; isRefreshing: boolean;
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

/** Unmounts CategoryCard content when far from viewport to reduce DOM nodes and memo work. */
const VirtualCategoryCard = React.memo(function VirtualCategoryCard({
    category, colorIndex, spendPct,
}: { category: any; colorIndex: number; spendPct: number }) {
    const [isNear, setIsNear] = useState(true);
    const containerRef = useRef<HTMLDivElement>(null);
    const heightRef = useRef(0);

    // Snapshot height whenever card content is visible (before potential unmount)
    useEffect(() => {
        if (isNear && containerRef.current) {
            const h = containerRef.current.offsetHeight;
            if (h > 0) heightRef.current = h;
        }
    });

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const obs = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) setIsNear(true);
            else if (heightRef.current > 0) setIsNear(false);
        }, { rootMargin: '600px 0px' });
        obs.observe(el);
        return () => obs.disconnect();
    }, []);

    return (
        <div
            ref={containerRef}
            id={`category-${category.categoryId}`}
            className="transition-all duration-300"
            style={isNear ? undefined : { height: heightRef.current }}
        >
            {isNear && (
                <CategoryCard category={category} colorIndex={colorIndex} spendPct={spendPct} />
            )}
        </div>
    );
});

export const ReportView: React.FC<ReportViewProps> = (props) => {
    const {
        reportData, reportBrief, isLoading, isBackgroundRefreshing, error, isSharedView, isScrolled, setStep,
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
    const [isReportBriefOpen, setIsReportBriefOpen] = useState(false);
    const isSummaryShare = Boolean(isSharedView && reportData?.sharedMode === 'summary');
    const [breakdownMode, setBreakdownMode] = useState<'category' | 'group'>('category');
    const [visibleCategoryCount, setVisibleCategoryCount] = useState(INITIAL_CATEGORY_BATCH);
    const [isCompactMenuOpen, setIsCompactMenuOpen] = useState(true);
    const { scrollYProgress, scrollY } = useScroll();
    const heroY = useTransform(scrollY, [0, 180], [0, -18]);
    const heroOpacity = useTransform(scrollY, [0, 180], [1, 0.6]);
    const headerProgress = useTransform(scrollY, [0, 160], [0, 1]);
    const progressScale = isLiteMode ? 0 : scrollYProgress;

    useEffect(() => {
        const shouldUseLiteMode = (() => {
            if (typeof window === 'undefined') {
                return Boolean(prefersReducedMotion);
            }

            const nav = window.navigator as Navigator & {
                connection?: { saveData?: boolean };
                deviceMemory?: number;
            };
            const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
            const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
            const saveData = Boolean(nav.connection?.saveData);

            return Boolean(prefersReducedMotion || lowCpu || lowMemory || saveData);
        })();

        setIsLiteMode(shouldUseLiteMode);

        if (typeof window === 'undefined') {
            return;
        }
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
    const groupAsCategories = useMemo(() => {
        const chartColors = THEMES[theme]?.chartPalette ?? PIE_COLORS;
        return groupBreakdown.map((group, index) => ({
            categoryId: `group-${index}`,
            categoryName: group.name,
            totalAmount: group.amount,
            transactions: [],
            color: chartColors[index % chartColors.length],
        }));
    }, [groupBreakdown, theme]);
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
    const compactDateOptions = dateOptions.map(o => ({ id: o.id, label: o.compact }));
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
    <>
    {/* ──────────────────────────────────────────────────
        DESKTOP LEDGER LAYOUT — 3-zone editorial desktop
        Only visible at xl (≥1280px) breakpoint
    ────────────────────────────────────────────────── */}
    {!isSharedView && (
        <div className="hidden xl:flex flex-col" style={{ height: '100dvh', background: 'var(--ledger-bg)', overflow: 'hidden' }}>
            {/* Top bar */}
            <LedgerTopbar
                budgetName={reportData.budgetOverview ? 'Aile Bütçesi' : undefined}
                theme={theme}
                toggleTheme={toggleTheme}
            />

            {/* 3-zone body */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                {/* Sidebar */}
                <LedgerSidebar
                    activeTab={activeTab}
                    setActiveTab={(tab) => {
                        startTabTransition(() => setActiveTab(tab));
                    }}
                    selectedFlag={selectedFlag}
                    handleFlagChange={handleFlagChange}
                    FLAGS={FLAGS}
                    reportData={reportData}
                    onBack={() => setStep(2)}
                    isRefreshing={isRefreshing}
                    handleRefresh={handleRefresh}
                />

                {/* Main content area */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    {/* Hero KPI row — Özet tab only */}
                    {activeTab === 'ana' && (
                        <LedgerHeroRow
                            reportData={reportData}
                            startDate={startDate}
                            endDate={endDate}
                            selectedDatePreset={selectedDatePreset}
                        />
                    )}

                    {/* Filter bar */}
                    <LedgerFilterBar
                        activeTab={activeTab}
                        setActiveTab={(tab) => startTabTransition(() => setActiveTab(tab))}
                        selectedFlag={selectedFlag}
                        handleFlagChange={handleFlagChange}
                        FLAGS={FLAGS}
                        selectedDatePreset={selectedDatePreset}
                        handleDatePreset={handleDatePreset}
                        dateOptions={dateOptions}
                        reportData={reportData}
                    />

                    {/* Scrollable content */}
                    <div style={{ flex: 1, overflowY: 'auto' }}>
                        {activeTab === 'ana' && (
                            <>
                                <LedgerCategoryTable reportData={reportData} />
                                {/* Weekly summary report card — retained at bottom of Özet */}
                                <div style={{ padding: 16 }}>
                                    <WeeklyRecapCard reportData={reportData} />
                                </div>
                            </>
                        )}

                        {activeTab === 'deneysel' && (
                            <LedgerAnalytics reportData={reportData} />
                        )}

                        {activeTab === 'gelecek' && (
                            <div style={{ padding: 16 }}>
                                <Suspense fallback={<div className="py-14 flex justify-center"><Loader /></div>}>
                                    <GelecekTab budgetId={selectedBudget} selectedFlag={selectedFlag} accountId={selectedAccount} />
                                </Suspense>
                            </div>
                        )}

                        {activeTab === 'yapayzeka' && (
                            <div style={{ padding: 16 }}>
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
                            </div>
                        )}
                    </div>
                </div>

                {/* Right rail — always visible on desktop */}
                <LedgerRightRail
                    reportData={reportData}
                    onSwitchToGelecek={() => startTabTransition(() => setActiveTab('gelecek'))}
                    onSwitchToZeka={() => startTabTransition(() => setActiveTab('yapayzeka'))}
                />
            </div>
        </div>
    )}

    {/* ──────────────────────────────────────────────────
        MOBILE / TABLET LAYOUT — hidden at xl+
    ────────────────────────────────────────────────── */}
    <div className="xl:hidden relative min-h-screen pb-32 bg-transparent transition-colors duration-700 overflow-x-hidden">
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
                            className="relative w-full max-w-[min(28rem,calc(100vw-2rem))] bg-white dark:bg-zinc-900 rounded-t-[32px] p-6 pb-10 shadow-2xl"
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
                                <label className="block text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-2">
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
                                <label className="block text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-2">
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
                        ? 'pb-2 border-b border-black/5 dark:border-white/5 shadow-sm'
                        : ''}`}
            >
                <ProgressiveBlurHeaderLayer progress={headerProgress} isActive={isScrolled} isLiteMode={Boolean(isLiteMode)} />
                <motion.div
                    className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[color:var(--neo-blue)] via-[color:var(--neo-cyan)] to-[color:var(--neo-magenta)] origin-left"
                    style={{ scaleX: progressScale }}
                />
                <div className="content-wrap relative">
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
                            </div>
                        ) : <div className="w-10" />}

                        {isScrolled && (
                            <div className="flex-1 flex items-center justify-center px-4 animate-spring-in">
                                <div className="text-base sm:text-xl font-black tracking-tighter text-[#191919] dark:text-white font-display">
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

                    {/* Compact Selectors (Sticky Version) — flags & dates only, tabs in bottom bar */}
                    {isScrolled && !isSharedView && isCompactMenuOpen && (
                        <div className="space-y-2 pb-2 animate-spring-in xl:hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5 rounded-full bg-black/5 p-1 dark:bg-white/5">
                                    {FLAGS.map(f => (
                                        <button
                                            key={f.value}
                                            onClick={() => { if ('vibrate' in navigator) navigator.vibrate(10); handleFlagChange(f.value); }}
                                            type="button"
                                            aria-pressed={selectedFlag === f.value}
                                            aria-label={`Kullanıcı: ${f.label || 'Tümü'}`}
                                            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] transition-all ${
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
                                            className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] transition-all ${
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
            <main className="content-wrap pt-14 sm:pt-20 xl:pt-24 pb-28 md:pb-8">
                <div className="dashboard-shell">
                    {!isSharedView && (
                        <aside className="dashboard-rail">
                            <div className="dashboard-panel-stack">
                                <div className="dashboard-panel p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400">Çalışma Alanı</div>
                                            <div className="mt-1 text-xl font-black tracking-tight text-[#191919] dark:text-white">{activeTabMeta.label}</div>
                                            <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">{activeTabMeta.subtitle}</p>
                                        </div>
                                        <ThemePicker currentTheme={theme} onThemeChange={toggleTheme} />
                                    </div>
                                </div>

                                <div className="dashboard-panel p-3">
                                    <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">Sekmeler</div>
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
                                                            <div className={`text-hig-caption2 font-semibold ${isActive ? 'text-white/70' : 'text-gray-400 dark:text-gray-500'}`}>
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
                                    <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">Kullanıcı</div>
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
                                    <div className="text-hig-caption2 font-black uppercase tracking-[0.24em] text-gray-400 px-2 pb-2">Tarih Aralığı</div>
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
                                                    <div className="text-hig-caption2 font-semibold text-gray-400 dark:text-gray-500">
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
                {/* ── Hero Strip ── Compact fintech header, always visible when not scrolled */}
                {!isScrolled && (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={isLiteMode ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 28 }}
                        className="mb-5"
                    >
                        {/* Strip: label + amount + trend */}
                        <div className="flex items-baseline gap-3 mb-2 flex-wrap">
                            <span
                                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                                style={{ color: 'var(--ledger-ink3)' }}
                            >
                                Toplam Harcama
                            </span>
                            <div
                                className="flex-1 h-px"
                                style={{ background: 'var(--ledger-hairline)' }}
                            />
                            {reportData.comparisonData && reportData.comparisonData.length > 0 && (() => {
                                const curr = reportData.totalSpent;
                                const prev = reportData.comparisonData!.reduce((s, d) => s + (d.previous || 0), 0);
                                if (prev > 0) {
                                    const pct = Math.round(((curr - prev) / prev) * 100);
                                    const isUp = pct > 0;
                                    return (
                                        <span
                                            className="text-[11px] font-bold font-mono tabular-nums flex items-center gap-1"
                                            style={{ color: isUp ? 'var(--ledger-neg)' : 'var(--ledger-pos)' }}
                                        >
                                            <span className="text-[10px]">{isUp ? '▲' : '▼'}</span>
                                            %{Math.abs(pct)}
                                        </span>
                                    );
                                }
                                return null;
                            })()}
                        </div>

                        {/* Big amount in monospaced tabular figures */}
                        <div className="flex items-end gap-4 mb-4 flex-wrap">
                            <div
                                className="text-[44px] sm:text-[52px] leading-none font-mono tabular-nums font-medium tracking-tight"
                                style={{ color: 'var(--ledger-ink)' }}
                            >
                                <AnimatedCounter value={reportData.totalSpent} format="currency" smallDecimals={true} />
                            </div>
                            <div className="pb-1.5 text-[11px] font-mono" style={{ color: 'var(--ledger-ink3)' }}>
                                {selectedDatePreset === 'custom'
                                    ? `${startDate} – ${endDate}`
                                    : formatDateRange(reportData.startDate, reportData.endDate)}
                            </div>
                        </div>

                        {/* Budget progress bar — only when budget data available */}
                        {reportData.budgetOverview && reportData.budgetOverview.totalBudgeted > 0 && (() => {
                            const budgeted = reportData.budgetOverview!.totalBudgeted;
                            const spent = reportData.totalSpent;
                            const pct = Math.min(Math.round((spent / budgeted) * 100), 100);
                            const remaining = Math.max(budgeted - spent, 0);
                            return (
                                <div>
                                    <div
                                        className="relative h-[3px] rounded-sm mb-2 overflow-hidden"
                                        style={{ background: 'var(--ledger-bar)' }}
                                    >
                                        <div
                                            className="absolute inset-y-0 left-0 transition-all duration-700 rounded-sm"
                                            style={{
                                                width: `${pct}%`,
                                                background: 'var(--theme-accent)',
                                            }}
                                        />
                                    </div>
                                    <div
                                        className="flex justify-between text-[11px] font-mono tabular-nums"
                                        style={{ color: 'var(--ledger-ink3)' }}
                                    >
                                        <span>%{pct} kullanıldı</span>
                                        <span>₺{remaining.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} kalan</span>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Insight ticker — compact single-line */}
                        {activeTab === 'ana' && (
                            <div className="mt-4">
                                <InsightTicker reportData={reportData} />
                            </div>
                        )}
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

                        <div className={`transition-all duration-500 md:hidden ${isScrolled ? 'opacity-0 scale-95 pointer-events-none h-0 p-0 overflow-hidden' : ''}`}>
                        {/* ── Underline Flag Selector — tabular, typographic ── */}
                        <div
                            className="flex mb-3"
                            style={{
                                borderTop: '0.5px solid var(--ledger-hairline)',
                                borderBottom: '0.5px solid var(--ledger-hairline)',
                            }}
                        >
                            {FLAGS.map((f, i) => {
                                const isActive = selectedFlag === f.value;
                                return (
                                    <button
                                        key={f.value}
                                        onClick={() => { if ('vibrate' in navigator) navigator.vibrate(10); handleFlagChange(f.value); }}
                                        type="button"
                                        aria-pressed={isActive}
                                        aria-label={`Kullanıcı: ${f.label || 'Tümü'}`}
                                        className="relative flex-1 py-2.5 text-[11px] uppercase tracking-[0.06em] transition-colors duration-150"
                                        style={{
                                            fontWeight: isActive ? 700 : 500,
                                            color: isActive ? 'var(--ledger-ink)' : 'var(--ledger-ink3)',
                                            borderLeft: i === 0 ? 'none' : '0.5px solid var(--ledger-hairline)',
                                            background: 'transparent',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {f.label}
                                        {isActive && (
                                            <div
                                                className="absolute bottom-0 left-[20%] right-[20%] h-[2px] rounded-t-sm"
                                                style={{ background: 'var(--theme-accent)' }}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Date compact toggle — single chip */}
                        <div className="flex items-center gap-2 mb-3">
                            <button
                                onClick={() => {
                                    const idx = compactDateOptions.findIndex(o => o.id === selectedDatePreset);
                                    const next = compactDateOptions[(idx + 1) % compactDateOptions.length];
                                    handleDatePreset(next.id);
                                }}
                                type="button"
                                className="inline-flex items-center gap-2 text-[12px] font-semibold px-3 py-1.5 transition-colors duration-150"
                                style={{
                                    border: '0.5px solid var(--ledger-hairline)',
                                    color: 'var(--ledger-ink)',
                                    background: 'transparent',
                                    cursor: 'pointer',
                                    borderRadius: 2,
                                }}
                            >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>
                                </svg>
                                <span>{compactDateOptions.find(o => o.id === selectedDatePreset)?.label ?? selectedDatePreset}</span>
                            </button>
                            <div className="flex-1" />
                        </div>
                        </div>
                    </>
                )}

                {!isSharedView && (
                    <motion.div
                        className="relative"
                        drag={isLiteMode ? false : "x"}
                        style={{ touchAction: 'pan-y' }}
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
                                        <div className="rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-900/60 px-4 py-3 text-hig-caption2 text-gray-500 dark:text-gray-400 font-semibold">
                                            Bu paylaşım özet modundadır. Mağaza ve işlem detayları gizlenmiştir.
                                        </div>
                                    )}

                                    <ReportSearchPanel
                                        reportData={reportData}
                                        disabled={isSummaryShare}
                                        onTransactionClick={handleSearchResultClick}
                                    />

                                    {!isSummaryShare && (
                                        <ReportBriefEntryCard
                                            brief={reportBrief}
                                            onOpen={() => setIsReportBriefOpen(true)}
                                        />
                                    )}

                                    <motion.div
                                        className="space-y-4 xl:space-y-5"
                                        variants={stackVariants}
                                        initial={false}
                                        animate="show"
                                    >
                                        {/* Background refresh banner */}
                                        {isBackgroundRefreshing && (
                                            <div
                                                className="flex items-center gap-2 px-3 py-2 rounded-xl text-hig-caption2 font-semibold uppercase tracking-wide text-blue-500 bg-blue-500/10"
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
                                                            <span className="text-hig-caption2 font-black uppercase tracking-widest">DAĞILIM MODU</span>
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
                                                <motion.div variants={itemVariants} className="w-full xl:max-w-4xl xl:mx-auto">
                                                    <LazyRender minHeight={260}>
                                                        <PieChartSection
                                                            categories={breakdownModeSafe === 'group' ? groupAsCategories : reportData.categories}
                                                            chartColors={activeTheme.chartPalette}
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
                                                <motion.section variants={itemVariants} className="w-full space-y-4 xl:max-w-4xl xl:mx-auto" id="categories-section">
                                                    <div className="mb-2 flex items-center gap-2 px-1 text-gray-400">
                                                        <LayoutGrid size={14} />
                                                        <span className="text-hig-caption2 font-black uppercase tracking-widest">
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
                                                                        accentColor={(activeTheme.chartPalette ?? PIE_COLORS)[index % (activeTheme.chartPalette ?? PIE_COLORS).length]}
                                                                    />
                                                                </motion.div>
                                                            ))
                                                            : visibleCategories.map((c: any, i: number) => (
                                                                <motion.div key={c.categoryId} variants={itemVariants}>
                                                                    <VirtualCategoryCard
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

            {/* Footer Tab Bar — borderless typographic iOS-native style */}
            {!isSharedView && (
                <div
                    className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
                    style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
                >
                    <nav
                        className="relative max-w-[min(500px,100vw)] mx-auto flex"
                        style={{
                            background: 'color-mix(in srgb, var(--ledger-bg) 92%, transparent)',
                            backdropFilter: 'blur(20px)',
                            WebkitBackdropFilter: 'blur(20px)',
                            borderTop: '0.5px solid var(--ledger-hairline)',
                        }}
                        role="tablist"
                        aria-label="Ana sekmeler"
                    >
                        {([
                            { id: 'ana',        Icon: PieChart,  label: 'Özet'    },
                            { id: 'gelecek',    Icon: Clock,     label: 'Gelecek' },
                            { id: 'deneysel',   Icon: Beaker,    label: 'Analiz'  },
                            { id: 'yapayzeka',  Icon: Sparkles,  label: 'Zeka'    },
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
                                    className="relative flex-1 flex flex-col items-center justify-center pt-3 pb-2 transition-colors duration-150"
                                    style={{ color: isActive ? 'var(--ledger-ink)' : 'var(--ledger-ink4)' }}
                                >
                                    {/* Active accent line at top */}
                                    {isActive && (
                                        <div
                                            className="absolute top-0 left-[28%] right-[28%] h-[2px] rounded-b-sm"
                                            style={{ background: 'var(--theme-accent)' }}
                                        />
                                    )}
                                    <t.Icon
                                        size={18}
                                        strokeWidth={isActive ? 2.25 : 1.75}
                                        className="transition-all duration-150"
                                    />
                                    <span
                                        className="text-[9px] mt-1 uppercase tracking-[0.08em] leading-none transition-all duration-150"
                                        style={{ fontWeight: isActive ? 700 : 500 }}
                                    >
                                        {t.label}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>
            )}

            <ReportBriefSheet
                brief={reportBrief}
                isOpen={isReportBriefOpen}
                onClose={() => setIsReportBriefOpen(false)}
            />
        </div>
    {/* end xl:hidden mobile wrapper */}
    </>
    );
};

export default ReportView;
