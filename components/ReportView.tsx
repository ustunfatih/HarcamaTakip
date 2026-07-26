import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import Loader from './ui/Loader';
import { SkeletonCategoryList, SkeletonChart, SkeletonPieChart, SkeletonQuickStats } from './Skeleton';
import { CashFlowSummaryCard } from './CashFlowSummaryCard';
import { SpendingTrendCard } from './SpendingTrendCard';
import { MobileLedgerLayout } from './report/mobile/MobileLedgerLayout';
import { LedgerMobileCustomDateSheet } from './report/mobile/LedgerMobileCustomDateSheet';
import { ReportBrief, ReportData } from '../types';
import { ReportTabId } from './report/mobile/types';

interface ReportViewProps {
  reportData: ReportData | null;
  reportBrief: ReportBrief | null;
  isLoading: boolean;
  isBackgroundRefreshing?: boolean;
  error: string | null;
  isSharedView: boolean;
  handleRefresh: () => void;
  isRefreshing: boolean;
  pullDistance: number;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: () => void;
  isScrolled: boolean;
  setStep: (step: number) => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: any) => void;
  showCustomDateInput: boolean;
  startDate: string;
  endDate: string;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  onGenerateReport: () => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  themeMode: 'light' | 'dark';
  setThemeMode: (mode: 'light' | 'dark') => void;
  selectedBudget: string;
  selectedAccount: string;
  FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
  onRulesChanged?: () => void;
}

const GelecekTab = lazy(() => import('./GelecekTab'));
const DeneyselTab = lazy(() => import('./DeneyselTab'));
const YapayZekaTab = lazy(() => import('./YapayZekaTab'));
const ReportBriefSheet = lazy(() => import('./ReportBriefSheet').then((module) => ({ default: module.ReportBriefSheet })));
const BudgetSettingsSheet = lazy(() => import('./budgets/BudgetSettingsSheet').then((module) => ({ default: module.BudgetSettingsSheet })));
const DesktopLedgerLayout = lazy(() => import('./report/desktop/DesktopLedgerLayout').then((module) => ({ default: module.DesktopLedgerLayout })));

const LoadingState = () => (
  <div className="min-h-screen flex flex-col items-center pb-32">
    <div className="sticky top-0 z-30 w-full h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl" />
    <div className="w-full max-w-xl px-4 space-y-4 mt-6 animate-fade-in">
      <div className="flex flex-col items-center py-6 gap-3">
        <div className="h-3 w-24 rounded-full bg-gray-200 dark:bg-zinc-700 animate-pulse" />
        <div className="h-14 w-56 rounded-xl bg-gray-200 dark:bg-zinc-700 animate-pulse" />
        <div className="flex gap-8 mt-2">
          {[0, 1, 2].map((index) => (
            <div key={index} className="w-12 h-12 rounded-full bg-gray-200 dark:bg-zinc-700 animate-pulse" />
          ))}
        </div>
      </div>
      <SkeletonQuickStats />
      <SkeletonChart />
      <SkeletonPieChart />
      <SkeletonCategoryList count={5} />
    </div>
  </div>
);

