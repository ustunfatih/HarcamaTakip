import React, { Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModalOpen } from '../../../hooks/useModalOpen';
import { useFocusTrap } from '../../../hooks/useFocusTrap';
import { usePresence } from '../../../hooks/usePresence';
import { useIsCamStyle } from '../../../hooks/useIsCamStyle';
import { LazyCamSheet } from '../v2/cam/lazy';

interface MobileLedgerSheetProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Ledger-styled bottom sheet: scrim + grabber + rounded panel that slides up,
 * matching the sheets in the redesign prototype. Theming comes entirely from
 * the --ledger-* custom properties so every theme is covered. Enter/exit are
 * CSS transitions (see web-v2.css); the grabber and title drag the sheet down.
 */
export const MobileLedgerSheet: React.FC<MobileLedgerSheetProps> = ({
  isOpen,
  title,
  onClose,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  // Stays mounted through the exit transition so the tab bar doesn't pop back in
  // before it finishes (hooks/useModalOpen.ts hides it while this is true).
  const { mounted, visible } = usePresence(isOpen, 260);
  useModalOpen(mounted);
  // Cam style: Glisse's Liquid Glass sheet handles drag, Escape, focus and the
  // scrim itself, so the hand-rolled behaviour below is switched off.
  const isCam = useIsCamStyle();

  useEffect(() => {
    if (!isOpen || isCam) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isCam, onClose]);

  useFocusTrap(panelRef, isOpen && !isCam);

  const onDragStart = (event: React.PointerEvent) => {
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onDragMove = (event: React.PointerEvent) => {
    if (dragStartY.current === null) return;
    setDragY(Math.max(0, event.clientY - dragStartY.current));
  };
  const onDragEnd = () => {
    if (dragStartY.current === null) return;
    dragStartY.current = null;
    if (dragY > 120) onClose();
    setDragY(0);
  };

  if (typeof document === 'undefined' || !mounted) return null;

  if (isCam) {
    return (
      <Suspense fallback={null}>
        <LazyCamSheet isOpen={isOpen} title={title} onClose={onClose}>
          {children}
        </LazyCamSheet>
      </Suspense>
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[120]">
      <button
        type="button"
        aria-label="Kapat"
        onClick={onClose}
        className="ht2-sheet-scrim absolute inset-0"
        data-open={visible}
        style={{ background: 'rgba(0,0,0,0.35)' }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="ht2-sheet-panel absolute inset-x-0 bottom-0"
        data-open={visible}
        data-dragging={dragY > 0}
        style={{
          // The panel takes focus only to scope Escape and screen readers; it is
          // not an interactive control, so it should not paint a focus ring.
          outline: 'none',
          background: 'var(--ledger-bg)',
          borderRadius: 'var(--ledger-mobile-sheet-radius) var(--ledger-mobile-sheet-radius) 0 0',
          padding: '10px max(var(--ledger-mobile-gutter), env(safe-area-inset-left, 0px)) max(24px, env(safe-area-inset-bottom, 0px)) max(var(--ledger-mobile-gutter), env(safe-area-inset-right, 0px))',
          maxHeight: '86dvh',
          overflowY: 'auto',
          ...(dragY > 0 ? { transform: `translateY(${dragY}px)` } : null),
        }}
      >
        <button
          type="button"
          aria-label="Kapat"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 'max(var(--ledger-mobile-gutter), env(safe-area-inset-right, 0px))',
            width: 44,
            height: 44,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--ledger-ink-1)',
            background: 'transparent',
            border: 'none',
            borderRadius: 'var(--ledger-radius-md)',
          }}
        >
          <X size={20} aria-hidden="true" />
        </button>
        <div
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          style={{ touchAction: 'none', cursor: 'grab' }}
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
              minHeight: 44,
              display: 'flex',
              alignItems: 'center',
              marginBottom: 10,
              paddingRight: 52,
            }}
          >
            {title}
          </div>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
};
