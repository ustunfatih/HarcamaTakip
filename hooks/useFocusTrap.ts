import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Focus trap + focus return for a dialog/sheet, generalised from the one
 * existing implementation in the codebase (components/ShareWarningModal.tsx,
 * dead code as of D9). On open: remembers what was focused, moves focus into
 * the dialog, cycles Tab/Shift-Tab within it, and — if the dialog is
 * portalled outside #root, so this doesn't inert the dialog along with
 * everything else — marks the app root inert (or aria-hidden, where `inert`
 * isn't supported) so background content is unreachable. On close: restores
 * the original focus.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, isOpen: boolean): void {
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    previousActiveElement.current = document.activeElement as HTMLElement | null;

    const container = containerRef.current;
    if (container) {
      const focusTarget = container.hasAttribute('tabindex')
        ? container
        : container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      focusTarget?.focus();
    }

    // Only inert the app root when the dialog itself lives outside it (i.e.
    // portalled to <body>, the common case here). A dialog rendered inline
    // — a descendant of #root — would inert itself along with everything
    // else if we didn't skip this.
    const appRoot = document.getElementById('root');
    const shouldInertRoot = Boolean(appRoot && container && !appRoot.contains(container));
    const supportsInert = Boolean(appRoot && 'inert' in appRoot);
    if (shouldInertRoot && appRoot) {
      if (supportsInert) {
        (appRoot as HTMLElement & { inert: boolean }).inert = true;
      } else {
        appRoot.setAttribute('aria-hidden', 'true');
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const current = containerRef.current;
      if (!current) return;
      const focusable = Array.from(current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
        .filter((element) => element.tabIndex >= 0
          && !element.matches(':disabled')
          && !element.closest('[inert], [hidden]')
          && element.getClientRects().length > 0
          && getComputedStyle(element).visibility !== 'hidden');
      if (focusable.length === 0) {
        event.preventDefault();
        current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === current || !current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (shouldInertRoot && appRoot) {
        if (supportsInert) {
          (appRoot as HTMLElement & { inert: boolean }).inert = false;
        } else {
          appRoot.removeAttribute('aria-hidden');
        }
      }
      previousActiveElement.current?.focus();
    };
  }, [isOpen, containerRef]);
}
