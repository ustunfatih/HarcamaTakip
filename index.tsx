import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { getStartupFatalDiagnostic, persistStartupFatalDiagnostic } from './utils';

interface RootErrorBoundaryProps {
  children: React.ReactNode;
}

interface RootErrorBoundaryState {
  error: Error | null;
  referenceCode: string | null;
}

class RootErrorBoundary extends React.Component<RootErrorBoundaryProps, RootErrorBoundaryState> {
  state: RootErrorBoundaryState = {
    error: null,
    referenceCode: getStartupFatalDiagnostic()?.referenceCode ?? null,
  };

  static getDerivedStateFromError(error: Error): RootErrorBoundaryState {
    return { error, referenceCode: null };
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

  render(): React.ReactNode {
    if (this.state.error) {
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
root.render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
