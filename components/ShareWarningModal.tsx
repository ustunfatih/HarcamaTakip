import React from 'react';
import { AlertTriangle, X, Share2, Shield } from 'lucide-react';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-sm bg-white dark:bg-zinc-900 rounded-3xl p-6 animate-slide-up shadow-2xl border border-gray-200 dark:border-zinc-800">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 transition-all active:scale-90"
        >
          <X size={16} />
        </button>

        {/* Warning Icon */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
          </div>
        </div>

        {/* Title */}
        <h3 className="text-xl font-black text-center text-[#191919] dark:text-white mb-3">
          Veri Paylaşım Uyarısı
        </h3>

        {/* Warning Message */}
        <div className="space-y-3 mb-6">
          <p className="text-sm text-gray-600 dark:text-gray-400 text-center leading-relaxed">
            Paylaşacağınız link, finansal verilerinizi içermektedir:
          </p>

          <ul className="text-xs text-gray-500 dark:text-gray-500 space-y-2 bg-gray-50 dark:bg-zinc-800/50 rounded-xl p-3">
            <li className="flex items-start gap-2">
              <Shield size={14} className="text-amber-500 mt-0.5 shrink-0" />
              <span>Harcama tutarları ve kategoriler</span>
            </li>
            <li className="flex items-start gap-2">
              <Shield size={14} className="text-amber-500 mt-0.5 shrink-0" />
              <span>Alışveriş yaptığınız mağaza/satıcı isimleri</span>
            </li>
            <li className="flex items-start gap-2">
              <Shield size={14} className="text-amber-500 mt-0.5 shrink-0" />
              <span>Tarih aralığı ve harcama istatistikleri</span>
            </li>
          </ul>

          <p className="text-xs text-amber-600 dark:text-amber-400 text-center font-medium">
            Bu link'e erişen herkes bu verileri görebilir.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 rounded-xl font-bold text-sm transition-all active:scale-[0.98]"
          >
            Vazgeç
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-3 px-4 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-blue-500/30"
          >
            <Share2 size={16} />
            Paylaş
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareWarningModal;
