import { useState, useEffect } from 'react';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  authMode: 'enabled' | 'disabled';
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
    authMode: 'enabled',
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
        const authMode = data?.authMode === 'disabled' ? 'disabled' : 'enabled';
        setAuthState({
          isAuthenticated: authMode === 'disabled' ? true : Boolean(data?.authenticated),
          isLoading: false,
          error: null,
          authMode,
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
          authMode: 'enabled',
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
        authMode: 'enabled',
      });
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      await checkAuth();
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const login = () => {
    setAuthState((current) => ({
      ...current,
      isAuthenticated: true,
      isLoading: false,
      error: null,
    }));
  };

  return {
    ...authState,
    login,
    logout,
    checkAuth,
  };
}
