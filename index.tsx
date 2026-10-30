import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { getStartupFatalDiagnostic, persistStartupFatalDiagnostic } from './utils';
import { initWebVitals } from './utils/webVitals';
import { installBetaWriteGuard } from './config/channel';

installBetaWriteGuard();

interface RootErrorBoundaryProps {
  children: React.ReactNode;
}

interface RootErrorBoundaryState {
  error: Error | null;
  referenceCode: string | null;
  copyStatus: 'idle' | 'success' | 'error';
}

class RootErrorBoundary extends React.Component<RootErrorBoundaryProps, RootErrorBoundaryState> {
  private copyFeedbackTimer: number | null = null;

  state: RootErrorBoundaryState = {
    error: null,
    referenceCode: getStartupFatalDiagnostic()?.referenceCode ?? null,
    copyStatus: 'idle',
  };

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return { error, referenceCode: null, copyStatus: 'idle' };
  }

  componentDidCatch(error: Error): void {
    const path = typeof window === 'undefined' ? 'unknown' : window.location.pathname;
    const timestamp = new Date().toISOString();
    const diagnostic = persistStartupFatalDiagnostic({
      source: 'root-boundary',
      message: error.message || 'Unknown error',
      isChunkLoadError: false,
      path,
      timestamp,
    });

    this.setState({ referenceCode: diagnostic?.referenceCode ?? null });
  }

  componentWillUnmount(): void {
    if (this.copyFeedbackTimer !== null) {
      window.clearTimeout(this.copyFeedbackTimer);
    }
  }

  private setCopyStatus(status: 'success' | 'error'): void {
    if (this.copyFeedbackTimer !== null) {
      window.clearTimeout(this.copyFeedbackTimer);
    }
    this.setState({ copyStatus: status });
    this.copyFeedbackTimer = window.setTimeout(() => {
      this.setState({ copyStatus: 'idle' });
      this.copyFeedbackTimer = null;
    }, 2000);
  }

  private async handleCopyDiagnostic(): Promise<void> {
    const referenceCode = this.state.referenceCode;
    if (!referenceCode) return;

    const diagnostic = getStartupFatalDiagnostic();
    const parts = [`Referans kodu: ${referenceCode}`];
    if (diagnostic?.timestamp) parts.push(`Zaman: ${diagnostic.timestamp}`);
    if (diagnostic?.path) parts.push(`Yol: ${diagnostic.path}`);
    if (diagnostic?.source) parts.push(`Kaynak: ${diagnostic.source}`);
    if (diagnostic?.message) parts.push(`Mesaj: ${diagnostic.message}`);
    const text = parts.join('\n');

    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        this.setCopyStatus('error');
        return;
      }
      await navigator.clipboard.writeText(text);
      this.setCopyStatus('success');
    } catch {
      this.setCopyStatus('error');
    }
  }

  render(): React.ReactNode {
    if (this.state.error) {
      const copyButtonLabel =
        this.state.copyStatus === 'success'
          ? 'Kopyalandı'
          : this.state.copyStatus === 'error'
            ? 'Kopyalanamadı'
            : 'Diagnostiği Kopyala';

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] dark:bg-black px-6">
          <div className="max-w-md text-center">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Uygulama yüklenemedi</h1>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              Beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin.
            </p>
            {this.state.referenceCode && (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Referans kodu: <span className="font-mono">{this.state.referenceCode}</span>
              </p>
            )}
            <button
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black"
              type="button"
              onClick={() => window.location.reload()}
            >
              Yeniden Dene
            </button>
            {this.state.referenceCode && (
              <button
                className="mt-3 inline-flex items-center justify-center rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black"
                type="button"
                onClick={() => {
                  void this.handleCopyDiagnostic();
                }}
              >
                {copyButtonLabel}
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
initWebVitals();
root.render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
