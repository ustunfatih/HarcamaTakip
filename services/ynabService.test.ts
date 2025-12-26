import { describe, it, expect, vi } from '../scripts/vitest-lite.cjs';
import { YNABService } from './ynabService';

describe('YNABService', () => {
  it('calls the local proxy for budgets', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ data: { budgets: [] } }),
    });

    globalThis.fetch = fetchMock as typeof fetch;

    const service = new YNABService();
    const budgets = await service.getBudgets();

    expect(Array.isArray(budgets)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/ynab/budgets');
  });
});
