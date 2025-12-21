import React, { useEffect, useRef, useCallback } from 'react';
import { AlertTriangle, X, Share2, Shield } from 'lucide-react';
import { GlassEffect } from './ui/GlassEffect';
import { GlassButton } from './ui/GlassButton';
import { Heading, Text } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';
import { useReducedMotion } from '../hooks/useAccessibility';

interface ShareWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Security warning modal displayed before sharing financial data via URL.
 * Warns users that their financial data will be embedded in the shareable link.
 */
export const ShareWarningModal: React.FC<ShareWarningModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  // Focus trap and keyboard handling
  useEffect(() => {
    if (isOpen) {
      // Store currently focused element
      previousActiveElement.current = document.activeElement as HTMLElement;

      // Focus the modal
      modalRef.current?.focus();

      // Prevent body scroll
      document.body.style.overflow = 'hidden';

      return () => {
        document.body.style.overflow = '';
        // Restore focus when modal closes
        previousActiveElement.current?.focus();
      };
    }
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }

      // Focus trap
      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    },
    [onClose]
  );

  const handleConfirm = useCallback(() => {
    onConfirm();
    onClose();
  }, [onConfirm, onClose]);

  if (!isOpen) return null;

  const animationClass = prefersReducedMotion ? '' : 'animate-glass-morph';
  const backdropAnimationClass = prefersReducedMotion ? '' : 'animate-fade-in';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-warning-title"
      aria-describedby="share-warning-description"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm ${backdropAnimationClass}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <GlassEffect
        ref={modalRef as React.RefObject<HTMLDivElement>}
        variant="prominent"
        className={`relative w-full max-w-sm p-6 shadow-2xl ${animationClass}`}
        tabIndex={-1}
      >
        {/* Close button */}
        <GlassButton
          variant="secondary"
          iconOnly
          icon={<X size={16} />}
          onClick={onClose}
          aria-label="Kapat"
          className="absolute top-4 right-4"
          size="sm"
        />

        {/* Warning Icon */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
            <AccessibleIcon label="Uyarı" size={32}>
              <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
            </AccessibleIcon>
          </div>
        </div>

        {/* Title */}
        <Heading
          level={2}
          variant="title3"
          align="center"
          className="mb-3 font-bold"
          id="share-warning-title"
        >
          Veri Paylaşım Uyarısı
        </Heading>

        {/* Warning Message */}
        <div className="space-y-3 mb-6" id="share-warning-description">
          <Text
            variant="subheadline"
            color="secondary"
            align="center"
            as="p"
            className="leading-relaxed"
          >
            Paylaşacağınız link, finansal verilerinizi içermektedir:
          </Text>

          <ul className="text-xs space-y-2 bg-gray-50 dark:bg-zinc-800/50 rounded-xl p-3">
            <li className="flex items-start gap-2">
              <AccessibleIcon size={14}>
                <Shield size={14} className="text-amber-500 mt-0.5" />
              </AccessibleIcon>
              <Text variant="caption1" color="secondary">
                Harcama tutarları ve kategoriler
              </Text>
            </li>
            <li className="flex items-start gap-2">
              <AccessibleIcon size={14}>
                <Shield size={14} className="text-amber-500 mt-0.5" />
              </AccessibleIcon>
              <Text variant="caption1" color="secondary">
                Alışveriş yaptığınız mağaza/satıcı isimleri
              </Text>
            </li>
            <li className="flex items-start gap-2">
              <AccessibleIcon size={14}>
                <Shield size={14} className="text-amber-500 mt-0.5" />
              </AccessibleIcon>
              <Text variant="caption1" color="secondary">
                Tarih aralığı ve harcama istatistikleri
              </Text>
            </li>
          </ul>

          <Text
            variant="caption1"
            color="warning"
            align="center"
            as="p"
            className="font-semibold"
          >
            Bu link'e erişen herkes bu verileri görebilir.
          </Text>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <GlassButton
            variant="secondary"
            onClick={onClose}
            fullWidth
          >
            Vazgeç
          </GlassButton>
          <GlassButton
            variant="primary"
            onClick={handleConfirm}
            icon={<Share2 size={16} />}
            fullWidth
          >
            Paylaş
          </GlassButton>
        </div>
      </GlassEffect>
    </div>
  );
};

export default ShareWarningModal;
