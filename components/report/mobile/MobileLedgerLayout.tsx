import React, { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { ReportBrief, ReportData } from '../../../types';
import { ReportBriefEntryCard } from '../../ReportBriefEntryCard';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';
import { useMissingPayeeTransactions } from '../../../hooks/useMissingPayeeTransactions';
import { MobileHeader } from './MobileHeader';
import { MobileFilterRow } from './MobileFilterRow';
import { MobileOzetTab } from './MobileOzetTab';
import { MobileAnalizTab } from './MobileAnalizTab';
import { MobileGelecekTab } from './MobileGelecekTab';
import { MobileZekaTab } from './MobileZekaTab';
import { MobileTabBar } from './MobileTabBar';
import { MobileSummaryInsightsTab } from './MobileSummaryInsightsTab';
import { ReportFlagOption, ReportTabId } from './types';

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
  FLAGS: ReportFlagOption[];
  selectedBudget: string;
  isLiteMode: boolean;
  onOpenBudgetSettings?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'analiz', 'plan', 'zeka'];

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
  FLAGS,
  selectedBudget,
  isLiteMode,
  onOpenBudgetSettings,
  onRefresh,
  isRefreshing,
}) => {
  const [isReportBriefOpen, setIsReportBriefOpen] = useState(false);
  const [isMissingPayeeOpen, setIsMissingPayeeOpen] = useState(false);
  const [resolvedMissingPayeeIds, setResolvedMissingPayeeIds] = useState<Set<string>>(new Set());
  const searchAnchorRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const isSummaryShare = Boolean(isSharedView && reportData.sharedMode === 'summary');
  const { missingTransactions, payeeSuggestions } = useMissingPayeeTransactions(reportData, selectedFlag);
  const visibleMissingTransactions = useMemo(
    () => missingTransactions.filter((t) => !resolvedMissingPayeeIds.has(t.id)),
    [missingTransactions, resolvedMissingPayeeIds]
  );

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
      return (
        <div className="space-y-2 pb-24">
          <div className="px-4">
            <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} compact />
          </div>
          <MobileAnalizTab reportData={reportData} FLAGS={FLAGS} />
        </div>
      );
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
                <ReportBriefEntryCard brief={reportBrief} onOpen={() => setIsReportBriefOpen(true)} />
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
        FLAGS={FLAGS}
      />
    );
  }, [FLAGS, activeTab, isSummaryShare, reportBrief, reportData, selectedFlag, visibleMissingTransactions.length]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ledger-bg)', paddingBottom: 96 }}>
      {/* lg: caps the column for windows between 1024px and the xl desktop layout; no effect on phones */}
      <div className="mx-auto w-full lg:max-w-2xl">
        <MobileHeader reportData={reportData} setStep={setStep} toggleTheme={toggleTheme} theme={theme} onOpenBudgetSettings={onOpenBudgetSettings} onRefresh={onRefresh} isRefreshing={isRefreshing} />
        <MobileFilterRow
          selectedFlag={selectedFlag}
          handleFlagChange={handleFlagChange}
          FLAGS={FLAGS}
          selectedDatePreset={selectedDatePreset}
          handleDatePreset={handleDatePreset}
          onSearchClick={() => searchAnchorRef.current?.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'start' })}
        />
        <main
          style={{ touchAction: 'pan-y' }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {tabBody}
        </main>
      </div>

      <MobileTabBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isSharedView={isSharedView}
        isLiteMode={isLiteMode}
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
