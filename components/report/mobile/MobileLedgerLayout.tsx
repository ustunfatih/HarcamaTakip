import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ReportBrief, ReportData } from '../../../types';
import { useMissingPayeeTransactions } from '../../../hooks/useMissingPayeeTransactions';
import { MobileHeader } from './MobileHeader';
import { MobileFilterRow } from './MobileFilterRow';
import { MobileOzetTab } from './MobileOzetTab';
const MobileAnalizTab = lazy(() => import('./MobileAnalizTab').then((module) => ({ default: module.MobileAnalizTab })));
const MobileGelecekTab = lazy(() => import('./MobileGelecekTab').then((module) => ({ default: module.MobileGelecekTab })));
const MobileZekaTab = lazy(() => import('./MobileZekaTab').then((module) => ({ default: module.MobileZekaTab })));
import { MobileTabBar } from './MobileTabBar';
import { MobileSummaryInsightsTab } from './MobileSummaryInsightsTab';
import { MobileDateRangeSheet } from './MobileDateRangeSheet';
import { MobileThemeSheet } from './MobileThemeSheet';
import { MobilePersonSheet } from './MobilePersonSheet';
import { MobileWeeklyReportEntryCard } from './MobileWeeklyReportEntryCard';
import { ReportFlagOption, ReportTabId } from './types';
import { FontPairingId, ThemeMode } from '../../../utils/themes';

const ReportBriefSheet = lazy(() => import('../../ReportBriefSheet').then((module) => ({ default: module.ReportBriefSheet })));
const MissingPayeeSheet = lazy(() => import('../../MissingPayeeSheet').then((module) => ({ default: module.MissingPayeeSheet })));

interface MobileLedgerLayoutProps {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  isSharedView: boolean;
  setStep: (step: number) => void;
  selectedFlag: string;
  handleFlagChange: (flag: string) => void;
  activeTab: ReportTabId;
  setActiveTab: (tab: ReportTabId) => void;
  selectedDatePreset: string;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  fontPairingId: FontPairingId;
  setFontPairingId: (fontPairingId: FontPairingId) => void;
  FLAGS: ReportFlagOption[];
  selectedBudget: string;
  isLiteMode: boolean;
  onOpenBudgetSettings?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAlerts?: () => void;
  alertCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'analiz', 'plan', 'zeka'];

const formatMobileDateRange = (startDate: string, endDate: string) => {
  const parse = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  };
  const start = parse(startDate);
  const end = parse(endDate);
  const startMonth = start.toLocaleDateString('tr-TR', { month: 'short' });
  const endMonth = end.toLocaleDateString('tr-TR', { month: 'short' });
  const sameYear = start.getFullYear() === end.getFullYear();
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${endMonth}`;
  }
  return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth}${sameYear ? '' : ` ${end.getFullYear()}`}`;
};

