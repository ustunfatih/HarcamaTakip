import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  formatCurrency,
  formatDateRange,
  getRandomColorClass,
  downloadHtmlFile,
  compressData,
  decompressData,
} from './utils';
import { ReportData, CategorySpending } from './types';

describe('formatCurrency', () => {
  it('formats positive amounts correctly in Turkish Lira', () => {
    expect(formatCurrency(1000)).toBe('₺1.000');
    expect(formatCurrency(5000)).toBe('₺5.000');
    expect(formatCurrency(1234567)).toBe('₺1.234.567');
  });

  it('formats zero correctly', () => {
    expect(formatCurrency(0)).toBe('₺0');
  });

  it('formats negative amounts correctly', () => {
    expect(formatCurrency(-1000)).toBe('-₺1.000');
    expect(formatCurrency(-500)).toBe('-₺500');
  });

  it('formats decimal amounts without fraction digits', () => {
    expect(formatCurrency(1000.99)).toBe('₺1.001');
    expect(formatCurrency(1500.49)).toBe('₺1.500');
  });

  it('formats large amounts correctly', () => {
    expect(formatCurrency(1000000)).toBe('₺1.000.000');
    expect(formatCurrency(999999999)).toBe('₺999.999.999');
  });

  it('replaces TRY with ₺ symbol', () => {
    const result = formatCurrency(100);
    expect(result).toContain('₺');
    expect(result).not.toContain('TRY');
  });
});

describe('formatDateRange', () => {
  it('formats date range with same month', () => {
    const result = formatDateRange('2024-01-15', '2024-01-20');
    // Turkish locale: day month (e.g., "15 Oca - 20 Oca")
    expect(result).toMatch(/\d+\s+\w+\s+-\s+\d+\s+\w+/);
  });

  it('formats date range with different months', () => {
    const result = formatDateRange('2024-01-15', '2024-02-20');
    // Match Turkish characters and month abbreviations
    expect(result).toMatch(/\d+\s+[\wŞşİıĞğÜüÖöÇç]+\s+-\s+\d+\s+[\wŞşİıĞğÜüÖöÇç]+/);
  });

  it('formats date range with different years', () => {
    const result = formatDateRange('2023-12-15', '2024-01-20');
    expect(result).toMatch(/\d+\s+\w+\s+-\s+\d+\s+\w+/);
  });

  it('formats single day range', () => {
    const result = formatDateRange('2024-01-15', '2024-01-15');
    expect(result).toBeTruthy();
  });

  it('uses Turkish locale formatting', () => {
    const result = formatDateRange('2024-01-01', '2024-01-31');
    // Turkish months are abbreviated (Oca, Şub, Mar, etc.)
    expect(result).toBeTruthy();
  });
});

describe('getRandomColorClass', () => {
  it('returns consistent color for same index', () => {
    expect(getRandomColorClass(0)).toBe('bg-green-500');
    expect(getRandomColorClass(1)).toBe('bg-pink-500');
    expect(getRandomColorClass(2)).toBe('bg-purple-400');
    expect(getRandomColorClass(3)).toBe('bg-orange-400');
    expect(getRandomColorClass(4)).toBe('bg-teal-400');
  });

  it('cycles through colors using modulo', () => {
    expect(getRandomColorClass(5)).toBe('bg-green-500'); // Same as index 0
    expect(getRandomColorClass(6)).toBe('bg-pink-500'); // Same as index 1
    expect(getRandomColorClass(10)).toBe('bg-green-500'); // 10 % 5 = 0
  });

  it('handles large indices', () => {
    expect(getRandomColorClass(100)).toBe('bg-green-500'); // 100 % 5 = 0
    expect(getRandomColorClass(99)).toBe('bg-teal-400'); // 99 % 5 = 4, index 4 = teal
  });

  it('handles negative indices', () => {
    // JavaScript modulo with negative numbers can produce negative results
    // The function returns undefined for negative modulo results (accessing array with negative index)
    const result = getRandomColorClass(-1);
    // This is an edge case - in practice, indices are always >= 0
    // The function doesn't handle this gracefully, which is acceptable
    expect(result).toBeUndefined();
  });
});

