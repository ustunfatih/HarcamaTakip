import React, { Suspense, useEffect, useRef, useState } from 'react';
import { compressData, downloadHtmlFile, persistStartupFatalDiagnostic } from './utils';
import { generateStandaloneHtml } from './services/htmlGenerator';
import { ShareWarningModal } from './components/ShareWarningModal';
import { OfflineBanner } from './components/OfflineBanner';
import { RetryableError } from './components/RetryableError';
import { useServiceWorker } from './hooks/useServiceWorker';
import { useIOSInstallPrompt } from './hooks/useIOSInstallPrompt';
import { IOSInstallPrompt } from './components/IOSInstallPrompt';
import { Loader } from './components/ui';
import { AppUpdatePrompt, LazyLoadRecoveryCard } from './components/ui/StartupResiliencePrompt';
import { useReportData } from './hooks/useReportData';
import { useApiCacheStatus } from './hooks/useApiCacheStatus';
import ReportConfig from './components/ReportConfig';
import ReportView from './components/ReportView';
import { useAuth } from './hooks/useAuth';
const Login = React.lazy(() => import('./components/Login').then((module) => ({ default: module.Login })));

const FLAGS = [
  { value: '', label: 'Tümü', color: 'filter-gradient-all', icon: '👥' },
  { value: 'orange', label: 'Barış', color: 'filter-gradient-baris', icon: '👨🏼' },
  { value: 'purple', label: 'Şengül', color: 'filter-gradient-sengul', icon: '👸' },
  { value: 'fatih', label: 'Fatih', color: 'filter-gradient-fatih', icon: '👨🏻' },
];

const STARTUP_FATAL_WINDOW_MS = 30_000;
const CHUNK_RELOAD_GUARD_KEY = 'app:chunk-reload-attempt-count';
const MAX_CHUNK_RELOAD_ATTEMPTS = 1;

const CHUNK_ERROR_SIGNATURES = [
  'chunkloaderror',
  'loading chunk',
  'dynamically imported module',
  'importing a module script failed',
  'failed to fetch dynamically imported module',
];

type StartupFatalSource = 'error' | 'unhandledrejection' | 'chunk-load';

const isErrorWithMessage = (value: unknown): value is { message: unknown } => (
  typeof value === 'object' && value !== null && 'message' in value
);

const normalizeText = (value: string): string => value.replace(/\s+/g, ' ').trim().slice(0, 240);

const toSafeErrorMessage = (value: unknown): string => {
  if (value instanceof Error) {
    return normalizeText(value.message || 'Unknown error');
  }
  if (typeof value === 'string') {
    return normalizeText(value);
  }
  if (isErrorWithMessage(value)) {
    const message = value.message;
    if (typeof message === 'string') {
      return normalizeText(message);
    }
  }
  return 'Unknown error';
};

const isChunkLoadError = (value: unknown): boolean => {
  const message = toSafeErrorMessage(value).toLowerCase();
  return CHUNK_ERROR_SIGNATURES.some((signature) => message.includes(signature));
};

const logStartupFatal = (source: StartupFatalSource, reason: unknown, startupStartedAt: number): void => {
  const isWithinStartupWindow = Date.now() - startupStartedAt <= STARTUP_FATAL_WINDOW_MS;
  if (!isWithinStartupWindow) return;

  const path = typeof window === 'undefined' ? 'unknown' : window.location.pathname;
  const message = toSafeErrorMessage(reason);
  const timestamp = new Date().toISOString();
  const chunkLoad = isChunkLoadError(reason);
  const diagnostic = persistStartupFatalDiagnostic({
    source,
    message,
    isChunkLoadError: chunkLoad,
    path,
    timestamp,
  });

  console.error('[startup-fatal]', {
    source,
    message,
    isChunkLoadError: chunkLoad,
    path,
    timestamp,
    referenceCode: diagnostic?.referenceCode ?? null,
  });
};

interface LazyImportErrorBoundaryProps {
  children: React.ReactNode;
  resetKey: string;
  onChunkLoadError: (error: Error) => void;
  fallback: (error: Error) => React.ReactNode;
}

interface LazyImportErrorBoundaryState {
  error: Error | null;
}

class LazyImportErrorBoundary extends React.Component<LazyImportErrorBoundaryProps, LazyImportErrorBoundaryState> {
  state: LazyImportErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): LazyImportErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error): void {
    if (isChunkLoadError(error)) {
      this.props.onChunkLoadError(error);
    }
  }

  componentDidUpdate(prevProps: LazyImportErrorBoundaryProps): void {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return this.props.fallback(this.state.error);
    }
    return this.props.children;
  }
}

