import React, { lazy, Suspense, useCallback, useEffect, useDeferredValue, useRef, useState } from 'react';
import { inject } from '@vercel/analytics';
import { persistStartupFatalDiagnostic } from './utils';
import { applyTheme, resolveFontPairing, resolveTheme, THEMES, type FontPairingId, type ThemeMode } from './utils/themes';
import { OfflineBanner } from './components/OfflineBanner';
import { RetryableError } from './components/RetryableError';
import { useServiceWorker } from './hooks/useServiceWorker';
import { useIOSInstallPrompt } from './hooks/useIOSInstallPrompt';
import { IOSInstallPrompt } from './components/IOSInstallPrompt';
import Loader from './components/ui/Loader';
import { AppUpdatePrompt, LazyLoadRecoveryCard } from './components/ui/StartupResiliencePrompt';
import { useReportData } from './hooks/useReportData';
import { useApiCacheStatus } from './hooks/useApiCacheStatus';
import ReportConfig from './components/ReportConfig';
import { ReportTabId } from './components/report/mobile/types';
import { Login } from './components/Login';
import { useAuth } from './hooks/useAuth';
// Lazy-loaded so Framer Motion (~120KB) is only bundled when a report is shown
const ReportView = lazy(() => import('./components/ReportView'));

// Initialize Vercel Analytics only for production builds.
if (import.meta.env.PROD) {
  inject();
}