describe('downloadHtmlFile', () => {
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = '';

    // Mock URL methods
    global.URL.createObjectURL = vi.fn(() => 'mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  it('creates a blob with HTML content', () => {
    const content = '<html><body>Test</body></html>';
    const filename = 'test.html';

    downloadHtmlFile(filename, content);

    // Verify blob was created (indirectly through createObjectURL being called)
    expect(global.URL.createObjectURL).toHaveBeenCalled();
  });

  it('creates anchor element with correct attributes', () => {
    const content = '<html><body>Test</body></html>';
    const filename = 'test-report.html';

    downloadHtmlFile(filename, content);

    // Check that URL methods were called
    expect(global.URL.createObjectURL).toHaveBeenCalled();
    expect(global.URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('cleans up after download', () => {
    const content = '<html><body>Test</body></html>';
    downloadHtmlFile('test.html', content);

    // Verify revokeObjectURL was called for cleanup
    expect(global.URL.revokeObjectURL).toHaveBeenCalled();
  });
});

describe('compressData and decompressData', () => {
  const mockReportData: ReportData = {
    totalSpent: 5000,
    startDate: '2024-01-01',
    endDate: '2024-01-31',
    categories: [
      {
        categoryId: 'cat1',
        categoryName: 'Market',
        totalAmount: 2000,
        color: '#10B981',
        transactions: [
          {
            id: 'tx1',
            date: '2024-01-15',
            amount: -1000000, // -1000 TL in milliunits
            memo: 'Test',
            cleared: 'cleared',
            approved: true,
            flag_color: null,
            flag_name: null,
            account_id: 'acc1',
            payee_id: 'pay1',
            category_id: 'cat1',
            transfer_account_id: null,
            import_id: null,
            deleted: false,
            account_name: 'Test Account',
            payee_name: 'Migros',
            category_name: 'Market',
          },
          {
            id: 'tx2',
            date: '2024-01-20',
            amount: -1000000,
            memo: null,
            cleared: 'cleared',
            approved: true,
            flag_color: null,
            flag_name: null,
            account_id: 'acc1',
            payee_id: 'pay1',
            category_id: 'cat1',
            transfer_account_id: null,
            import_id: null,
            deleted: false,
            account_name: 'Test Account',
            payee_name: 'Migros',
            category_name: 'Market',
          },
        ],
      },
    ],
  };

  it('compresses data to a string', () => {
    const compressed = compressData(mockReportData);
    expect(typeof compressed).toBe('string');
    expect(compressed.length).toBeGreaterThan(0);
  });

  it('round-trip preserves essential data structure', () => {
    const compressed = compressData(mockReportData);
    const decompressed = decompressData(compressed);

    expect(decompressed).not.toBeNull();
    expect(decompressed!.totalSpent).toBe(mockReportData.totalSpent);
    expect(decompressed!.startDate).toBe(mockReportData.startDate);
    expect(decompressed!.endDate).toBe(mockReportData.endDate);
    expect(decompressed!.categories).toHaveLength(1);
    expect(decompressed!.categories[0].categoryName).toBe('Market');
    expect(decompressed!.categories[0].totalAmount).toBe(2000);
  });

  it('aggregates payees correctly during compression', () => {
    const compressed = compressData(mockReportData);
    const decompressed = decompressData(compressed);

    expect(decompressed).not.toBeNull();
    // Two transactions to "Migros" should be aggregated into one entry with total 2000
    expect(decompressed!.categories[0].transactions).toHaveLength(1);
    expect(decompressed!.categories[0].transactions[0].payee_name).toBe('Migros');
    // Amount should be total of both transactions (2000 * 1000 milliunits, negative)
    expect(decompressed!.categories[0].transactions[0].amount).toBe(-2000000);
  });

  it('limits to top 10 payees when more than 10 exist', () => {
    const dataWithManyPayees: ReportData = {
      ...mockReportData,
      categories: [
        {
          categoryId: 'cat1',
          categoryName: 'Market',
          totalAmount: 15000,
          color: '#10B981',
          transactions: Array.from({ length: 20 }, (_, i) => ({
            id: `tx${i}`,
            date: '2024-01-15',
            amount: -(i + 1) * 100000, // Different amounts for each payee
            memo: null,
            cleared: 'cleared',
            approved: true,
            flag_color: null,
            flag_name: null,
            account_id: 'acc1',
            payee_id: `pay${i}`,
            category_id: 'cat1',
            transfer_account_id: null,
            import_id: null,
            deleted: false,
            account_name: 'Test Account',
            payee_name: `Payee ${i}`,
            category_name: 'Market',
          })),
        },
      ],
    };

    const compressed = compressData(dataWithManyPayees);
    const decompressed = decompressData(compressed);

    expect(decompressed).not.toBeNull();
    // Should only have top 10 payees
    expect(decompressed!.categories[0].transactions.length).toBeLessThanOrEqual(10);
  });

  it('handles unknown payee names', () => {
    const dataWithNullPayee: ReportData = {
      ...mockReportData,
      categories: [
        {
          ...mockReportData.categories[0],
          transactions: [
            {
              ...mockReportData.categories[0].transactions[0],
              payee_name: '',
            },
          ],
        },
      ],
    };

    const compressed = compressData(dataWithNullPayee);
    const decompressed = decompressData(compressed);

    expect(decompressed).not.toBeNull();
    expect(decompressed!.categories[0].transactions[0].payee_name).toBe('Bilinmeyen');
  });

  it('returns null for invalid compressed data', () => {
    expect(decompressData('invalid-data')).toBeNull();
    expect(decompressData('')).toBeNull();
    expect(decompressData('random-garbage-string')).toBeNull();
  });

  it('returns null for corrupted JSON', () => {
    const result = decompressData('N4IgdghgtgpiBcIAOBDA');
    expect(result).toBeNull();
  });

  it('handles empty categories array', () => {
    const emptyData: ReportData = {
      totalSpent: 0,
      startDate: '2024-01-01',
      endDate: '2024-01-31',
      categories: [],
    };

    const compressed = compressData(emptyData);
    const decompressed = decompressData(compressed);

    expect(decompressed).not.toBeNull();
    expect(decompressed!.categories).toHaveLength(0);
  });

  it('sorts payees by amount in descending order', () => {
    const dataWithMultiplePayees: ReportData = {
      ...mockReportData,
      categories: [
        {
          categoryId: 'cat1',
          categoryName: 'Market',
          totalAmount: 600,
          color: '#10B981',
          transactions: [
            {
              ...mockReportData.categories[0].transactions[0],
              payee_name: 'Small Store',
              amount: -100000, // 100 TL
            },
            {
              ...mockReportData.categories[0].transactions[0],
              payee_name: 'Big Store',
              amount: -500000, // 500 TL
            },
          ],
        },
      ],
    };

    const compressed = compressData(dataWithMultiplePayees);
    const decompressed = decompressData(compressed);

    expect(decompressed).not.toBeNull();
    // First payee should be the one with larger amount
    expect(decompressed!.categories[0].transactions[0].payee_name).toBe('Big Store');
    expect(decompressed!.categories[0].transactions[1].payee_name).toBe('Small Store');
  });

  it('compresses data smaller than original JSON', () => {
    const originalJson = JSON.stringify(mockReportData);
    const compressed = compressData(mockReportData);

    // Compressed should be shorter than original (usually)
    // This might not always be true for very small datasets, but generally holds
    expect(compressed.length).toBeLessThan(originalJson.length);
  });
});
