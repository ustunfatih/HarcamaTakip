import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Keep viewport-fixed navigation outside the report's scrolling and glass layers. */
export function ReportNavigationDock({ children, compactOnly = false }: { children: ReactNode; compactOnly?: boolean }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className={`ht3-navigation-dock${compactOnly ? " ht4-compact-dock" : ""}`}>{children}</div>,
    document.body
  );
}
