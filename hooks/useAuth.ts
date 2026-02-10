import { useState, useEffect } from 'react';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

/**
 * Authentication hook
 * Checks if user has valid session
 */
export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  // Check authentication status on mount
  useEffect(() => {
    checkAuth();
  }, []);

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

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/status');
      const data = await parseJsonIfAvailable(response);

      if (response.ok) {
        setAuthState({
          isAuthenticated: Boolean(data?.authenticated),
          isLoading: false,
          error: null,
        });
      } else {
        const statusMessage =
          response.status >= 500
            ? 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.'
            : 'Oturum doğrulanamadı. Lütfen tekrar giriş yapın.';

        setAuthState({
          isAuthenticated: false,
          isLoading: false,
          error:
            typeof data?.message === 'string'
              ? data.message
              : statusMessage,
        });
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
        error:
          err instanceof TypeError
            ? 'Ağ hatası. Lütfen tekrar deneyin.'
            : 'Kimlik doğrulama kontrolü sırasında beklenmeyen bir hata oluştu.',
      });
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const login = () => {
    // After successful login, recheck auth status
    checkAuth();
  };

  return {
    ...authState,
    login,
    logout,
    checkAuth,
  };
}
