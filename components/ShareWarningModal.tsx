import React, { useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X, Share2, Shield } from 'lucide-react';
import { GlassEffect } from './ui/GlassEffect';
import { GlassButton } from './ui/GlassButton';
import { Heading, Text } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';
import { useReducedMotion } from '../hooks/useAccessibility';
import { ReportData } from '../types';
import { formatCurrency, formatDateRange } from '../utils';

interface ShareWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (mode: 'full' | 'summary') => void;
  reportData?: ReportData | null;
  defaultMode?: 'full' | 'summary';
}

/**
 * Security warning modal displayed before sharing financial data via URL.
 * Warns users that their financial data will be embedded in the shareable link.
 */
export const ShareWarningModal: React.FC<ShareWarningModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  reportData,
  defaultMode = 'full',
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [shareMode, setShareMode] = React.useState<'full' | 'summary'>(defaultMode);

  // Focus trap and keyboard handling
  useEffect(() => {
    if (isOpen) {
      setShareMode(defaultMode);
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
    onConfirm(shareMode);
    onClose();
  }, [onConfirm, onClose, shareMode]);

  const animationClass = prefersReducedMotion ? '' : 'animate-glass-morph';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-warning-title"
          aria-describedby="share-warning-description"
          onKeyDown={handleKeyDown}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          />

          {/* Modal */}
          <motion.div
            initial={{ y: 20, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22 }}
          >
            <GlassEffect
              ref={modalRef as React.RefObject<HTMLDivElement>}
              variant="prominent"
              className={`relative w-full max-w-[min(24rem,calc(100vw-2rem))] p-6 shadow-2xl ${animationClass}`}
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

        {reportData && (
          <div className="mb-6 rounded-2xl border border-black/5 dark:border-white/10 bg-white/70 dark:bg-zinc-900/60 p-4 space-y-2">
            <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">Paylaşım Özeti</div>
            <div className="text-lg font-black text-[#191919] dark:text-white font-financial">
              {formatCurrency(reportData.totalSpent)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {formatDateRange(reportData.startDate, reportData.endDate)} • {reportData.categories.length} kategori
            </div>
            <div className="text-hig-caption2 text-gray-400">
              {shareMode === 'summary'
                ? 'Özet modunda mağaza ve işlem detayları gizlenir.'
                : 'Tam paylaşımda mağaza detayları görünür.'}
            </div>
          </div>
        )}

        <div className="mb-6 rounded-2xl border border-black/5 dark:border-white/10 bg-gray-50 dark:bg-zinc-800/60 p-4 flex items-center justify-between gap-3">
          <div>
            <Text variant="caption1" className="font-semibold">
              Özet paylaşım
            </Text>
            <Text variant="caption2" color="secondary">
              Mağaza/işlem detaylarını gizler, link daha kısa olur.
            </Text>
          </div>
          <button
            type="button"
            onClick={() => setShareMode(shareMode === 'summary' ? 'full' : 'summary')}
            aria-pressed={shareMode === 'summary'}
            className={`px-3 py-2 rounded-full text-xs font-bold transition-colors ${
              shareMode === 'summary'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-zinc-700 text-gray-600 dark:text-gray-200'
            }`}
          >
            {shareMode === 'summary' ? 'Açık' : 'Kapalı'}
          </button>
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ShareWarningModal;
