import React, { useMemo, useRef, useState } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import { ReportBrief, ReportData } from '../../../types';
import { ReportBriefSheet } from '../../ReportBriefSheet';
import { ReportBriefEntryCard } from '../../ReportBriefSheet';
import { MonthlyIntelligencePanel } from '../../MonthlyIntelligencePanel';
import { MissingPayeeSheet } from '../../MissingPayeeSheet';
import { useMissingPayeeTransactions } from '../../../hooks/useMissingPayeeTransactions';
import { MobileHeader } from './MobileHeader';
import { MobileHeroCard } from './MobileHeroCard';
import { MobileFilterRow } from './MobileFilterRow';
import { MobileOzetTab } from './MobileOzetTab';
import { MobileAnalizTab } from './MobileAnalizTab';
import { MobileGelecekTab } from './MobileGelecekTab';
import { MobileZekaTab } from './MobileZekaTab';
import { MobileTabBar } from './MobileTabBar';
import { ReportFlagOption, ReportTabId } from './types';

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

const TAB_ORDER: ReportTabId[] = ['ana', 'rapor', 'deneysel', 'gelecek', 'yapayzeka'];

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

  const onDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.y) > Math.abs(info.offset.x) * 0.75) return;
    const isSwipe = Math.abs(info.velocity.x) > 250 || Math.abs(info.offset.x) > 80;
    if (!isSwipe) return;
    const currentIndex = TAB_ORDER.indexOf(activeTab);
    if (info.velocity.x < 0 && currentIndex < TAB_ORDER.length - 1) {
      setActiveTab(TAB_ORDER[currentIndex + 1]);
    } else if (info.velocity.x > 0 && currentIndex > 0) {
      setActiveTab(TAB_ORDER[currentIndex - 1]);
    }
  };

  const tabBody = useMemo(() => {
    if (activeTab === 'deneysel') {
      return <MobileAnalizTab reportData={reportData} FLAGS={FLAGS} />;
    }
    if (activeTab === 'gelecek') {
      return <MobileGelecekTab reportData={reportData} />;
    }
    if (activeTab === 'yapayzeka') {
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
              <div className="px-4">
                <MonthlyIntelligencePanel intelligence={reportData.monthlyIntelligence} compact />
              </div>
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
      <MobileOzetTab
        reportData={reportData}
        onTransactionClick={(categoryId) => handleSearchResultClick(categoryId)}
        isSummaryShare={isSummaryShare}
        searchAnchorRef={searchAnchorRef}
        selectedFlag={selectedFlag}
        missingPayeeCount={visibleMissingTransactions.length}
        onOpenMissingPayee={() => setIsMissingPayeeOpen(true)}
      />
    );
  }, [FLAGS, activeTab, isSummaryShare, reportBrief, reportData, selectedFlag, visibleMissingTransactions.length]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ledger-bg)', paddingBottom: 96 }}>
      {/* lg: caps the column for windows between 1024px and the xl desktop layout; no effect on phones */}
      <div className="mx-auto w-full lg:max-w-2xl">
        <MobileHeader reportData={reportData} setStep={setStep} toggleTheme={toggleTheme} theme={theme} onOpenBudgetSettings={onOpenBudgetSettings} onRefresh={onRefresh} isRefreshing={isRefreshing} />
        {activeTab === 'ana' ? (
          <MobileHeroCard
            reportData={reportData}
            selectedFlag={selectedFlag}
            selectedDatePreset={selectedDatePreset}
            onOpenBudgetSettings={onOpenBudgetSettings ?? (() => {})}
          />
        ) : null}
        <MobileFilterRow
          selectedFlag={selectedFlag}
          handleFlagChange={handleFlagChange}
          FLAGS={FLAGS}
          selectedDatePreset={selectedDatePreset}
          handleDatePreset={handleDatePreset}
          onSearchClick={() => searchAnchorRef.current?.scrollIntoView({ behavior: isLiteMode ? 'auto' : 'smooth', block: 'start' })}
        />
        <motion.main
          drag={isLiteMode ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.08}
          style={{ touchAction: 'pan-y' }}
          onDragEnd={onDragEnd}
        >
          {tabBody}
        </motion.main>
      </div>

      <MobileTabBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isSharedView={isSharedView}
        isLiteMode={isLiteMode}
      />

      <ReportBriefSheet
        brief={reportBrief}
        isOpen={isReportBriefOpen}
        onClose={() => setIsReportBriefOpen(false)}
      />

      <MissingPayeeSheet
        isOpen={isMissingPayeeOpen}
        onClose={() => setIsMissingPayeeOpen(false)}
        transactions={visibleMissingTransactions}
        payeeSuggestions={payeeSuggestions}
        budgetId={selectedBudget}
        FLAGS={FLAGS.filter((f) => f.value !== '')}
        onResolved={(id) => setResolvedMissingPayeeIds((prev) => new Set(prev).add(id))}
      />
    </div>
  );
};
