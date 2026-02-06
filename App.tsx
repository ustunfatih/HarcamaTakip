import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { compressData, downloadHtmlFile } from './utils';
import { generateStandaloneHtml } from './services/htmlGenerator';
import { ShareWarningModal } from './components/ShareWarningModal';
import { OfflineBanner } from './components/OfflineBanner';
import { RetryableError } from './components/RetryableError';
import { useServiceWorker } from './hooks/useServiceWorker';
import { useIOSInstallPrompt } from './hooks/useIOSInstallPrompt';
import { IOSInstallPrompt } from './components/IOSInstallPrompt';
import { Loader } from './components/ui';
import { useReportData } from './hooks/useReportData';
import { useApiCacheStatus } from './hooks/useApiCacheStatus';

const ReportConfig = lazy(() => import('./components/ReportConfig'));
const ReportView = lazy(() => import('./components/ReportView'));

const FLAGS = [
  { value: '', label: 'Tümü', color: 'filter-gradient-all', icon: '👥' },
  { value: 'orange', label: 'Barış', color: 'filter-gradient-baris', icon: '👨🏼' },
  { value: 'purple', label: 'Şengül', color: 'filter-gradient-sengul', icon: '👸' },
  { value: 'fatih', label: 'Fatih', color: 'filter-gradient-fatih', icon: '👨🏻' },
];

const App: React.FC = () => {
  useServiceWorker();
  const { shouldShowPrompt, dismissPrompt } = useIOSInstallPrompt();

  const {
    step,
    setStep,
    isLoading,
    isBootstrapping,
    error,
    lastError,
    isSharedView,
    budgets,
    accounts,
    selectedBudget,
    selectedAccount,
    selectedFlag,
    reportData,
    selectedDatePreset,
    showCustomDateInput,
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    setSelectedAccount,
    setSelectedFlag,
    generateReport,
    handleDatePreset,
    onBudgetChange,
    retry,
    resetView,
  } = useReportData();
  const { lastCachedAt, refresh: refreshCacheStatus } = useApiCacheStatus();

  const [copySuccess, setCopySuccess] = useState(false);
  const [showShareWarning, setShowShareWarning] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [pullStartY, setPullStartY] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState<'ana' | 'deneysel' | 'gelecek'>('ana');
  const hasMountedThemeRef = useRef(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('theme');
        if (saved === 'dark' || saved === 'light') return saved;
      } catch (e) {
        console.warn('Unable to access localStorage for theme preference');
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (step === 2) {
      setActiveTab('ana');
    }
  }, [step]);

  useEffect(() => {
    const root = window.document.documentElement;
    let timer: number | null = null;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.theme = theme;
    if (hasMountedThemeRef.current) {
      root.classList.add('theme-transition');
      timer = window.setTimeout(() => root.classList.remove('theme-transition'), 260);
    }
    hasMountedThemeRef.current = true;
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      console.warn('Unable to save theme preference to localStorage');
    }
    return () => {
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [theme]);

  const performShare = async (mode: 'full' | 'summary') => {
    if (!reportData) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}?data=${compressData(reportData, { summaryOnly: mode === 'summary' })}`
      );
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (e) {
      console.error('Failed to copy share link:', e);
    }
  };

  return (
    isBootstrapping ? (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black">
        <div className="text-center flex flex-col items-center">
          <Loader size={64} />
          <p className="mt-8 text-sm font-bold text-gray-500">Veriler yükleniyor...</p>
        </div>
      </div>
    ) : <div className="min-h-screen font-sans">
      {/* Offline Status Banner */}
      <OfflineBanner
        lastCachedAt={lastCachedAt}
        onRetry={async () => {
          await generateReport();
          refreshCacheStatus();
        }}
      />

      {/* Share Warning Modal */}
      <ShareWarningModal
        isOpen={showShareWarning}
        onClose={() => setShowShareWarning(false)}
        onConfirm={performShare}
        reportData={reportData}
      />

      {/* iOS Install Prompt */}
      {shouldShowPrompt && (
        <IOSInstallPrompt
          onDismiss={() => dismissPrompt(false)}
          onPermanentDismiss={() => dismissPrompt(true)}
        />
      )}

      {/* Show RetryableError for API errors */}
      {lastError && !isLoading && (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black">
          <RetryableError
            error={lastError}
            onRetry={retry}
            onAuthReset={resetView}
            isRetrying={isLoading}
            autoRetryOnRateLimit={false}
          />
        </div>
      )}

      {step === 2 && !lastError && (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader /></div>}>
          <ReportConfig
            selectedBudget={selectedBudget}
            onBudgetChange={onBudgetChange}
            budgets={budgets}
            selectedAccount={selectedAccount}
            onAccountChange={setSelectedAccount}
            accounts={accounts}
            selectedFlag={selectedFlag}
            onFlagChange={setSelectedFlag}
            flags={FLAGS}
            onGenerate={() => generateReport()}
            isLoading={isLoading}
            error={error}
          />
        </Suspense>
      )}
      {step === 3 && !lastError && (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader /></div>}>
          <ReportView
            reportData={reportData}
            isLoading={isLoading}
            error={error}
            isSharedView={isSharedView}
            copySuccess={copySuccess}
            handleShare={() => {
              if (!reportData) return;
              setShowShareWarning(true);
            }}
            handleDownload={() => reportData && downloadHtmlFile(
              `harcama-${reportData.endDate}.html`,
              generateStandaloneHtml(reportData)
            )}
            handleRefresh={async () => {
              if (isRefreshing || isLoading || isSharedView) return;
              setIsRefreshing(true);
              await generateReport();
              setIsRefreshing(false);
            }}
            isRefreshing={isRefreshing}
            pullDistance={pullDistance}
            handleTouchStart={(e) => {
              if (!isSharedView && window.scrollY <= 5) {
                setPullStartY(e.touches[0].clientY);
                setIsPulling(true);
              }
            }}
            handleTouchMove={(e) => {
              if (isPulling && !isRefreshing && window.scrollY <= 5) {
                const dy = e.touches[0].clientY - pullStartY;
                if (dy > 0) setPullDistance(Math.min(Math.pow(dy, 0.8), 100));
              }
            }}
            handleTouchEnd={async () => {
              if (!isPulling) return;
              setIsPulling(false);
              if (pullDistance > 60) {
                setIsRefreshing(true);
                await generateReport();
                setIsRefreshing(false);
              }
              setPullDistance(0);
            }}
            isScrolled={isScrolled}
            setStep={setStep}
            selectedFlag={selectedFlag}
            handleFlagChange={(f) => {
              setSelectedFlag(f);
              generateReport(startDate, endDate, f);
            }}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            selectedDatePreset={selectedDatePreset}
            handleDatePreset={handleDatePreset}
            showCustomDateInput={showCustomDateInput}
            startDate={startDate}
            endDate={endDate}
            setStartDate={setStartDate}
            setEndDate={setEndDate}
            onGenerateReport={() => generateReport()}
            toggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            theme={theme}
            selectedBudget={selectedBudget}
            selectedAccount={selectedAccount}
            FLAGS={FLAGS}
            onRulesChanged={() => generateReport()}
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;
