import React, { Suspense } from 'react';
import { useModalOpen } from '../../../hooks/useModalOpen';
import { usePresence } from '../../../hooks/usePresence';
import { LazyGlassSheet } from '../../ui/glass/LazyGlass';

interface MobileLedgerSheetProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Bottom sheet shared by the report's pickers, drawn as a Liquid Glass sheet
 * (Glisse). Glisse handles the grabber, drag-to-close, Escape, focus and the
 * dimming layer; the --ledger-* tokens still theme what goes inside it.
 */
export const MobileLedgerSheet: React.FC<MobileLedgerSheetProps> = ({
  isOpen,
  title,
  onClose,
  children,
}) => {
  // Stays mounted through Glisse's exit animation so the tab bar doesn't pop
  // back in before it finishes (hooks/useModalOpen.ts hides it while true).
  const { mounted } = usePresence(isOpen, 260);
  useModalOpen(mounted);

  if (!mounted) return null;

  return (
    <Suspense fallback={null}>
      <LazyGlassSheet isOpen={isOpen} title={title} onClose={onClose}>
        {children}
      </LazyGlassSheet>
    </Suspense>
  );
};
