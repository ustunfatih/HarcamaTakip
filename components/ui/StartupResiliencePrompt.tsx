import React from 'react';

interface LazyLoadRecoveryCardProps {
  message: string;
  onReload: () => void;
}

export const LazyLoadRecoveryCard: React.FC<LazyLoadRecoveryCardProps> = ({
  message,
  onReload,
}) => (
  <div className="min-h-screen flex items-center justify-center px-4 bg-[#F5F5F7] dark:bg-black">
    <div className="w-full max-w-md rounded-2xl border border-gray-200/80 dark:border-gray-700/70 bg-white/90 dark:bg-gray-900/85 shadow-lg p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Sayfa Yuklenemedi</h2>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{message}</p>
      <button
        type="button"
        onClick={onReload}
        className="mt-4 inline-flex items-center justify-center rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-500 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
      >
        Uygulamayi Yenile
      </button>
    </div>
  </div>
);

interface AppUpdatePromptProps {
  isVisible: boolean;
  isApplying: boolean;
  onApply: () => void;
  onDismiss: () => void;
}

export const AppUpdatePrompt: React.FC<AppUpdatePromptProps> = ({
  isVisible,
  isApplying,
  onApply,
  onDismiss,
}) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-4 sm:w-[min(360px,calc(100vw-2rem))]">
      <div className="rounded-xl border border-gray-200/80 dark:border-gray-700/70 bg-white/95 dark:bg-gray-900/95 p-4 shadow-xl backdrop-blur">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Yeni surum hazir</p>
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">Guncelleme icin uygulamayi yeniden yukleyin.</p>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onApply}
            disabled={isApplying}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isApplying ? 'Guncelleniyor...' : 'Guncelle'}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex items-center justify-center rounded-lg px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Sonra
          </button>
        </div>
      </div>
    </div>
  );
};
