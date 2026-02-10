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
});
