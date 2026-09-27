import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { SkeletonCategoryList, SkeletonChart, SkeletonPieChart, SkeletonQuickStats } from './Skeleton';
import { MobileLedgerLayout } from './report/mobile/MobileLedgerLayout';
import { LedgerMobileCustomDateSheet } from './report/mobile/LedgerMobileCustomDateSheet';
import { ReportBrief, ReportData } from '../types';
import { ReportTabId } from './report/mobile/types';
import { FontPairingId, ThemeMode } from '../utils/themes';
import CommandPalette from './CommandPalette';
import NotificationCenterSheet from './NotificationCenterSheet';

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
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  fontPairingId: FontPairingId;
  setFontPairingId: (fontPairingId: FontPairingId) => void;
  selectedBudget: string;
  selectedAccount: string;
  FLAGS: Array<{ value: string; label: string; color: string; icon: string }>;
}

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
  fontPairingId,
  setFontPairingId,
  FLAGS,
  selectedBudget,
  selectedAccount,
}) => {
  // Two distinct signals: an accessibility preference (prefersReducedMotion)
  // and a performance heuristic (isLowPower). They used to be one flag
  // (isLiteMode) computed from hardwareConcurrency/deviceMemory <= 4, which
  // is a common spec on perfectly capable phones (Chrome caps deviceMemory
  // at 4 for a large share of Android devices; Safari doesn't implement it
  // at all) — that silently killed animation for most mobile users.
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isLowPower, setIsLowPower] = useState(false);
  // Combined flag for consumers that just need "skip/shorten animation for
  // any reason" and don't need to distinguish why.
  const isLiteMode = prefersReducedMotion || isLowPower;
  const [isDesktopLayout, setIsDesktopLayout] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches
  );
  const [isReportBriefOpen, setIsReportBriefOpen] = useState(false);
  const [isBudgetSettingsOpen, setIsBudgetSettingsOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nav = window.navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2;
    setIsLowPower(Boolean(lowCpu || nav.connection?.saveData));
  }, []);

  // Mirrored onto the root element so this CSS can reach portalled UI
  // (sheets, the tab bar) that lives outside the mobile layout's own subtree.
  useEffect(() => {
    document.documentElement.dataset.lite = isLowPower ? 'true' : 'false';
    document.documentElement.dataset.reducedMotion = prefersReducedMotion ? 'true' : 'false';
  }, [isLowPower, prefersReducedMotion]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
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
    if (categoryElement instanceof HTMLElement && categoryElement.tabIndex >= 0) {
      categoryElement.focus({ preventScroll: true });
    }
  }, [isLiteMode]);

  const alertCount = useMemo(
    () => Math.min(99, (reportData?.potentialDuplicates?.length ?? 0) + (reportData?.recurringItems?.length ?? 0)),
    [reportData?.potentialDuplicates?.length, reportData?.recurringItems?.length]
  );
  const syncMetadata = reportData?.syncMetadata;
  const sourceFetchedAtLabel = syncMetadata?.sourceDataFetchedAt
    ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(syncMetadata.sourceDataFetchedAt))
    : null;


  if (isLoading && !reportData) {
    return <LoadingState />;
  }

  if (!reportData) {
    return <LoadingState />;
  }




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
          <div className="rounded-2xl px-4 py-3 text-sm font-semibold" style={{ border: '1px solid color-mix(in srgb, var(--ledger-neg) 30%, transparent)', background: 'color-mix(in srgb, var(--ledger-neg) 10%, transparent)', color: 'var(--ledger-neg)' }}>
            {error}
          </div>
        </div>
      ) : null}

      {syncMetadata ? (
        <div className="content-wrap pt-2" role="status" aria-live="polite">
          <p className="px-1 text-xs" style={{ color: syncMetadata.sourceIsStale ? 'var(--ledger-warn)' : 'var(--ledger-ink-3)' }}>
            {sourceFetchedAtLabel
              ? `YNAB verisi ${sourceFetchedAtLabel} itibarıyla${syncMetadata.sourceIsStale ? ' (önbellekteki son bilinen veri)' : ''}.`
              : 'YNAB kaynak verisinin güncellenme zamanı bilinmiyor.'}
          </p>
        </div>
      ) : null}

      <>
        {!isDesktopLayout ? <div className="xl:hidden">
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
            fontPairingId={fontPairingId}
            setFontPairingId={setFontPairingId}
            FLAGS={FLAGS}
            selectedBudget={selectedBudget}
            isLiteMode={isLiteMode}
            onOpenBudgetSettings={() => setIsBudgetSettingsOpen(true)}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onOpenAlerts={() => setIsAlertsOpen(true)}
            alertCount={alertCount}
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing}
          />
        </div> : null}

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
              fontPairingId={fontPairingId}
              setFontPairingId={setFontPairingId}
              FLAGS={FLAGS}
              selectedBudget={selectedBudget}
              isSharedView={isSharedView}
              onTransactionClick={(categoryId) => handleSearchResultClick(categoryId)}
              onOpenReportBrief={() => setIsReportBriefOpen(true)}
              onOpenBudgetSettings={() => setIsBudgetSettingsOpen(true)}
              onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
              onOpenAlerts={() => setIsAlertsOpen(true)}
              alertCount={alertCount}
              onRefresh={handleRefresh}
              isRefreshing={isRefreshing}
            />
          </Suspense>
        ) : null}
      </>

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

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        reportData={reportData}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAlerts={() => setIsAlertsOpen(true)}
        onOpenBudgetSettings={() => setIsBudgetSettingsOpen(true)}
        onOpenReportBrief={() => setIsReportBriefOpen(true)}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onTransactionClick={(categoryId) => handleSearchResultClick(categoryId)}
      />

      <NotificationCenterSheet
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
        reportData={reportData}
      />
    </div>
  );
};

export default ReportView;
