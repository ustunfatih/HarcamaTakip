import { describe, it, expect } from '../scripts/vitest-lite.cjs';
const loadProxyModule = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/ynabProxy.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

describe('ynabProxy helpers', () => {
  it('defaults to an upstream timeout long enough for large transaction pulls', async () => {
    const { resolveUpstreamTimeoutMs } = await loadProxyModule();
    expect(resolveUpstreamTimeoutMs(undefined)).toBe(30000);
  });

  it('falls back to default timeout when env value is invalid or non-positive', async () => {
    const { resolveUpstreamTimeoutMs } = await loadProxyModule();
    const fallback = 15000;

    expect(resolveUpstreamTimeoutMs('not-a-number', fallback)).toBe(fallback);
    expect(resolveUpstreamTimeoutMs('0', fallback)).toBe(fallback);
    expect(resolveUpstreamTimeoutMs('-100', fallback)).toBe(fallback);
  });

  it('uses valid positive env timeout value', async () => {
    const { resolveUpstreamTimeoutMs } = await loadProxyModule();
    expect(resolveUpstreamTimeoutMs('25000', 15000)).toBe(25000);
  });

  it('resolves YNAB target URL, path, and search from proxy request URL', async () => {
    const { resolveTargetUrl } = await loadProxyModule();
    const resolved = resolveTargetUrl('/api/ynab/budgets?include_accounts=true', 'localhost:3000');

    expect(resolved).toEqual({
      targetUrl: 'https://api.ynab.com/v1/budgets?include_accounts=true',
      path: '/budgets',
      search: '?include_accounts=true',
    });
  });
});
