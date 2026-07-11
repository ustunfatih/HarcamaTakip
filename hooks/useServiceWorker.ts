import { useEffect, useState, useCallback } from 'react';

interface ServiceWorkerState {
  isSupported: boolean;
  isRegistered: boolean;
  isUpdateAvailable: boolean;
  registration: ServiceWorkerRegistration | null;
}

/**
 * Hook to manage service worker registration and updates
 */
export const useServiceWorker = () => {
  const isProduction = import.meta.env.PROD;

  const [state, setState] = useState<ServiceWorkerState>({
    isSupported: 'serviceWorker' in navigator,
    isRegistered: false,
    isUpdateAvailable: false,
    registration: null,
  });

  // Register service worker on mount
  useEffect(() => {
    if (!state.isSupported) return;

    // Only enable SW in production to avoid stale cache issues during development.
    if (!isProduction) {
      navigator.serviceWorker.getRegistrations()
        .then((registrations) => {
          registrations.forEach((registration) => registration.unregister());
        })
        .catch(() => {});
      return;
    }

    let updateIntervalId: number | null = null;

    const registerSW = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
        });

        setState((prev) => ({
          ...prev,
          isRegistered: true,
          registration,
        }));

        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                // New version available
                setState((prev) => ({
                  ...prev,
                  isUpdateAvailable: true,
                }));
              }
            });
          }
        });

        // Check for updates periodically (every 30 minutes)
        updateIntervalId = window.setInterval(() => {
          registration.update();
        }, 30 * 60 * 1000);

        console.log('[SW] Service worker registered successfully');
      } catch (error) {
        console.error('[SW] Service worker registration failed:', error);
      }
    };

    // Register after page load
    if (document.readyState === 'complete') {
      registerSW();
    } else {
      window.addEventListener('load', registerSW);
    }

    return () => {
      if (updateIntervalId !== null) {
        window.clearInterval(updateIntervalId);
      }
      window.removeEventListener('load', registerSW);
    };
  }, [isProduction, state.isSupported]);

  // Apply update by reloading
  const applyUpdate = useCallback(() => {
    const waiting = state.registration?.waiting;
    if (waiting) {
      // Tell the waiting service worker to take over, then reload
      waiting.postMessage('skipWaiting');
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      }, { once: true });
      // Fallback in case controllerchange never fires
      window.setTimeout(() => window.location.reload(), 3000);
      return;
    }
    // sw.js self-activates via skipWaiting(), so there is usually no waiting
    // worker by the time the user taps "Güncelle" — a plain reload applies it.
    window.location.reload();
  }, [state.registration]);

  // Clear API cache
  const clearCache = useCallback(async () => {
    if (!navigator.serviceWorker.controller) return;

    return new Promise<void>((resolve) => {
      if (!navigator.serviceWorker.controller) {
        resolve();
        return;
      }

      const messageChannel = new MessageChannel();

      messageChannel.port1.onmessage = () => {
        resolve();
      };

      navigator.serviceWorker.controller.postMessage('clearApiCache', [
        messageChannel.port2,
      ]);
    });
  }, []);

  return {
    ...state,
    applyUpdate,
    clearCache,
  };
};

export default useServiceWorker;
