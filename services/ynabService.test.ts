import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { YNABService } from './ynabService';
import { YNABBudgetSummary, YNABAccount, YNABTransaction } from '../types';

describe('YNABService', () => {
  let service: YNABService;
  const mockToken = 'test-token-123';

  beforeEach(() => {
    service = new YNABService(mockToken);
    // Clear all mocks before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor and headers', () => {
    it('initializes with token', () => {
      expect(service).toBeDefined();
    });

    it('includes correct authorization header', async () => {
      const mockFetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { budgets: [] } }),
        } as Response)
      );
      global.fetch = mockFetch;

      await service.getBudgets();

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.ynab.com/v1/budgets',
        expect.objectContaining({
          headers: {
            'Authorization': `Bearer ${mockToken}`,
            'Content-Type': 'application/json',
          },
        })
      );
    });
  });

  describe('getBudgets', () => {
    it('fetches budgets successfully', async () => {
      const mockBudgets: YNABBudgetSummary[] = [
        {
          id: 'budget-1',
          name: 'Personal Budget',
          last_modified_on: '2024-01-01',
          first_month: '2024-01',
          last_month: '2024-12',
        },
      ];

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { budgets: mockBudgets } }),
        } as Response)
      );

      const result = await service.getBudgets();

      expect(result).toEqual(mockBudgets);
      expect(fetch).toHaveBeenCalledWith(
        'https://api.ynab.com/v1/budgets',
        expect.any(Object)
      );
    });

    it('handles 401 unauthorized error', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          json: () => Promise.resolve({}),
        } as Response)
      );

      await expect(service.getBudgets()).rejects.toThrow(
        'Yetkisiz Giriş (401). Token hatalı veya süresi dolmuş.'
      );
    });

    it('handles YNAB API error with detail', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () =>
            Promise.resolve({
              error: { detail: 'Invalid budget ID' },
            }),
        } as Response)
      );

      await expect(service.getBudgets()).rejects.toThrow(
        'YNAB Hatası: Invalid budget ID'
      );
    });

    it('handles YNAB API error with name', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () =>
            Promise.resolve({
              error: { name: 'BadRequest' },
            }),
        } as Response)
      );

      await expect(service.getBudgets()).rejects.toThrow('YNAB Hatası: BadRequest');
    });

    it('handles generic HTTP error', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 500,
          statusText: 'Internal Server Error',
          json: () => Promise.reject(new Error('Not JSON')),
        } as Response)
      );

      await expect(service.getBudgets()).rejects.toThrow(
        'Bağlantı Hatası: 500 Internal Server Error'
      );
    });
  });

  describe('getAccounts', () => {
    const mockAccounts: YNABAccount[] = [
      {
        id: 'acc-1',
        name: 'Checking',
        type: 'checking',
        on_budget: true,
        closed: false,
        balance: 100000,
        cleared_balance: 100000,
        uncleared_balance: 0,
      },
      {
        id: 'acc-2',
        name: 'Savings',
        type: 'savings',
        on_budget: true,
        closed: true, // Should be filtered out
        balance: 50000,
        cleared_balance: 50000,
        uncleared_balance: 0,
      },
      {
        id: 'acc-3',
        name: 'Credit Card',
        type: 'creditCard',
        on_budget: false, // Should be filtered out
        closed: false,
        balance: -20000,
        cleared_balance: -20000,
        uncleared_balance: 0,
      },
    ];

    it('fetches and filters accounts correctly', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { accounts: mockAccounts } }),
        } as Response)
      );

      const result = await service.getAccounts('budget-1');

      // Should only return the first account (not closed, on_budget)
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('acc-1');
      expect(result[0].closed).toBe(false);
      expect(result[0].on_budget).toBe(true);
    });

    it('calls correct API endpoint', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { accounts: [] } }),
        } as Response)
      );

      await service.getAccounts('budget-123');

      expect(fetch).toHaveBeenCalledWith(
        'https://api.ynab.com/v1/budgets/budget-123/accounts',
        expect.any(Object)
      );
    });
  });

  describe('getTransactions', () => {
    const mockTransactions: YNABTransaction[] = [
      {
        id: 'tx-1',
        date: '2024-01-15',
        amount: -50000,
        memo: 'Grocery shopping',
        cleared: 'cleared',
        approved: true,
        flag_color: 'red',
        flag_name: null,
        account_id: 'acc-1',
        payee_id: 'payee-1',
        category_id: 'cat-1',
        transfer_account_id: null,
        import_id: null,
        deleted: false,
        account_name: 'Checking',
        payee_name: 'Migros',
        category_name: 'Groceries',
      },
      {
        id: 'tx-2',
        date: '2024-01-20',
        amount: -30000,
        memo: null,
        cleared: 'cleared',
        approved: true,
        flag_color: 'orange',
        flag_name: 'Bonus',
        account_id: 'acc-1',
        payee_id: 'payee-2',
        category_id: 'cat-2',
        transfer_account_id: null,
        import_id: null,
        deleted: false,
        account_name: 'Checking',
        payee_name: 'Restaurant',
        category_name: 'Dining',
      },
      {
        id: 'tx-3',
        date: '2024-01-25',
        amount: -20000,
        memo: null,
        cleared: 'cleared',
        approved: true,
        flag_color: null,
        flag_name: null,
        account_id: 'acc-1',
        payee_id: null,
        category_id: 'cat-3',
        transfer_account_id: 'acc-2', // Transfer - should be filtered
        import_id: null,
        deleted: false,
        account_name: 'Checking',
        payee_name: 'Transfer',
        category_name: 'Transfer',
      },
      {
        id: 'tx-4',
        date: '2024-02-05', // Outside date range
        amount: -10000,
        memo: null,
        cleared: 'cleared',
        approved: true,
        flag_color: null,
        flag_name: null,
        account_id: 'acc-1',
        payee_id: 'payee-3',
        category_id: 'cat-1',
        transfer_account_id: null,
        import_id: null,
        deleted: false,
        account_name: 'Checking',
        payee_name: 'Store',
        category_name: 'Groceries',
      },
    ];

    it('filters transactions by date range', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: mockTransactions } }),
        } as Response)
      );

      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2024-01-01',
        '2024-01-31'
      );

      // Should exclude tx-4 (outside date range) and tx-3 (transfer)
      expect(result).toHaveLength(2);
      expect(result.find((t) => t.id === 'tx-4')).toBeUndefined();
    });

    it('excludes transfers', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: mockTransactions } }),
        } as Response)
      );

      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2024-01-01',
        '2024-01-31'
      );

      // tx-3 has transfer_account_id, should be excluded
      expect(result.find((t) => t.transfer_account_id)).toBeUndefined();
    });

    it('filters by flag color when provided', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: mockTransactions } }),
        } as Response)
      );

      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2024-01-01',
        '2024-01-31',
        'red'
      );

      expect(result).toHaveLength(1);
      expect(result[0].flag_color).toBe('red');
    });

    it('handles "fatih" special flag filter correctly', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: mockTransactions } }),
        } as Response)
      );

      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2024-01-01',
        '2024-01-31',
        'fatih'
      );

      // Should only return transactions with flag_name in ['bonus', 'mastercard', 'amex']
      expect(result).toHaveLength(1);
      expect(result[0].flag_name?.toLowerCase()).toBe('bonus');
    });

    it('handles "fatih" filter case-insensitively', async () => {
      const transactionsWithMixed: YNABTransaction[] = [
        {
          ...mockTransactions[0],
          flag_name: 'BONUS',
        },
        {
          ...mockTransactions[0],
          id: 'tx-5',
          flag_name: 'MasterCard',
        },
        {
          ...mockTransactions[0],
          id: 'tx-6',
          flag_name: 'amex',
        },
      ];

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ data: { transactions: transactionsWithMixed } }),
        } as Response)
      );

      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2024-01-01',
        '2024-01-31',
        'fatih'
      );

      expect(result).toHaveLength(3);
    });

    it('uses specific account endpoint when accountId is not "all"', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: [] } }),
        } as Response)
      );

      await service.getTransactions('budget-1', 'acc-123', '2024-01-01', '2024-01-31');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('budgets/budget-1/accounts/acc-123/transactions'),
        expect.any(Object)
      );
    });

    it('uses budget-level endpoint when accountId is "all"', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: [] } }),
        } as Response)
      );

      await service.getTransactions('budget-1', 'all', '2024-01-01', '2024-01-31');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('budgets/budget-1/transactions'),
        expect.any(Object)
      );
      expect(fetch).not.toHaveBeenCalledWith(
        expect.stringContaining('/accounts/'),
        expect.any(Object)
      );
    });

    it('includes since_date parameter', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: [] } }),
        } as Response)
      );

      await service.getTransactions('budget-1', 'acc-1', '2024-01-01', '2024-01-31');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('since_date=2024-01-01'),
        expect.any(Object)
      );
    });

    it('returns empty array when no transactions match filters', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: { transactions: mockTransactions } }),
        } as Response)
      );

      // Request with future date range
      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2025-01-01',
        '2025-01-31'
      );

      expect(result).toEqual([]);
    });

    it('includes inflow transactions (positive amounts)', async () => {
      const transactionsWithInflow: YNABTransaction[] = [
        {
          ...mockTransactions[0],
          amount: 100000, // Positive (inflow/refund)
          payee_name: 'Salary',
        },
      ];

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ data: { transactions: transactionsWithInflow } }),
        } as Response)
      );

      const result = await service.getTransactions(
        'budget-1',
        'acc-1',
        '2024-01-01',
        '2024-01-31'
      );

      // Should include positive amounts (removed "isSpending" filter)
      expect(result).toHaveLength(1);
      expect(result[0].amount).toBeGreaterThan(0);
    });
  });
});
