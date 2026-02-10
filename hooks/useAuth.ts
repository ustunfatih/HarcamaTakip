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

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/auth/status');
      const data = await response.json();

      setAuthState({
        isAuthenticated: data.authenticated,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      console.error('Auth check failed:', err);
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
        error: 'Failed to check authentication status',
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