export const ReportView: React.FC<ReportViewProps> = ({
  reportData,
  reportBrief,
  isLoading,
  isBackgroundRefreshing,
  error,
  isSharedView,
  isScrolled,
  setStep,
  selectedFlag,
  handleFlagChange,
  activeTab,
  setActiveTab,
  selectedDatePreset,
  handleDatePreset,
  showCustomDateInput,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  onGenerateReport,
  handleRefresh,
  isRefreshing,
  toggleTheme,
  themeMode,
  setThemeMode,
  theme,
  FLAGS,
  selectedBudget,
  selectedAccount,
  onRulesChanged,
}) => {
  const [isLiteMode, setIsLiteMode] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState(false);
  const [isReportBriefOpen, setIsReportBriefOpen] = useState(false);
  const [isBudgetSettingsOpen, setIsBudgetSettingsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const nav = window.navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
    const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
    setIsLiteMode(Boolean(media.matches || lowCpu || lowMemory || nav.connection?.saveData));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(min-width: 1280px)');
    const update = () => setIsDesktopLayout(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const handleSearchResultClick = useCallback((categoryId: string) => {
    const categoryElement = document.getElementById(`category-${categoryId}`);
    if (!categoryElement) return;
    categoryElement.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'center' });
  }, [isLiteMode]);

  const selectedFlagMeta = useMemo(
    () => FLAGS.find((flag) => flag.value === selectedFlag),
    [FLAGS, selectedFlag]
  );

  if (isLoading && !reportData) {
    return <LoadingState />;
  }

  if (!reportData) {
    return <LoadingState />;
  }

  const gelecekPanel = (
    <Suspense fallback={<div className="py-14 flex justify-center"><Loader /></div>}>
      <GelecekTab budgetId={selectedBudget} selectedFlag={selectedFlag} accountId={selectedAccount} />
    </Suspense>
  );

  const deneyselPanel = (
    <div className="space-y-3">
      <CashFlowSummaryCard reportData={reportData} />
      <SpendingTrendCard reportData={reportData} />
      <Suspense fallback={<div className="py-14 flex justify-center"><Loader /></div>}>
        <DeneyselTab
          reportData={reportData}
          personName={selectedFlagMeta?.label || 'Tümü'}
          onRulesChanged={onRulesChanged}
        />
      </Suspense>
    </div>
  );

  const yapayZekaPanel = (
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
        personName={selectedFlagMeta?.label || 'Tümü'}
      />
    </Suspense>
  );

  return (
    <div className="relative min-h-screen bg-transparent transition-colors duration-700 overflow-x-hidden">
      <LedgerMobileCustomDateSheet
        isOpen={showCustomDateInput}
        isLiteMode={isLiteMode}
        startDate={startDate}
        endDate={endDate}
        setStartDate={setStartDate}
        setEndDate={setEndDate}
        handleDatePreset={handleDatePreset}
        onGenerateReport={onGenerateReport}
      />

      {error ? (
        <div className="content-wrap pt-3">
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-300">
            {error}
          </div>
        </div>
      ) : null}

      <div className="xl:hidden">
        <MobileLedgerLayout
          reportData={reportData}
          reportBrief={reportBrief}
          isSharedView={isSharedView}
          setStep={setStep}
          selectedFlag={selectedFlag}
          handleFlagChange={handleFlagChange}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          selectedDatePreset={selectedDatePreset}
          handleDatePreset={handleDatePreset}
          toggleTheme={toggleTheme}
          theme={theme}
          themeMode={themeMode}
          setThemeMode={setThemeMode}
          FLAGS={FLAGS}
          selectedBudget={selectedBudget}
          isLiteMode={isLiteMode}
          onOpenBudgetSettings={() => setIsBudgetSettingsOpen(true)}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />
      </div>

      {isDesktopLayout ? (
        <Suspense fallback={null}>
          <DesktopLedgerLayout
            reportData={reportData}
            reportBrief={reportBrief}
            selectedFlag={selectedFlag}
            handleFlagChange={handleFlagChange}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            selectedDatePreset={selectedDatePreset}
            handleDatePreset={handleDatePreset}
            toggleTheme={toggleTheme}
            theme={theme}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            FLAGS={FLAGS}
            selectedBudget={selectedBudget}
            isSharedView={isSharedView}
            onTransactionClick={(categoryId) => handleSearchResultClick(categoryId)}
            onOpenReportBrief={() => setIsReportBriefOpen(true)}
            gelecekPanel={gelecekPanel}
            deneyselPanel={deneyselPanel}
            yapayZekaPanel={yapayZekaPanel}
            onOpenBudgetSettings={() => setIsBudgetSettingsOpen(true)}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
          />
        </Suspense>
      ) : null}

      {isReportBriefOpen ? (
        <Suspense fallback={null}>
          <ReportBriefSheet
            brief={reportBrief}
            isOpen={isReportBriefOpen}
            onClose={() => setIsReportBriefOpen(false)}
          />
        </Suspense>
      ) : null}

      {isBudgetSettingsOpen ? (
        <Suspense fallback={null}>
          <BudgetSettingsSheet
            isOpen={isBudgetSettingsOpen}
            onClose={() => setIsBudgetSettingsOpen(false)}
            reportData={reportData}
          />
        </Suspense>
      ) : null}
    </div>
  );
};

export default ReportView;
