import { useState, useEffect } from 'react';

interface IOSInstallPromptState {
  isIOS: boolean;
  isInStandaloneMode: boolean;
  shouldShowPrompt: boolean;
  dismissPrompt: (permanently?: boolean) => void;
}

const STORAGE_KEY = 'ios-install-prompt-last-shown';
const PERMANENT_DISMISS_KEY = 'ios-install-prompt-permanently-dismissed';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const useIOSInstallPrompt = (): IOSInstallPromptState => {
  const [shouldShowPrompt, setShouldShowPrompt] = useState(false);

  // Detect if device is iOS
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;

  // Check if already running in standalone mode (already installed)
  const isInStandaloneMode = 'standalone' in window.navigator && (window.navigator as any).standalone;

  useEffect(() => {
    // Don't show if not iOS or already installed
    if (!isIOS || isInStandaloneMode) {
      return;
    }

    // Check if permanently dismissed
    try {
      const permanentlyDismissed = localStorage.getItem(PERMANENT_DISMISS_KEY);
      if (permanentlyDismissed === 'true') {
        return;
      }

      // Check last shown date
      const lastShown = localStorage.getItem(STORAGE_KEY);
      const now = Date.now();

      if (!lastShown) {
        // First time user - show after 3 seconds delay
        const timer = setTimeout(() => {
          setShouldShowPrompt(true);
        }, 3000);
        return () => clearTimeout(timer);
      }

      const lastShownDate = new Date(lastShown).getTime();
      const daysSinceLastShown = (now - lastShownDate) / SEVEN_DAYS_MS;

      // Show if 7 days have passed
      if (daysSinceLastShown >= 1) {
        const timer = setTimeout(() => {
          setShouldShowPrompt(true);
        }, 3000);
        return () => clearTimeout(timer);
      }
    } catch (error) {
      // localStorage might not be available in private browsing
      console.warn('localStorage not available for install prompt tracking:', error);
    }
  }, [isIOS, isInStandaloneMode]);

  const dismissPrompt = (permanently = false) => {
    setShouldShowPrompt(false);

    try {
      if (permanently) {
        localStorage.setItem(PERMANENT_DISMISS_KEY, 'true');
      } else {
        // Store current timestamp for 7-day tracking
        localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      }
    } catch (error) {
      console.warn('Could not save install prompt preference:', error);
    }
  };

  return {
    isIOS,
    isInStandaloneMode,
    shouldShowPrompt,
    dismissPrompt,
  };
};