/** Preload lazy tab chunks during browser idle time to eliminate first-switch latency */
const preloadTabChunksOnIdle = () => {
  const preload = () => {
    const nav = window.navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
    const connection = nav.connection;
    const isConstrained = Boolean(
      connection?.saveData ||
      connection?.effectiveType === 'slow-2g' ||
      connection?.effectiveType === '2g'
    );
    if (isConstrained) return;
    import('./components/ReportView').catch(() => {});
  };
  if (typeof requestIdleCallback !== 'undefined') {
    requestIdleCallback(preload, { timeout: 3000 });
  } else {
    setTimeout(preload, 2000);
  }
};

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
  const { isAuthenticated, isLoading: isAuthLoading, error: authError, checkAuth } = useAuth();
  const { isUpdateAvailable, applyUpdate } = useServiceWorker();
  const { shouldShowPrompt, dismissPrompt } = useIOSInstallPrompt();

  const {
    step,
    setStep,
    isLoading,
    isBootstrapping,
    isBackgroundRefreshing,
    error,
    lastError,
    isSharedView,
    budgets,
    accounts,
    selectedBudget,
    selectedAccount,
    selectedFlag,
    reportData,
    reportBrief,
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
    refreshFromLocalSnapshot,
    forceRefresh,
    retry,
    resetView,
  } = useReportData(isAuthenticated);
  const { lastCachedAt, refresh: refreshCacheStatus } = useApiCacheStatus();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [pullStartY, setPullStartY] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState<ReportTabId>('ana');
  // useDeferredValue lets React keep the current filter UI responsive while
  // the heavy report recomputation runs in the background.
  const deferredFlag = useDeferredValue(selectedFlag);
  const hasMountedThemeRef = useRef(false);
  const startupStartedAtRef = useRef(Date.now());
  const [isApplyingUpdate, setIsApplyingUpdate] = useState(false);
  const [isUpdatePromptDismissed, setIsUpdatePromptDismissed] = useState(false);
  // Theme (palette family) and mode (light/dark) are chosen independently;
  // resolveTheme also migrates any pre-redesign id still in localStorage.
  const [{ themeId, themeMode }, setThemeState] = useState<{ themeId: string; themeMode: ThemeMode }>(() => {
    if (typeof window === 'undefined') return { themeId: 'kagit', themeMode: 'light' };
    let savedTheme: string | null = null;
    let savedMode: string | null = null;
    try {
      savedTheme = localStorage.getItem('theme');
      savedMode = localStorage.getItem('themeMode');
    } catch (e) {
      console.warn('Unable to access localStorage for theme preference');
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved = resolveTheme(savedTheme, savedMode, prefersDark);
    return { themeId: resolved.themeId, themeMode: resolved.mode };
  });
  const [fontPairingId, setFontPairingState] = useState<FontPairingId>(() => {
    if (typeof window === 'undefined') return 'geist-signal';
    try {
      return resolveFontPairing(localStorage.getItem('fontPairing'));
    } catch (e) {
      console.warn('Unable to access localStorage for font pairing preference');
      return 'geist-signal';
    }
  });

  const setTheme = useCallback((nextThemeId: string) => {
    setThemeState((current) => ({
      themeId: nextThemeId,
      themeMode: current.themeMode === 'amoled' && !THEMES[nextThemeId]?.amoled ? 'dark' : current.themeMode,
    }));
  }, []);

  const setThemeMode = useCallback((nextMode: ThemeMode) => {
    setThemeState((current) => ({ ...current, themeMode: nextMode }));
  }, []);

  const setFontPairingId = useCallback((nextFontPairingId: FontPairingId) => {
    setFontPairingState(resolveFontPairing(nextFontPairingId));
  }, []);

  useEffect(() => {
    let prev = window.scrollY > 20;
    const onScroll = () => {
      const next = window.scrollY > 20;
      if (next !== prev) { prev = next; setIsScrolled(next); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (step === 2) {
      setActiveTab('ana');
    }
  }, [step]);

  // Preload lazy tab chunks during browser idle after report is shown
  useEffect(() => {
    if (step === 3) {
      preloadTabChunksOnIdle();
    }
  }, [step]);

  // Flush payee edits saved while the device was offline without adding the
  // write queue to the initial bundle.
  useEffect(() => {
    if (!isAuthenticated) return;
    void import('./services/transactionWriteApi').then(({ flushOfflineWrites }) => flushOfflineWrites());
  }, [isAuthenticated]);

  useEffect(() => {
    const root = window.document.documentElement;
    let timer: number | null = null;

    // Apply all theme CSS variables + dark/light class
    applyTheme(themeId, themeMode, fontPairingId);

    if (hasMountedThemeRef.current) {
      root.classList.add('theme-transition');
      timer = window.setTimeout(() => root.classList.remove('theme-transition'), 260);
    }
    hasMountedThemeRef.current = true;
    try {
      localStorage.setItem('theme', themeId);
      localStorage.setItem('themeMode', themeMode);
      localStorage.setItem('fontPairing', fontPairingId);
    } catch (e) {
      console.warn('Unable to save theme preference to localStorage');
    }
    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        root.classList.remove('theme-transition');
      }
    };
  }, [themeId, themeMode, fontPairingId]);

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

  if (isAuthLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader size={48} /></div>;
  }
  if (!isAuthenticated) {
    return <Login initialError={authError} onLoginSuccess={() => { void checkAuth(); }} />;
  }

  return (
    isBootstrapping ? (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="fintech-card"
          style={{
            borderRadius: 28,
            padding: '40px 52px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            minWidth: 290,
            animation: 'bootCardIn 0.65s cubic-bezier(0.34,1.56,0.64,1) both',
          }}
          role="status"
          aria-label="Uygulama yükleniyor"
        >
          {/* App icon */}
          <div
            aria-hidden="true"
            style={{
              width: 68, height: 68, borderRadius: 20,
              background: 'var(--theme-accent, #4A9EBA)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 6px 24px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.4)',
              animation: 'iconPop 0.5s 0.15s cubic-bezier(0.34,1.56,0.64,1) both',
            }}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="7" width="20" height="14" rx="4"/>
              <rect x="14" y="11" width="4" height="4" rx="1.5" fill="white" stroke="none"/>
              <path d="M6 7V5.5A2.5 2.5 0 018.5 3h7A2.5 2.5 0 0118 5.5V7"/>
            </svg>
          </div>

          {/* Wordmark */}
          <div
            style={{
              fontSize: 26, fontWeight: 800, letterSpacing: '-0.04em',
              color: 'var(--theme-text-primary, #0F172A)',
              animation: 'bootFadeUp 0.4s 0.22s ease both',
            }}
          >
            Harcama<span style={{ color: 'var(--theme-accent, #4A9EBA)' }}>Takip</span>
          </div>

          {/* Divider */}
          <div
            aria-hidden="true"
            style={{
              width: '100%', height: 1,
              background: 'rgba(128,128,128,0.18)',
              animation: 'bootFadeUp 0.4s 0.3s ease both',
            }}
          />

          {/* Spinner */}
          <div style={{ animation: 'bootFadeUp 0.4s 0.36s ease both' }}>
            <Loader size={44} />
          </div>

          {/* Caption */}
          <p style={{
            fontSize: '10.5px', fontWeight: 600, letterSpacing: '0.13em',
            textTransform: 'uppercase',
            color: 'var(--theme-text-secondary, #64748B)',
            animation: 'bootFadeUp 0.4s 0.5s ease both, pulseText 2.4s 1s ease-in-out infinite',
          }}>
            Bütçeniz yükleniyor…
          </p>
        </div>
      </div>
    ) : <div className="min-h-screen font-sans overflow-x-hidden">
      {/* Offline Status Banner */}
      <OfflineBanner
        lastCachedAt={lastCachedAt}
        onRetry={async () => {
          await generateReport();
          refreshCacheStatus();
        }}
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
          <Suspense fallback={
            <div className="flex items-center justify-center p-12">
              <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            </div>
          }>
          <ReportView
            reportData={reportData}
            reportBrief={reportBrief}
            isLoading={isLoading}
            isBackgroundRefreshing={isBackgroundRefreshing}
            error={error}
            isSharedView={isSharedView}
            handleRefresh={async () => {
              if (isRefreshing || isLoading || isSharedView) return;
              setIsRefreshing(true);
              await forceRefresh();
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
                await forceRefresh();
                setIsRefreshing(false);
              }
              setPullDistance(0);
            }}
            isScrolled={isScrolled}
            setStep={setStep}
            selectedFlag={deferredFlag}
            handleFlagChange={(f) => {
              setSelectedFlag(f);
              generateReport(startDate, endDate, f, undefined, undefined, undefined, true);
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
            toggleTheme={setTheme}
            theme={themeId}
            themeMode={themeMode}
            setThemeMode={setThemeMode}
            fontPairingId={fontPairingId}
            setFontPairingId={setFontPairingId}
            selectedBudget={selectedBudget}
            selectedAccount={selectedAccount}
            FLAGS={FLAGS}
          />
          </Suspense>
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
