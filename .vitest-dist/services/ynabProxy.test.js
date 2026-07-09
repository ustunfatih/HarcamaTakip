"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_lite_cjs_1 = require("../scripts/vitest-lite.cjs");
const loadProxyModule = async () => {
    const cwd = globalThis.process.cwd();
    const fileUrl = `file://${encodeURI(`${cwd}/server/ynabProxy.js`)}`;
    return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};
(0, vitest_lite_cjs_1.describe)('ynabProxy helpers', () => {
    (0, vitest_lite_cjs_1.it)('defaults to an upstream timeout long enough for large transaction pulls', async () => {
        const { resolveUpstreamTimeoutMs } = await loadProxyModule();
        (0, vitest_lite_cjs_1.expect)(resolveUpstreamTimeoutMs(undefined)).toBe(30000);
    });
    (0, vitest_lite_cjs_1.it)('falls back to default timeout when env value is invalid or non-positive', async () => {
        const { resolveUpstreamTimeoutMs } = await loadProxyModule();
        const fallback = 15000;
        (0, vitest_lite_cjs_1.expect)(resolveUpstreamTimeoutMs('not-a-number', fallback)).toBe(fallback);
        (0, vitest_lite_cjs_1.expect)(resolveUpstreamTimeoutMs('0', fallback)).toBe(fallback);
        (0, vitest_lite_cjs_1.expect)(resolveUpstreamTimeoutMs('-100', fallback)).toBe(fallback);
    });
    (0, vitest_lite_cjs_1.it)('uses valid positive env timeout value', async () => {
        const { resolveUpstreamTimeoutMs } = await loadProxyModule();
        (0, vitest_lite_cjs_1.expect)(resolveUpstreamTimeoutMs('25000', 15000)).toBe(25000);
    });
    (0, vitest_lite_cjs_1.it)('resolves YNAB target URL, path, and search from proxy request URL', async () => {
        const { resolveTargetUrl } = await loadProxyModule();
        const resolved = resolveTargetUrl('/api/ynab/budgets?include_accounts=true', 'localhost:3000');
        (0, vitest_lite_cjs_1.expect)(resolved).toEqual({
            targetUrl: 'https://api.ynab.com/v1/budgets?include_accounts=true',
            path: '/budgets',
            search: '?include_accounts=true',
        });
    });
});