export const MobileLedgerLayout: React.FC<MobileLedgerLayoutProps> = ({
  reportData,
  reportBrief,
  isSharedView,
  setStep,
  selectedFlag,
  handleFlagChange,
  activeTab,
  setActiveTab,
  selectedDatePreset,
  handleDatePreset,
  toggleTheme,
  theme,
  themeMode,
  setThemeMode,
  fontPairingId,
  setFontPairingId,
  FLAGS,
  selectedBudget,
  isLiteMode,
  onOpenBudgetSettings,
  onOpenCommandPalette,
  onOpenAlerts,
  alertCount = 0,
  onRefresh,
  isRefreshing,
}) => {
  const [isReportBriefOpen, setIsReportBriefOpen] = useState(false);
  const [isMissingPayeeOpen, setIsMissingPayeeOpen] = useState(false);
  const [isDateSheetOpen, setIsDateSheetOpen] = useState(false);
  const [isThemeSheetOpen, setIsThemeSheetOpen] = useState(false);
  const [isPersonSheetOpen, setIsPersonSheetOpen] = useState(false);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const [resolvedMissingPayeeIds, setResolvedMissingPayeeIds] = useState<Set<string>>(new Set());
  const searchAnchorRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const isSummaryShare = Boolean(isSharedView && reportData.sharedMode === 'summary');
  const usesDefaultMobilePairing = fontPairingId === 'geist-signal';
  const { missingTransactions, payeeSuggestions } = useMissingPayeeTransactions(reportData, selectedFlag);
  const visibleMissingTransactions = useMemo(
    () => missingTransactions.filter((t) => !resolvedMissingPayeeIds.has(t.id)),
    [missingTransactions, resolvedMissingPayeeIds]
  );

  // Collapse the filter row into a single summary pill once the page scrolls,
  // with hysteresis so it can't flicker around the threshold.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsHeaderCompact((current) => (current ? y >= 20 : y > 60));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeDateLabel = formatMobileDateRange(reportData.startDate, reportData.endDate);

  const handleSearchResultClick = (categoryId: string) => {
    const categoryElement = document.getElementById(`category-${categoryId}`);
    if (!categoryElement) return;
    categoryElement.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'center' });
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    if (isLiteMode) return;
    const touch = event.touches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY, at: Date.now() };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    if (isLiteMode || !swipeStartRef.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const offsetX = touch.clientX - start.x;
    const offsetY = touch.clientY - start.y;
    if (Math.abs(offsetY) > Math.abs(offsetX) * 0.75) return;
    const elapsed = Math.max(1, Date.now() - start.at);
    const velocityX = offsetX / elapsed;
    const isSwipe = Math.abs(velocityX) > 0.45 || Math.abs(offsetX) > 80;
    if (!isSwipe) return;
    const currentIndex = TAB_ORDER.indexOf(activeTab);
    if (offsetX < 0 && currentIndex < TAB_ORDER.length - 1) {
      setActiveTab(TAB_ORDER[currentIndex + 1]);
    } else if (offsetX > 0 && currentIndex > 0) {
      setActiveTab(TAB_ORDER[currentIndex - 1]);
    }
  };

  const tabBody = useMemo(() => {
    if (activeTab === 'analiz') {
      return <MobileAnalizTab reportData={reportData} reportBrief={reportBrief} FLAGS={FLAGS} />;
    }
    if (activeTab === 'plan') {
      return <MobileGelecekTab reportData={reportData} />;
    }
    if (activeTab === 'zeka') {
      return <MobileZekaTab reportData={reportData} reportBrief={reportBrief} />;
    }
    if (activeTab === 'rapor') {
      return (
        <div className="space-y-2 pb-24">
          {!isSummaryShare ? (
            <>
              <div className="px-4">
                <MobileWeeklyReportEntryCard
                  brief={reportBrief}
                  personLabel={FLAGS.find((flag) => flag.value === selectedFlag)?.label || 'Ailenin'}
                  onOpen={() => setIsReportBriefOpen(true)}
                />
              </div>
              <MobileOzetTab
                reportData={reportData}
                onTransactionClick={(categoryId) => handleSearchResultClick(categoryId)}
                isSummaryShare={isSummaryShare}
                searchAnchorRef={searchAnchorRef}
                selectedFlag={selectedFlag}
                missingPayeeCount={visibleMissingTransactions.length}
                onOpenMissingPayee={() => setIsMissingPayeeOpen(true)}
              />
            </>
          ) : (
            <div className="px-4 pb-3">
              <div className="rounded-2xl border border-black/5 bg-white/70 px-4 py-3 text-hig-caption2 font-semibold text-gray-500 dark:border-white/10 dark:bg-zinc-900/60 dark:text-gray-400">
                Bu paylaşım özet modundadır. Rapor ve işlem detayları gizlenmiştir.
              </div>
            </div>
          )}
        </div>
      );
    }
    return (
      <MobileSummaryInsightsTab
        reportData={reportData}
        reportBrief={reportBrief}
        selectedFlag={selectedFlag}
        setActiveTab={setActiveTab}
      />
    );
  }, [FLAGS, activeTab, isSummaryShare, reportBrief, reportData, selectedFlag, setActiveTab, visibleMissingTransactions.length]);

  return (
    <div
      className={`mobile-ledger-root${isLiteMode ? ' ledger-lite' : ''}`}
      style={{
        minHeight: '100vh',
        background: 'var(--ledger-bg)',
        paddingBottom: 'var(--ledger-mobile-bottom-clearance)',
        '--mobile-display-font': usesDefaultMobilePairing ? "'Bricolage Grotesque', -apple-system, sans-serif" : 'var(--font-title)',
        '--mobile-body-font': usesDefaultMobilePairing ? "'Albert Sans', -apple-system, sans-serif" : 'var(--font-body)',
        '--mobile-mono-font': usesDefaultMobilePairing ? "'IBM Plex Mono', ui-monospace, Menlo, monospace" : 'var(--font-financial)',
      } as React.CSSProperties}
    >
      {/* Caps the mobile column at 42rem while leaving phone widths full-bleed. */}
      <div className="mx-auto w-full" style={{ maxWidth: 'var(--ledger-mobile-content-max)' }}>
        {/* Header + filters stay pinned together, so the compact pill remains
            reachable after the body scrolls. */}
        <div
          className="sticky top-0 z-40"
          style={{ background: 'var(--ledger-bg)', borderBottom: '1px solid var(--ledger-hairline)' }}
        >
        <MobileHeader
          selectedFlag={selectedFlag}
          flags={FLAGS}
          setStep={setStep}
          onOpenPersonSheet={() => setIsPersonSheetOpen(true)}
          onOpenThemeSheet={() => setIsThemeSheetOpen(true)}
          onOpenBudgetSettings={onOpenBudgetSettings}
          onOpenCommandPalette={onOpenCommandPalette}
          onOpenAlerts={onOpenAlerts}
          alertCount={alertCount}
          onRefresh={onRefresh}
          isRefreshing={isRefreshing}
          isCompact={isHeaderCompact}
        />
        <MobileFilterRow
          selectedFlag={selectedFlag}
          FLAGS={FLAGS}
          onOpenPersonSheet={() => setIsPersonSheetOpen(true)}
          dateLabel={activeDateLabel}
          onOpenDateSheet={() => setIsDateSheetOpen(true)}
          onSearchClick={() => searchAnchorRef.current?.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'start' })}
          isCompact={isHeaderCompact}
        />
        </div>
        <main
          style={{ touchAction: 'pan-y' }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <Suspense fallback={<div className="px-4 py-10 text-center text-sm" style={{ color: 'var(--ledger-ink-3)' }}>Bölüm hazırlanıyor…</div>}>
            {tabBody}
          </Suspense>
        </main>
      </div>

      <MobileTabBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isSharedView={isSharedView}
        isLiteMode={isLiteMode}
      />

      <MobileDateRangeSheet
        isOpen={isDateSheetOpen}
        onClose={() => setIsDateSheetOpen(false)}
        selectedFlag={selectedFlag}
        selectedDatePreset={selectedDatePreset}
        handleDatePreset={handleDatePreset}
        startDate={reportData.startDate}
        endDate={reportData.endDate}
      />

      <MobilePersonSheet
        isOpen={isPersonSheetOpen}
        onClose={() => setIsPersonSheetOpen(false)}
        selectedFlag={selectedFlag}
        handleFlagChange={handleFlagChange}
        flags={FLAGS}
      />

      <MobileThemeSheet
        isOpen={isThemeSheetOpen}
        onClose={() => setIsThemeSheetOpen(false)}
        theme={theme}
        themeMode={themeMode}
        toggleTheme={toggleTheme}
        setThemeMode={setThemeMode}
        fontPairingId={fontPairingId}
        setFontPairingId={setFontPairingId}
      />

      {isReportBriefOpen ? (
        <Suspense fallback={null}>
          <ReportBriefSheet
            brief={reportBrief}
            isOpen={isReportBriefOpen}
            onClose={() => setIsReportBriefOpen(false)}
          />
        </Suspense>
      ) : null}

      {isMissingPayeeOpen ? (
        <Suspense fallback={null}>
          <MissingPayeeSheet
            isOpen={isMissingPayeeOpen}
            onClose={() => setIsMissingPayeeOpen(false)}
            transactions={visibleMissingTransactions}
            payeeSuggestions={payeeSuggestions}
            budgetId={selectedBudget}
            FLAGS={FLAGS.filter((f) => f.value !== '')}
            onResolved={(id) => setResolvedMissingPayeeIds((prev) => new Set(prev).add(id))}
          />
        </Suspense>
      ) : null}
    </div>
  );
};
