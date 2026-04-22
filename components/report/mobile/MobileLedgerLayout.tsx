import React, { useMemo, useRef, useState } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import { ReportBrief, ReportData } from '../../../types';
import { ReportBriefSheet } from '../../ReportBriefSheet';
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
  handleDatePreset: (preset: string) => void;
  toggleTheme: (themeId: string) => void;
  theme: string;
  FLAGS: ReportFlagOption[];
  isLiteMode: boolean;
  onOpenBudgetSettings?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const TAB_ORDER: ReportTabId[] = ['ana', 'deneysel', 'gelecek', 'yapayzeka'];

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
  isLiteMode,
  onOpenBudgetSettings,
  onRefresh,
  isRefreshing,
}) => {
  const [isReportBriefOpen, setIsReportBriefOpen] = useState(false);
  const searchAnchorRef = useRef<HTMLDivElement | null>(null);
  const isSummaryShare = Boolean(isSharedView && reportData.sharedMode === 'summary');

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
    return (
      <MobileOzetTab
        reportData={reportData}
        reportBrief={reportBrief}
        onOpenReportBrief={() => setIsReportBriefOpen(true)}
        onTransactionClick={(categoryId) => handleSearchResultClick(categoryId)}
        isSummaryShare={isSummaryShare}
        searchAnchorRef={searchAnchorRef}
        selectedFlag={selectedFlag}
      />
    );
  }, [FLAGS, activeTab, isSummaryShare, reportBrief, reportData]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ledger-bg)', paddingBottom: 96 }}>
      <MobileHeader reportData={reportData} setStep={setStep} toggleTheme={toggleTheme} theme={theme} onOpenBudgetSettings={onOpenBudgetSettings} onRefresh={onRefresh} isRefreshing={isRefreshing} />
      {activeTab === 'ana' ? (
        <MobileHeroCard
          reportData={reportData}
          selectedFlag={selectedFlag}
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
    </div>
  );
};

