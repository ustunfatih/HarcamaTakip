import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REAUTH_EVENT, YNABClient, validateToken } from './ynabClient';

declare const window: Window & typeof globalThis;

const originalFetch = globalThis.fetch;

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('validateToken', () => {
  it('marks token as valid when /user responds OK', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: {} }), { status: 200 })
    );

    const result = await validateToken('test-token');

    expect(result.isValid).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalled();
  });

  it('returns auth error when API responds 401/403', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 }));

    const result = await validateToken('bad-token');

    expect(result.isValid).toBe(false);
    expect(result.error?.type).toBe('auth');
  });

  it('returns rate limit error when API responds 429', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(new Response('Rate limited', { status: 429 }));

    const result = await validateToken('limited-token');

    expect(result.isValid).toBe(false);
    expect(result.error?.type).toBe('rate_limit');
  });

  it('returns network error when fetch throws', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline'));

    const result = await validateToken('any-token');

    expect(result.isValid).toBe(false);
    expect(result.error?.type).toBe('network');
  });
});

describe('YNABClient', () => {
  it('invokes auth failure hook and dispatches reauth event on 401', async () => {
    const onAuthFailure = vi.fn();
    const tokenProvider = vi.fn().mockResolvedValue('secure');
    const reauthSpy = vi.fn();
    window.addEventListener(REAUTH_EVENT, reauthSpy);

    globalThis.fetch = vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 }));

    const client = new YNABClient({ tokenProvider, onAuthFailure });
    await client.request('/accounts');

    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(reauthSpy).toHaveBeenCalledTimes(1);

    const [, init] = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    const headers = (init.headers as Headers) || new Headers();
    expect(headers.get('Authorization')).toBe('Bearer secure');

    window.removeEventListener(REAUTH_EVENT, reauthSpy);
  });
});
