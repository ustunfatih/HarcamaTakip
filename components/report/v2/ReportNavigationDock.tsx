import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Keep viewport-fixed navigation outside the report's scrolling and glass layers. */
export function ReportNavigationDock({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="ht3-navigation-dock">{children}</div>,
    document.body
  );
}
