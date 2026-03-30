"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_lite_cjs_1 = require("../scripts/vitest-lite.cjs");
const ynabService_1 = require("./ynabService");
(0, vitest_lite_cjs_1.describe)('YNABService', () => {
    (0, vitest_lite_cjs_1.it)('calls the local proxy for budgets', async () => {
        const fetchMock = vitest_lite_cjs_1.vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            headers: new Headers(),
            json: async () => ({ data: { budgets: [] } }),
        });
        globalThis.fetch = fetchMock;
        const service = new ynabService_1.YNABService();
        const budgets = await service.getBudgets();
        (0, vitest_lite_cjs_1.expect)(Array.isArray(budgets)).toBeTruthy();
        (0, vitest_lite_cjs_1.expect)(fetchMock).toHaveBeenCalledTimes(1);
        (0, vitest_lite_cjs_1.expect)(fetchMock.mock.calls[0][0]).toBe('/api/ynab/budgets');
    });
    (0, vitest_lite_cjs_1.it)('retries retryable failures and then succeeds', async () => {
        let callCount = 0;
        const fetchMock = vitest_lite_cjs_1.vi.fn().mockImplementation(async () => {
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
        globalThis.fetch = fetchMock;
        const service = new ynabService_1.YNABService();
        await service.getBudgets({
            policy: {
                retries: 1,
                retryDelaysMs: [0],
                jitterRatio: 0,
            },
        });
        (0, vitest_lite_cjs_1.expect)(fetchMock).toHaveBeenCalledTimes(2);
    });
    (0, vitest_lite_cjs_1.it)('does not retry auth failures', async () => {
        const fetchMock = vitest_lite_cjs_1.vi.fn().mockResolvedValue({
            ok: false,
            status: 401,
            statusText: 'Unauthorized',
            headers: new Headers(),
            json: async () => ({}),
        });
        globalThis.fetch = fetchMock;
        const service = new ynabService_1.YNABService();
        let thrown;
        try {
            await service.getBudgets({ policy: { retries: 2, retryDelaysMs: [0, 0], jitterRatio: 0 } });
        }
        catch (error) {
            thrown = error;
        }
        (0, vitest_lite_cjs_1.expect)(fetchMock).toHaveBeenCalledTimes(1);
        (0, vitest_lite_cjs_1.expect)(thrown instanceof ynabService_1.AuthError).toBeTruthy();
    });
    (0, vitest_lite_cjs_1.it)('throws RequestAbortedError when caller aborts', async () => {
        const fetchMock = vitest_lite_cjs_1.vi.fn().mockImplementation((_url, init) => new Promise((_, reject) => {
            init?.signal?.addEventListener('abort', () => {
                const error = new Error('aborted');
                error.name = 'AbortError';
                reject(error);
            });
        }));
        globalThis.fetch = fetchMock;
        const service = new ynabService_1.YNABService();
        const controller = new AbortController();
        const promise = service.getBudgets({
            signal: controller.signal,
            policy: { retries: 0, timeoutMs: 5000 },
        });
        controller.abort();
        let thrown;
        try {
            await promise;
        }
        catch (error) {
            thrown = error;
        }
        (0, vitest_lite_cjs_1.expect)(thrown instanceof ynabService_1.RequestAbortedError).toBeTruthy();
    });
    (0, vitest_lite_cjs_1.it)('throws TimeoutError when request times out', async () => {
        const fetchMock = vitest_lite_cjs_1.vi.fn().mockImplementation((_url, init) => new Promise((_, reject) => {
            init?.signal?.addEventListener('abort', () => {
                const error = new Error('timeout');
                error.name = 'AbortError';
                reject(error);
            });
        }));
        globalThis.fetch = fetchMock;
        const service = new ynabService_1.YNABService();
        let thrown;
        try {
            await service.getBudgets({
                policy: {
                    timeoutMs: 1,
                    retries: 0,
                },
            });
        }
        catch (error) {
            thrown = error;
        }
        (0, vitest_lite_cjs_1.expect)(thrown instanceof ynabService_1.TimeoutError).toBeTruthy();
    });
});
