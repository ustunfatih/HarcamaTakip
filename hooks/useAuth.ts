import { useCallback, useEffect, useState } from 'react';

type AuthState = { googleClientId?: string; isAuthenticated: boolean; isLoading: boolean; error: string | null };

const requestWithTimeout = async (url: string, init?: RequestInit) => {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(url, { ...init, signal: controller.signal, credentials: 'same-origin' });
  } finally {
    window.clearTimeout(timeout);
  }
};

export function useAuth() {
  const [state, setState] = useState<AuthState>({ isAuthenticated: false, isLoading: true, error: null });

  const checkAuth = useCallback(async () => {
    setState((previous) => ({ ...previous, isLoading: true, error: null }));
    try {
      const response = await requestWithTimeout('/api/auth/status');
      const body = await response.json().catch(() => ({}));
      setState({ googleClientId: body.googleClientId, isAuthenticated: response.ok && body.authenticated === true, isLoading: false, error: null });
    } catch {
      setState({ isAuthenticated: false, isLoading: false, error: 'Sunucuya bağlanılamadı. Tekrar deneyin.' });
    }
  }, []);

  useEffect(() => { void checkAuth(); }, [checkAuth]);

  const login = useCallback(async (accessCode: string) => {
    const response = await requestWithTimeout('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessCode }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof body.message === 'string' ? body.message : 'Giriş başarısız oldu.');
    setState({ isAuthenticated: true, isLoading: false, error: null });
  }, []);

  return { ...state, login, checkAuth };
}
