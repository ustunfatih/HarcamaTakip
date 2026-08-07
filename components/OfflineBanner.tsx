import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, X } from 'lucide-react';

interface OfflineBannerProps {
  /** Optional: Show last cached timestamp */
  lastCachedAt?: Date | null;
  /** Optional: Callback when user requests refresh */
  onRetry?: () => void;
}

/**
 * Banner component displayed when the app is offline.
 * Shows offline status and option to retry connection.
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  lastCachedAt,
  onRetry,
}) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setIsDismissed(false);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setIsDismissed(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = async () => {
    setIsRetrying(true);

    // Probe a path that is not SW-cached to avoid cached false-positives.
    try {
      await fetch(`/__connectivity_probe__?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'x-connectivity-probe': '1',
        },
      });
      setIsOnline(true);
      onRetry?.();
    } catch {
      // Still offline
      setIsOnline(false);
    } finally {
      setIsRetrying(false);
    }
  };

  const formatLastCached = (date: Date | null | undefined): string => {
    if (!date) return '';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    return `${diffDays} gün önce`;
  };

  // Don't show if online or dismissed
  if (isOnline || isDismissed) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[200] animate-slide-down" role="status" aria-live="polite">
      <div className="py-3 shadow-lg" style={{ background: 'var(--ledger-warn)', color: 'var(--ledger-bg)' }}>
        <div className="content-wrap flex items-center justify-between gap-3">
          {/* Status Icon and Message */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: 'color-mix(in srgb, var(--ledger-bg) 22%, transparent)' }}>
              <WifiOff size={16} />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm">Çevrimdışı Mod</p>
              {lastCachedAt && (
                <p className="text-xs truncate" style={{ opacity: 0.78 }}>
                  Son güncelleme: {formatLastCached(lastCachedAt)}
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Retry Button */}
            <button
              onClick={handleRetry}
              disabled={isRetrying}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all active:scale-95 disabled:opacity-50"
              style={{ background: 'color-mix(in srgb, var(--ledger-bg) 22%, transparent)' }}
            >
              <RefreshCw size={14} className={isRetrying ? 'animate-spin' : ''} />
              {isRetrying ? 'Deneniyor...' : 'Yeniden Dene'}
            </button>

            {/* Dismiss Button */}
            <button
              onClick={() => setIsDismissed(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
              style={{ background: 'color-mix(in srgb, var(--ledger-bg) 22%, transparent)' }}
              aria-label="Kapat"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfflineBanner;
