import { describe, it, expect, vi } from '../scripts/vitest-lite.cjs';
import { AuthError, RequestAbortedError, TimeoutError, YNABService } from './ynabService';

describe('YNABService', () => {
  it('calls the local proxy for budgets', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ data: { budgets: [] } }),
    });

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const service = new YNABService();
    const budgets = await service.getBudgets();

    expect(Array.isArray(budgets)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/ynab/budgets');
  });

  it('retries retryable failures and then succeeds', async () => {
    let callCount = 0;
    const fetchMock = vi.fn().mockImplementation(async () => {
      callCount += 1;
      if (callCount === 1) {
        return {
          ok: false,
          status: 500,
          statusText: 'Server Error',
          headers: new Headers(),
          json: async () => ({}),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ data: { budgets: [] } }),
      };
    });

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const service = new YNABService();
    await service.getBudgets({
      policy: {
        retries: 1,
        retryDelaysMs: [0],
        jitterRatio: 0,
      },
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry auth failures', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: new Headers(),
      json: async () => ({}),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const service = new YNABService();
    let thrown: unknown;
    try {
      await service.getBudgets({ policy: { retries: 2, retryDelaysMs: [0, 0], jitterRatio: 0 } });
    } catch (error) {
      thrown = error;
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(thrown instanceof AuthError).toBeTruthy();
  });

  it('throws RequestAbortedError when caller aborts', async () => {
    const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const error = new Error('aborted');
        (error as Error & { name: string }).name = 'AbortError';
        reject(error);
      });
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const service = new YNABService();
    const controller = new AbortController();
    const promise = service.getBudgets({
      signal: controller.signal,
      policy: { retries: 0, timeoutMs: 5000 },
    });
    controller.abort();

    let thrown: unknown;
    try {
      await promise;
    } catch (error) {
      thrown = error;
    }

    expect(thrown instanceof RequestAbortedError).toBeTruthy();
  });

  it('throws TimeoutError when request times out', async () => {
    const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const error = new Error('timeout');
        (error as Error & { name: string }).name = 'AbortError';
        reject(error);
      });
    }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const service = new YNABService();
    let thrown: unknown;
    try {
      await service.getBudgets({
        policy: {
          timeoutMs: 1,
          retries: 0,
        },
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown instanceof TimeoutError).toBeTruthy();
  });
});
