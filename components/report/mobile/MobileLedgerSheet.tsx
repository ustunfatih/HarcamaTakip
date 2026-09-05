import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useModalOpen } from '../../../hooks/useModalOpen';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { DURATION, EASE } from '../desktop/ledgerMotion';

interface MobileLedgerSheetProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Ledger-styled bottom sheet: scrim + grabber + rounded panel that slides up,
 * matching the sheets in the redesign prototype. Theming comes entirely from
 * the --ledger-* custom properties so every theme is covered.
 */
export const MobileLedgerSheet: React.FC<MobileLedgerSheetProps> = ({
  isOpen,
  title,
  onClose,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  // Stays true through the close animation so the tab bar doesn't pop back in
  // before the exit finishes (hooks/useModalOpen.ts hides it while this is true).
  const [isPresent, setIsPresent] = useState(isOpen);
  useModalOpen(isPresent);

  useEffect(() => {
    if (isOpen) setIsPresent(true);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useFocusTrap(panelRef, isOpen);

  const handleDragEnd = (_event: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose();
  };

  if (typeof document === 'undefined' || (!isOpen && !isPresent)) return null;

  return createPortal(
    <AnimatePresence onExitComplete={() => setIsPresent(false)}>
      {isOpen ? (
        <div className="fixed inset-0 z-[120]">
          <motion.button
            type="button"
            aria-label="Kapat"
            onClick={onClose}
            className="absolute inset-0"
            style={{ background: 'rgba(0,0,0,0.35)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: DURATION.standard, ease: 'easeOut' } }}
            exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeIn' } }}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className="absolute inset-x-0 bottom-0"
            style={{
              // The panel takes focus only to scope Escape and screen readers; it is
              // not an interactive control, so it should not paint a focus ring.
              outline: 'none',
              background: 'var(--ledger-bg)',
              borderRadius: 'var(--ledger-mobile-sheet-radius) var(--ledger-mobile-sheet-radius) 0 0',
              padding: '10px max(var(--ledger-mobile-gutter), env(safe-area-inset-left, 0px)) max(24px, env(safe-area-inset-bottom, 0px)) max(var(--ledger-mobile-gutter), env(safe-area-inset-right, 0px))',
              maxHeight: '86dvh',
              overflowY: 'auto',
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0, transition: { duration: DURATION.sheet, ease: EASE.sheet } }}
            exit={{ y: '100%', transition: { duration: DURATION.standard, ease: 'easeIn' } }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={handleDragEnd}
          >
            <div
              aria-hidden="true"
              style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--ledger-hairline)', margin: '0 auto 12px' }}
            />
            <div
              style={{
                fontFamily: 'var(--mobile-display-font, var(--font-title))',
                fontSize: 16,
                fontWeight: 800,
                color: 'var(--ledger-ink-1)',
                marginBottom: 10,
              }}
            >
              {title}
            </div>
            {children}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
};
