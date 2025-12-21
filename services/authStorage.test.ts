import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { authStorage } from './authStorage';

declare const window: Window & typeof globalThis;
declare const process: { env?: Record<string, string> };

type CryptoWithDigest = typeof crypto & { subtle: { digest: (algo: string, data: ArrayBuffer) => Promise<ArrayBuffer> } };

const textEncoder = new TextEncoder();
const originalCrypto = globalThis.crypto;

beforeEach(async () => {
  localStorage.clear();
  vi.restoreAllMocks();
  (globalThis as any).crypto = {
    subtle: {
      digest: vi.fn(async () => textEncoder.encode('hash').buffer),
    },
  } as CryptoWithDigest;
  await authStorage.clearToken();
});

afterEach(async () => {
  localStorage.clear();
  (globalThis as any).crypto = originalCrypto;
  await authStorage.clearToken();
});

describe('authStorage', () => {
  it('persists and retrieves token with integrity hash when crypto is available', async () => {
    await authStorage.setToken('secret-token');
    const stored = localStorage.getItem('ynab_secure_token');
    expect(stored).toBeTruthy();

    const parsed = JSON.parse(stored!);
    expect(parsed.token).toBe('secret-token');
    expect(parsed.hash).toBeTruthy();

    const result = await authStorage.getToken();
    expect(result).toBe('secret-token');
  });

  it('clears corrupted token when hash does not match recomputed value', async () => {
    const digestSpy = vi.fn().mockResolvedValue(textEncoder.encode('good-hash').buffer);

    (globalThis as any).crypto = { subtle: { digest: digestSpy } } as CryptoWithDigest;
    (window as any).crypto = (globalThis as any).crypto;

    localStorage.setItem(
      'ynab_secure_token',
      JSON.stringify({ token: 'secret-token', hash: 'tampered-hash' })
    );

    if (process.env.VITEST_DEBUG === '1') {
      // eslint-disable-next-line no-console
      console.log('[test] stored payload', localStorage.getItem('ynab_secure_token'));
    }

    const token = await authStorage.getToken();
    if (process.env.VITEST_DEBUG === '1') {
      // eslint-disable-next-line no-console
      console.log('[test] resolved token', token);
    }
    expect(token).toBeNull();
    expect(localStorage.getItem('ynab_secure_token')).toBeNull();
  });

  it('removes stored token and in-memory cache when cleared', async () => {
    await authStorage.setToken('temp-token');
    await authStorage.clearToken();

    expect(localStorage.getItem('ynab_secure_token')).toBeNull();
    expect(await authStorage.getToken()).toBeNull();
  });

  it('stores biometric preference flag', async () => {
    authStorage.setRequireBiometric(true);
    expect(authStorage.getRequireBiometric()).toBe(true);

    authStorage.setRequireBiometric(false);
    expect(authStorage.getRequireBiometric()).toBe(false);
  });

  it('returns in-memory token when localStorage is blocked', async () => {
    const originalStorage = window.localStorage;
    const blockedStorage = {
      setItem: vi.fn(() => {
        throw new Error('blocked');
      }),
      getItem: vi.fn(() => {
        throw new Error('blocked');
      }),
      removeItem: vi.fn(() => {
        throw new Error('blocked');
      }),
      clear: vi.fn(),
      key: vi.fn(),
      length: 0,
    } as unknown as Storage;

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: blockedStorage,
    });

    try {
      await authStorage.setToken('ephemeral');

      expect(await authStorage.getToken()).toBe('ephemeral');
    } finally {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: originalStorage,
      });
    }
  });
});
