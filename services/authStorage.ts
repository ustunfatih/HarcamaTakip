const TOKEN_STORAGE_KEY = 'ynab_secure_token';
const BIOMETRIC_PREF_KEY = 'ynab_require_biometric';

declare const process: { env?: Record<string, string> };

const hasWindow = typeof window !== 'undefined';
const hasLocalStorage = () => {
  if (!hasWindow) return false;
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch (error) {
    console.warn('Local storage is not available for auth data');
    return false;
  }
};

const supportsWebCrypto = () => hasWindow && !!window.crypto?.subtle;
let inMemoryToken: string | null = null;

const encodeBuffer = (buffer: ArrayBuffer) => {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
};

const computeIntegrityHash = async (value: string) => {
  if (!supportsWebCrypto()) return null;
  try {
    const data = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    const hash = encodeBuffer(digest);
    if (process.env.VITEST_DEBUG === '1') {
      console.log('[authStorage] computed hash', hash);
    }
    return hash;
  } catch (error) {
    console.warn('Failed to compute token hash with Web Crypto');
    return null;
  }
};

const readStoredToken = async (): Promise<string | null> => {
  if (inMemoryToken) return inMemoryToken;
  if (!hasLocalStorage()) return null;
  const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { token?: string; hash?: string } | string;
    if (process.env.VITEST_DEBUG === '1') {
      console.log('[authStorage] raw token payload', parsed);
    }
    if (typeof parsed === 'string') {
      inMemoryToken = parsed;
      return parsed;
    }

    if (parsed.token) {
      if (parsed.hash) {
        const hash = await computeIntegrityHash(parsed.token);
        if (!hash || hash !== parsed.hash) {
          await clearToken();
          return null;
        }
      }
      inMemoryToken = parsed.token;
      return parsed.token;
    }
  } catch (error) {
    console.warn('Stored auth token is corrupted, clearing');
    await clearToken();
  }
  return null;
};

const persistToken = async (token: string) => {
  inMemoryToken = token;
  if (!hasLocalStorage()) return;

  const payload: string | { token: string; hash: string | null } = supportsWebCrypto()
    ? { token, hash: await computeIntegrityHash(token) }
    : token;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn('Unable to persist auth token');
  }
};

const clearToken = async () => {
  inMemoryToken = null;
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch (error) {
    console.warn('Unable to clear auth token');
  }
};

const readBiometricPreference = (): boolean => {
  if (!hasLocalStorage()) return false;
  try {
    return window.localStorage.getItem(BIOMETRIC_PREF_KEY) === 'true';
  } catch (error) {
    console.warn('Unable to read biometric preference');
    return false;
  }
};

const persistBiometricPreference = (value: boolean) => {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(BIOMETRIC_PREF_KEY, value ? 'true' : 'false');
  } catch (error) {
    console.warn('Unable to persist biometric preference');
  }
};

export const authStorage = {
  getToken: readStoredToken,
  setToken: persistToken,
  clearToken,
  getRequireBiometric: readBiometricPreference,
  setRequireBiometric: persistBiometricPreference,
};

export default authStorage;
