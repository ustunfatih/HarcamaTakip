import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useModalOpen } from '../../../hooks/useModalOpen';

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
  useModalOpen(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) panelRef.current?.focus();
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[120]">
      <button
        type="button"
        aria-label="Kapat"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in"
        style={{ background: 'rgba(0,0,0,0.35)' }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="ledger-sheet-up absolute inset-x-0 bottom-0"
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
      </div>
    </div>,
    document.body
  );
};
