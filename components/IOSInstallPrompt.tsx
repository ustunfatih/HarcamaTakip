import React from 'react';
import { Share2, Plus, X, Smartphone } from 'lucide-react';
import { GlassEffect } from './ui/GlassEffect';
import { GlassButton } from './ui/GlassButton';
import { Heading, Text } from './ui/Typography';

interface IOSInstallPromptProps {
  onDismiss: () => void;
  onPermanentDismiss: () => void;
}

export const IOSInstallPrompt: React.FC<IOSInstallPromptProps> = ({
  onDismiss,
  onPermanentDismiss,
}) => {
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-50 animate-fade-in"
        onClick={onDismiss}
        aria-hidden="true"
      />

      {/* Bottom Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up"
        role="dialog"
        aria-labelledby="install-prompt-title"
        aria-describedby="install-prompt-description"
      >
        <GlassEffect className="rounded-t-3xl p-6 max-w-2xl mx-auto">
          {/* Close Button */}
          <button
            onClick={onDismiss}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>

          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <Smartphone className="w-8 h-8 text-white" />
            </div>
          </div>

          {/* Title */}
          <div className="text-center mb-4">
            <Heading level={3} id="install-prompt-title" className="text-lg font-bold">
              HarcamaTakip'i Ana Ekrana Ekle
            </Heading>
          </div>

          {/* Description */}
          <div className="mb-6">
            <Text id="install-prompt-description" className="text-center text-gray-600 dark:text-gray-400 mb-6 block text-sm">
              Hızlı erişim için uygulamayı ana ekranınıza ekleyin ve tam ekran deneyiminin keyfini çıkarın.
            </Text>

            {/* Instructions */}
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Text className="font-semibold text-blue-600 dark:text-blue-400 text-xs">1</Text>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Share2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <Text className="font-medium">Paylaş düğmesine dokun</Text>
                  </div>
                  <Text className="text-gray-600 dark:text-gray-400">
                    Safari'nin alt kısmındaki paylaş ikonuna dokun
                  </Text>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Text className="font-semibold text-blue-600 dark:text-blue-400 text-xs">2</Text>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Plus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <Text className="font-medium">"Ana Ekrana Ekle" seç</Text>
                  </div>
                  <Text className="text-gray-600 dark:text-gray-400">
                    Menüden "Ana Ekrana Ekle" seçeneğini bul
                  </Text>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Text className="font-semibold text-blue-600 dark:text-blue-400 text-xs">3</Text>
                </div>
                <div className="flex-1">
                  <Text className="font-medium mb-1">Sağ üstten "Ekle"ye dokun</Text>
                  <Text className="text-gray-600 dark:text-gray-400">
                    Onaylamak için sağ üst köşedeki Ekle'ye dokun
                  </Text>
                </div>
              </div>
            </div>
          </div>

          {/* Benefits */}
          <GlassEffect className="p-4 mb-6 bg-blue-50/50 dark:bg-blue-900/20">
            <Text className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
              Avantajlar:
            </Text>
            <ul className="space-y-1">
              <Text className="text-blue-800 dark:text-blue-200">• Daha hızlı erişim</Text>
              <Text className="text-blue-800 dark:text-blue-200">• Tam ekran deneyim</Text>
              <Text className="text-blue-800 dark:text-blue-200">• Çevrimdışı kullanım</Text>
            </ul>
          </GlassEffect>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <GlassButton onClick={onDismiss} variant="primary" fullWidth>
              Daha Sonra
            </GlassButton>
            <button
              onClick={onPermanentDismiss}
              className="text-center py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
            >
              Bir Daha Gösterme
            </button>
          </div>
        </GlassEffect>

        {/* Safe area padding for iOS */}
        <div className="h-[env(safe-area-inset-bottom)] bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl" />
      </div>
    </>
  );
};
