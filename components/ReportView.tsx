import React, { useEffect, useState } from 'react';
import { WebReportLayout } from './report/v2/WebReportLayout';
import { StartupScreen } from './ui/StartupScreen';
import { LedgerMobileCustomDateSheet } from './report/mobile/LedgerMobileCustomDateSheet';
import { ReportBrief, ReportData } from '../types';
import { ReportTabId } from './report/mobile/types';
import { FontPairingId, ThemeMode } from '../utils/themes';
import { DataQualityStrip } from './report/DataQualityStrip';

export interface ReportViewProps {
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

const LoadingState = () => <StartupScreen />;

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

      <DataQualityStrip reportData={reportData} />

      <WebReportLayout
        reportData={reportData}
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
        selectedAccount={selectedAccount}
        handleRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        isBackgroundRefreshing={isBackgroundRefreshing}
      />
    </div>
  );
};

export default ReportView;
