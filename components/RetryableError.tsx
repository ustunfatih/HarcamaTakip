import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, RefreshCw, WifiOff, Clock, Key, ServerCrash } from 'lucide-react';

interface RetryableErrorProps {
  error: Error | string;
  onRetry: () => void;
  isRetrying?: boolean;
  onAuthReset?: () => void;
  autoRetryOnRateLimit?: boolean;
}

/**
 * Error display component with retry functionality.
 * Displays different UI based on error type (auth, network, timeout, etc.)
 */
export const RetryableError: React.FC<RetryableErrorProps> = ({
  error,
  onRetry,
  isRetrying = false,
  onAuthReset,
  autoRetryOnRateLimit = false,
}) => {
  const [countdown, setCountdown] = useState<number | null>(null);
  const hasAutoRetriedRef = useRef(false);
  const errorMessage = typeof error === 'string' ? error : error.message;
  const errorName = typeof error === 'string' ? 'Error' : error.name;

  // Determine error type for appropriate UI
  const isAuthError = errorName === 'AuthError' || errorMessage.includes('401');
  const isTimeoutError = errorName === 'TimeoutError' || errorMessage.includes('zaman aşımı');
  const isNetworkError = errorName === 'NetworkError' || errorMessage.includes('Bağlantı');
  const isRateLimitError = errorName === 'RateLimitError';

  // Extract retry after time for rate limit errors
  useEffect(() => {
    hasAutoRetriedRef.current = false;
  }, [errorMessage, errorName]);

  useEffect(() => {
    if (isRateLimitError && typeof error !== 'string' && 'retryAfter' in error) {
      const retryAfter = (error as any).retryAfter || 60;
      setCountdown(retryAfter);

      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [error, isRateLimitError]);

  useEffect(() => {
    if (!isRateLimitError || !autoRetryOnRateLimit) return;
    if (countdown === 0 && !isRetrying && !hasAutoRetriedRef.current) {
      hasAutoRetriedRef.current = true;
      onRetry();
      setCountdown(null);
    }
  }, [autoRetryOnRateLimit, countdown, isRateLimitError, isRetrying, onRetry]);

  // Get error icon based on type
  const getErrorIcon = () => {
    if (isAuthError) return <Key className="text-red-500" size={32} />;
    if (isTimeoutError) return <Clock className="text-orange-500" size={32} />;
    if (isNetworkError) return <WifiOff className="text-amber-500" size={32} />;
    if (isRateLimitError) return <ServerCrash className="text-teal-500" size={32} />;
    return <AlertCircle className="text-red-500" size={32} />;
  };

  // Get error title based on type
  const getErrorTitle = () => {
    if (isAuthError) return 'Oturum Hatası';
    if (isTimeoutError) return 'Zaman Aşımı';
    if (isNetworkError) return 'Bağlantı Hatası';
    if (isRateLimitError) return 'Çok Fazla İstek';
    return 'Bir Hata Oluştu';
  };

  // Get helpful hint based on error type
  const getErrorHint = () => {
    if (isAuthError) {
      return 'Sunucu erişimi doğrulanamadı. Lütfen yapılandırmayı kontrol edin.';
    }
    if (isTimeoutError) {
      return 'Sunucu yanıt vermedi. İnternet bağlantınızı kontrol edin.';
    }
    if (isNetworkError) {
      return 'İnternet bağlantınızı kontrol edin ve tekrar deneyin.';
    }
    if (isRateLimitError) {
      return countdown
        ? `${countdown} saniye sonra otomatik olarak tekrar denenecek.`
        : 'Bir süre bekleyip tekrar deneyin.';
    }
    return 'Sorun devam ederse sayfayı yenileyin.';
  };

  // Can retry? Auth errors typically can't be retried without user action
  const canRetry = !isAuthError && countdown === null;

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center" role="alert" aria-live="assertive" aria-busy={isRetrying}>
      {/* Icon with background */}
      <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-zinc-800 flex items-center justify-center mb-4">
        {getErrorIcon()}
      </div>

      {/* Title */}
      <h3 className="text-xl font-black text-[#191919] dark:text-white mb-2">
        {getErrorTitle()}
      </h3>

      {/* Error message */}
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 max-w-xs">
        {errorMessage}
      </p>

      {/* Helpful hint */}
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-6 max-w-xs">
        {getErrorHint()}
      </p>

      {/* Countdown for rate limit */}
      {isRateLimitError && countdown !== null && (
        <div className="mb-4 px-4 py-2 bg-teal-100 dark:bg-teal-900/30 rounded-full">
          <span className="text-sm font-bold text-teal-600 dark:text-teal-400">
            Bekleniyor: {countdown}s
          </span>
        </div>
      )}

      {/* Retry button */}
      {canRetry && (
        <button
          onClick={onRetry}
          disabled={isRetrying}
          className={`
            flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm
            transition-all active:scale-95
            ${isRetrying
              ? 'bg-gray-100 dark:bg-zinc-800 text-gray-400 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/30'
            }
          `}
        >
          <RefreshCw size={18} className={isRetrying ? 'animate-spin' : ''} />
          {isRetrying ? 'Deneniyor...' : 'Tekrar Dene'}
        </button>
      )}

      {/* Auth error: Go back button */}
      {isAuthError && (
        <button
          onClick={() => onAuthReset ? onAuthReset() : window.location.reload()}
          className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm bg-blue-500 hover:bg-blue-600 text-white shadow-lg shadow-blue-500/30 transition-all active:scale-95"
        >
          Yeniden Giriş Yap
        </button>
      )}
    </div>
  );
};

export default RetryableError;