const App: React.FC = () => {
  // Authentication check - show login if not authenticated
  const { isAuthenticated, isLoading: isAuthLoading, login, authMode } = useAuth();

  const { isUpdateAvailable, applyUpdate } = useServiceWorker();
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
  const startupStartedAtRef = useRef(Date.now());
  const [isApplyingUpdate, setIsApplyingUpdate] = useState(false);
  const [isUpdatePromptDismissed, setIsUpdatePromptDismissed] = useState(false);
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
    const themeColorMeta = window.document.querySelector('meta[name="theme-color"]');
    const colorSchemeMeta = window.document.querySelector('meta[name="color-scheme"]');
    let timer: number | null = null;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#1C1C1E' : '#F7FAFF');
    }
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', theme);
    }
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
      if (timer !== null) {
        window.clearTimeout(timer);
        root.classList.remove('theme-transition');
      }
    };
  }, [theme]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const reason: unknown = event.error ?? event.message;
      logStartupFatal('error', reason, startupStartedAtRef.current);
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      logStartupFatal('unhandledrejection', event.reason, startupStartedAtRef.current);
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  useEffect(() => {
    if (isUpdateAvailable) {
      setIsUpdatePromptDismissed(false);
    }
  }, [isUpdateAvailable]);

  const handleReloadApp = () => {
    window.location.reload();
  };

  const handleChunkLoadError = (chunkError: Error) => {
    logStartupFatal('chunk-load', chunkError, startupStartedAtRef.current);
    try {
      const rawAttemptCount = sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY);
      const currentAttemptCount = rawAttemptCount ? Number.parseInt(rawAttemptCount, 10) : 0;

      if (!Number.isNaN(currentAttemptCount) && currentAttemptCount < MAX_CHUNK_RELOAD_ATTEMPTS) {
        sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(currentAttemptCount + 1));
        window.location.reload();
      }
    } catch {
      console.warn('Unable to access sessionStorage for lazy-load recovery');
    }
  };

  const handleApplyUpdate = () => {
    if (isApplyingUpdate) return;
    setIsApplyingUpdate(true);
    applyUpdate();

    window.setTimeout(() => {
      setIsApplyingUpdate(false);
    }, 4000);
  };

  const renderLazyLoadFallback = (lazyError: Error): React.ReactNode => (
    <LazyLoadRecoveryCard
      message={isChunkLoadError(lazyError)
        ? 'Gerekli uygulama dosyalari yuklenemedi. Uygulamayi yenileyip tekrar deneyin.'
        : 'Beklenmeyen bir yukleme hatasi olustu. Uygulamayi yenileyip tekrar deneyin.'}
      onReload={handleReloadApp}
    />
  );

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

  // Show loading spinner while checking authentication
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black">
        <div className="text-center flex flex-col items-center">
          <Loader size={64} />
          <p className="mt-8 text-sm font-bold text-gray-500">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Show login if not authenticated
  if (authMode === 'enabled' && !isAuthenticated) {
    return (
      <Suspense
        fallback={(
          <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black">
            <div className="text-center flex flex-col items-center">
              <Loader size={64} />
              <p className="mt-8 text-sm font-bold text-gray-500">Giriş ekranı hazırlanıyor...</p>
            </div>
          </div>
        )}
      >
        <Login onLoginSuccess={login} />
      </Suspense>
    );
  }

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
      {lastError && (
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
        <LazyImportErrorBoundary
          resetKey={`step-${step}`}
          onChunkLoadError={handleChunkLoadError}
          fallback={renderLazyLoadFallback}
        >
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
        </LazyImportErrorBoundary>
      )}
      {step === 3 && !lastError && (
        <LazyImportErrorBoundary
          resetKey={`step-${step}`}
          onChunkLoadError={handleChunkLoadError}
          fallback={renderLazyLoadFallback}
        >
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
        </LazyImportErrorBoundary>
      )}
      {step !== 2 && step !== 3 && !lastError && (
        <LazyLoadRecoveryCard
          message="Uygulama beklenmeyen bir duruma gecti. Yenileyip tekrar deneyin."
          onReload={handleReloadApp}
        />
      )}

      <AppUpdatePrompt
        isVisible={isUpdateAvailable && !isUpdatePromptDismissed}
        isApplying={isApplyingUpdate}
        onApply={handleApplyUpdate}
        onDismiss={() => setIsUpdatePromptDismissed(true)}
      />
    </div>
  );
};

export default App;
