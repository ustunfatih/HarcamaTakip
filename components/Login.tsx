import { useState } from 'react';

interface LoginProps {
  onLoginSuccess: () => void;
}

export function Login({ onLoginSuccess }: LoginProps) {
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const getStatusErrorMessage = (status: number) => {
    if (status === 401) return 'Geçersiz erişim kodu';
    if (status === 429) return 'Çok fazla deneme yaptınız. Lütfen biraz sonra tekrar deneyin.';
    if (status >= 500) return 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.';
    if (status >= 400) return 'Giriş işlemi başarısız oldu. Lütfen tekrar deneyin.';
    return 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
  };

  const parseJsonIfAvailable = async (response: Response) => {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return null;
    }

    try {
      return await response.json();
    } catch {
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ accessCode }),
      });

      const data = await parseJsonIfAvailable(response);

      if (response.ok) {
        // Login successful
        onLoginSuccess();
      } else {
        // Login failed
        const forceStatusMessage =
          response.status === 401 || response.status === 429 || response.status >= 500;

        if (forceStatusMessage) {
          setError(getStatusErrorMessage(response.status));
        } else {
          setError(
            typeof data?.message === 'string'
              ? data.message
              : getStatusErrorMessage(response.status)
          );
        }
      }
    } catch (err) {
      if (err instanceof TypeError) {
        setError('Ağ hatası. Lütfen tekrar deneyin.');
      } else {
        setError('Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.');
      }
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Logo/Title */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              HarcamaTakip
            </h1>
            <p className="text-gray-600">
              Devam etmek için erişim kodunuzu girin
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="accessCode" className="block text-sm font-medium text-gray-700 mb-2">
                Erişim Kodu
              </label>
              <input
                id="accessCode"
                type="password"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="Erişim kodunuzu girin"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                required
                autoFocus
                disabled={loading}
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !accessCode}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 ease-in-out transform hover:scale-[1.02] disabled:hover:scale-100"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Giriş yapılıyor...
                </span>
              ) : (
                'Giriş Yap'
              )}
            </button>
          </form>

          {/* Help Text */}
          <div className="mt-6 text-center text-sm text-gray-600">
            <p>Erişim kodunuz yok mu?</p>
            <p className="mt-1">Uygulama yöneticisiyle iletişime geçin</p>
          </div>
        </div>

        {/* Session Info */}
        <div className="mt-4 text-center text-xs text-gray-500">
          30 gün boyunca oturum açık kalacak
        </div>
      </div>
    </div>
  );
}
