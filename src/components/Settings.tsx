import { useState } from 'react';

interface SettingsProps {
  onClose: () => void;
}

/**
 * Settings Component
 *
 * Features:
 * - Clear all local data (GDPR compliance)
 * - Privacy information
 * - Data retention policy
 */
export function Settings({ onClose }: SettingsProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleClearData = async () => {
    if (!showConfirm) {
      setShowConfirm(true);
      return;
    }

    setClearing(true);

    try {
      // Clear all localStorage
      localStorage.clear();

      // Clear sessionStorage
      sessionStorage.clear();

      // Clear cookies (logout)
      await fetch('/api/auth/logout', {
        method: 'POST',
      });

      // Reload page to reset state
      window.location.reload();
    } catch (error) {
      console.error('Error clearing data:', error);
      alert('Veri temizlenirken bir hata oluştu. Lütfen tekrar deneyin.');
      setClearing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Ayarlar</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
            aria-label="Kapat"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Data & Privacy Section */}
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Veri ve Gizlilik</h3>
            <p className="text-sm text-gray-600 mb-4">
              Verileriniz yalnızca cihazınızda saklanır ve sunucuya gönderilmez.
            </p>
          </div>

          {/* Data Retention Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">📦 Veri Saklama</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• <strong>Oturum</strong>: 30 gün</li>
              <li>• <strong>Rapor Verileri</strong>: Tarayıcıda kalıcı</li>
              <li>• <strong>Tercihler</strong>: Tarayıcıda kalıcı</li>
            </ul>
          </div>

          {/* Privacy Info */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-medium text-green-900 mb-2">🔒 Gizlilik</h4>
            <ul className="text-sm text-green-800 space-y-1">
              <li>• Veriler şifrelenmeden tarayıcıda saklanır</li>
              <li>• YNAB API anahtarı sunucuda güvende</li>
              <li>• Loglar PII içermez (isimler gizlenir)</li>
              <li>• Üçüncü taraf ile paylaşım yok</li>
            </ul>
          </div>

          {/* Clear Data Button */}
          <div className="border-t border-gray-200 pt-4 mt-6">
            <h4 className="font-medium text-gray-800 mb-3">Tüm Verileri Temizle</h4>
            <p className="text-sm text-gray-600 mb-4">
              Tüm yerel verileri, oturumu ve tercihleri kalıcı olarak siler. Bu işlem geri alınamaz.
            </p>

            {!showConfirm ? (
              <button
                onClick={handleClearData}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200"
              >
                Tüm Verileri Temizle
              </button>
            ) : (
              <div className="space-y-2">
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                  <strong>⚠️ Emin misiniz?</strong> Bu işlem geri alınamaz!
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleClearData}
                    disabled={clearing}
                    className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-lg transition duration-200"
                  >
                    {clearing ? 'Temizleniyor...' : 'Evet, Temizle'}
                  </button>
                  <button
                    onClick={() => setShowConfirm(false)}
                    disabled={clearing}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-3 px-4 rounded-lg transition duration-200"
                  >
                    İptal
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* GDPR Compliance Note */}
          <div className="text-xs text-gray-500 text-center mt-4">
            Bu uygulama GDPR ve veri koruma düzenlemelerine uygun olarak tasarlanmıştır.
          </div>
        </div>
      </div>
    </div>
  );
}
