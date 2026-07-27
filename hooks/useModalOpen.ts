import { useEffect } from 'react';

let openCount = 0;

/**
 * Marks the document while a modal sheet is on screen, so chrome that lives
 * outside the sheet's DOM subtree — chiefly the fixed bottom tab bar, which is
 * portalled straight to <body> — can get out of the way.
 *
 * A z-index alone is not enough in practice: the tab bar is a sibling of the
 * app root, and any transformed ancestor between the root and a sheet turns
 * that sheet's z-index into a local one, letting the tab bar paint over the
 * sheet's footer. Hiding it outright is unambiguous, and it also stops the bar
 * being tappable behind a modal.
 *
 * Refcounted so stacked sheets don't clear the flag early.
 */
export const useModalOpen = (isOpen: boolean): void => {
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    openCount += 1;
    document.body.dataset.modalOpen = 'true';
    return () => {
      openCount = Math.max(0, openCount - 1);
      if (openCount === 0) delete document.body.dataset.modalOpen;
    };
  }, [isOpen]);
};
