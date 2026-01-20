import React, { useState } from 'react';
import { Share2, Plus, X, ChevronDown } from 'lucide-react';

interface IOSInstallPromptProps {
  onDismiss: () => void;
  onPermanentDismiss: () => void;
}

export const IOSInstallPrompt: React.FC<IOSInstallPromptProps> = ({
  onDismiss,
  onPermanentDismiss,
}) => {
  const [showInstructions, setShowInstructions] = useState(false);

  if (showInstructions) {
    return (
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 z-50 animate-fade-in"
          onClick={() => setShowInstructions(false)}
          aria-hidden="true"
        />

        {/* Instructions Modal - Grandma Friendly */}
        <div
          className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-50 animate-fade-in"
          role="dialog"
          aria-labelledby="install-instructions-title"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 max-w-sm mx-auto shadow-2xl">
            {/* Close Button */}
            <button
              onClick={() => setShowInstructions(false)}
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              aria-label="Kapat"
            >
              <X className="w-6 h-6 text-gray-600 dark:text-gray-300" />
            </button>

            {/* Title */}
            <h2 id="install-instructions-title" className="text-xl font-bold text-center mb-6 text-gray-900 dark:text-white pr-8">
              Ana Ekrana Nasıl Eklenir?
            </h2>

            {/* Step by Step - Large and Clear */}
            <div className="space-y-6">
              {/* Step 1 */}
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">1</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Share2 className="w-7 h-7 text-blue-500" />
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">
                      Paylaş'a bas
                    </span>
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Ekranın en altındaki kare ok işareti
                  </p>
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center">
                <ChevronDown className="w-6 h-6 text-gray-300 dark:text-gray-600" />
              </div>

              {/* Step 2 */}
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">2</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Plus className="w-7 h-7 text-blue-500" />
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">
                      "Ana Ekrana Ekle"
                    </span>
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Listede aşağı kaydır ve bul
                  </p>
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center">
                <ChevronDown className="w-6 h-6 text-gray-300 dark:text-gray-600" />
              </div>

              {/* Step 3 */}
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-green-500 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">3</span>
                </div>
                <div className="flex-1">
                  <span className="text-lg font-semibold text-gray-900 dark:text-white">
                    "Ekle"ye bas
                  </span>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Sağ üst köşedeki mavi yazı
                  </p>
                </div>
              </div>
            </div>

            {/* Done Button */}
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full mt-8 py-4 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-lg rounded-2xl transition-colors"
            >
              Anladım
            </button>

            {/* Don't show again */}
            <button
              onClick={onPermanentDismiss}
              className="w-full mt-3 py-2 text-gray-400 dark:text-gray-500 text-sm hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              Bir daha gösterme
            </button>
          </div>
        </div>
      </>
    );
  }

  // Small Bottom Banner
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up"
      role="banner"
      aria-label="Ana ekrana ekle bildirimi"
    >
      <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-lg">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          {/* App Icon */}
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-lg">₺</span>
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              Ana ekrana ekle
            </p>
            <button
              onClick={() => setShowInstructions(true)}
              className="text-sm text-blue-500 hover:text-blue-600 font-medium"
            >
              Nasıl yapılır?
            </button>
          </div>

          {/* Close Button - Very Visible */}
          <button
            onClick={onDismiss}
            className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Safe area padding for iOS */}
        <div className="h-[env(safe-area-inset-bottom)] bg-white dark:bg-gray-800" />
      </div>
    </div>
  );
};
