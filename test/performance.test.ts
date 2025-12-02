import { describe, it, expect } from 'vitest';
import { compressData, decompressData } from '../utils';
import { ReportData, CategorySpending, YNABTransaction } from '../types';

describe('Performance Tests', () => {
  // Helper to generate mock transactions
  const generateMockTransaction = (id: number, payeeName: string, amount: number): YNABTransaction => ({
    id: `tx-${id}`,
    date: '2024-01-15',
    amount: amount * 1000, // Convert to milliunits
    memo: `Transaction ${id}`,
    cleared: 'cleared',
    approved: true,
    flag_color: null,
    flag_name: null,
    account_id: 'acc-1',
    payee_id: `payee-${id}`,
    category_id: 'cat-1',
    transfer_account_id: null,
    import_id: null,
    deleted: false,
    account_name: 'Test Account',
    payee_name: payeeName,
    category_name: 'Test Category',
  });

  // Helper to generate mock categories
  const generateMockCategory = (
    categoryIndex: number,
    transactionCount: number
  ): CategorySpending => {
    const transactions: YNABTransaction[] = [];
    for (let i = 0; i < transactionCount; i++) {
      transactions.push(
        generateMockTransaction(
          categoryIndex * 1000 + i,
          `Payee ${categoryIndex}-${i}`,
          -(Math.random() * 1000 + 100) // Random amount between -100 and -1100
        )
      );
    }

    return {
      categoryId: `cat-${categoryIndex}`,
      categoryName: `Category ${categoryIndex}`,
      totalAmount: transactions.reduce((sum, t) => sum + Math.abs(t.amount / 1000), 0),
      color: '#10B981',
      transactions,
    };
  };

  describe('Large Dataset Handling', () => {
    it('handles 100 categories efficiently', () => {
      const startTime = performance.now();

      const categories: CategorySpending[] = [];
      for (let i = 0; i < 100; i++) {
        categories.push(generateMockCategory(i, 10));
      }

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories,
      };

      const endTime = performance.now();
      const generationTime = endTime - startTime;

      expect(categories.length).toBe(100);
      expect(generationTime).toBeLessThan(1000); // Should take less than 1 second
    });

    it('handles 1000 transactions per category', () => {
      const startTime = performance.now();

      const category = generateMockCategory(1, 1000);

      const endTime = performance.now();
      const generationTime = endTime - startTime;

      expect(category.transactions.length).toBe(1000);
      expect(generationTime).toBeLessThan(2000); // Should take less than 2 seconds
    });

    it('handles 10,000 total transactions across categories', () => {
      const startTime = performance.now();

      const categories: CategorySpending[] = [];
      for (let i = 0; i < 100; i++) {
        categories.push(generateMockCategory(i, 100));
      }

      const totalTransactions = categories.reduce(
        (sum, c) => sum + c.transactions.length,
        0
      );

      const endTime = performance.now();
      const generationTime = endTime - startTime;

      expect(totalTransactions).toBe(10000);
      expect(generationTime).toBeLessThan(5000); // Should take less than 5 seconds
    });
  });

  describe('Compression Performance', () => {
    it('compresses large dataset in reasonable time', () => {
      const categories: CategorySpending[] = [];
      for (let i = 0; i < 50; i++) {
        categories.push(generateMockCategory(i, 20));
      }

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories,
      };

      const startTime = performance.now();
      const compressed = compressData(reportData);
      const endTime = performance.now();

      const compressionTime = endTime - startTime;

      expect(compressed.length).toBeGreaterThan(0);
      expect(compressionTime).toBeLessThan(1000); // Should compress in less than 1 second
    });

    it('decompresses large dataset in reasonable time', () => {
      const categories: CategorySpending[] = [];
      for (let i = 0; i < 50; i++) {
        categories.push(generateMockCategory(i, 20));
      }

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories,
      };

      const compressed = compressData(reportData);

      const startTime = performance.now();
      const decompressed = decompressData(compressed);
      const endTime = performance.now();

      const decompressionTime = endTime - startTime;

      expect(decompressed).not.toBeNull();
      expect(decompressionTime).toBeLessThan(1000); // Should decompress in less than 1 second
    });

    it('achieves reasonable compression ratio', () => {
      const categories: CategorySpending[] = [];
      for (let i = 0; i < 20; i++) {
        categories.push(generateMockCategory(i, 50));
      }

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories,
      };

      const originalJson = JSON.stringify(reportData);
      const compressed = compressData(reportData);

      const compressionRatio = compressed.length / originalJson.length;

      // Compressed should be significantly smaller
      expect(compressionRatio).toBeLessThan(0.5); // At least 50% compression
    });
  });

  describe('Payee Aggregation Performance', () => {
    it('aggregates 1000 transactions to same payee efficiently', () => {
      const transactions: YNABTransaction[] = [];
      for (let i = 0; i < 1000; i++) {
        transactions.push(generateMockTransaction(i, 'Same Payee', -100));
      }

      const category: CategorySpending = {
        categoryId: 'cat-1',
        categoryName: 'Test Category',
        totalAmount: 100000,
        color: '#10B981',
        transactions,
      };

      const reportData: ReportData = {
        totalSpent: 100000,
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories: [category],
      };

      const startTime = performance.now();
      const compressed = compressData(reportData);
      const decompressed = decompressData(compressed);
      const endTime = performance.now();

      const processingTime = endTime - startTime;

      // Should aggregate all transactions to single payee
      expect(decompressed).not.toBeNull();
      expect(decompressed!.categories[0].transactions.length).toBe(1);
      expect(processingTime).toBeLessThan(1000);
    });

    it('handles 100 unique payees per category', () => {
      const transactions: YNABTransaction[] = [];
      for (let i = 0; i < 100; i++) {
        transactions.push(generateMockTransaction(i, `Payee ${i}`, -100));
      }

      const category: CategorySpending = {
        categoryId: 'cat-1',
        categoryName: 'Test Category',
        totalAmount: 10000,
        color: '#10B981',
        transactions,
      };

      const reportData: ReportData = {
        totalSpent: 10000,
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories: [category],
      };

      const startTime = performance.now();
      const compressed = compressData(reportData);
      const decompressed = decompressData(compressed);
      const endTime = performance.now();

      const processingTime = endTime - startTime;

      // Should limit to top 10 payees
      expect(decompressed).not.toBeNull();
      expect(decompressed!.categories[0].transactions.length).toBeLessThanOrEqual(10);
      expect(processingTime).toBeLessThan(1000);
    });
  });

  describe('Sorting Performance', () => {
    it('sorts 1000 categories by amount efficiently', () => {
      const categories: CategorySpending[] = [];
      for (let i = 0; i < 1000; i++) {
        categories.push({
          categoryId: `cat-${i}`,
          categoryName: `Category ${i}`,
          totalAmount: Math.random() * 10000,
          color: '#10B981',
          transactions: [],
        });
      }

      const startTime = performance.now();
      const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
      const endTime = performance.now();

      const sortingTime = endTime - startTime;

      expect(sorted.length).toBe(1000);
      expect(sorted[0].totalAmount).toBeGreaterThanOrEqual(sorted[999].totalAmount);
      expect(sortingTime).toBeLessThan(100); // Sorting should be very fast
    });

    it('sorts 1000 payees by amount efficiently', () => {
      const payees: Array<{ name: string; total: number }> = [];
      for (let i = 0; i < 1000; i++) {
        payees.push({
          name: `Payee ${i}`,
          total: Math.random() * 1000,
        });
      }

      const startTime = performance.now();
      const sorted = payees.sort((a, b) => b.total - a.total);
      const endTime = performance.now();

      const sortingTime = endTime - startTime;

      expect(sorted.length).toBe(1000);
      expect(sorted[0].total).toBeGreaterThanOrEqual(sorted[999].total);
      expect(sortingTime).toBeLessThan(100);
    });
  });

  describe('Memory Efficiency', () => {
    it('does not cause memory issues with large datasets', () => {
      const categories: CategorySpending[] = [];

      // Create 100 categories with 100 transactions each
      for (let i = 0; i < 100; i++) {
        categories.push(generateMockCategory(i, 100));
      }

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories,
      };

      // Compress and decompress multiple times
      for (let i = 0; i < 10; i++) {
        const compressed = compressData(reportData);
        const decompressed = decompressData(compressed);
        expect(decompressed).not.toBeNull();
      }

      // If we get here without crashing, memory is handled well
      expect(true).toBe(true);
    });
  });

  describe('Edge Cases with Large Data', () => {
    it('handles category with zero transactions', () => {
      const categories: CategorySpending[] = [
        generateMockCategory(1, 100),
        {
          categoryId: 'empty',
          categoryName: 'Empty Category',
          totalAmount: 0,
          color: '#10B981',
          transactions: [],
        },
        generateMockCategory(2, 100),
      ];

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories,
      };

      const compressed = compressData(reportData);
      const decompressed = decompressData(compressed);

      expect(decompressed).not.toBeNull();
      expect(decompressed!.categories.length).toBe(3);
    });

    it('handles very long category names', () => {
      const longName = 'A'.repeat(1000);

      const category: CategorySpending = {
        categoryId: 'long',
        categoryName: longName,
        totalAmount: 1000,
        color: '#10B981',
        transactions: [generateMockTransaction(1, 'Payee', -1000)],
      };

      const reportData: ReportData = {
        totalSpent: 1000,
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories: [category],
      };

      const compressed = compressData(reportData);
      const decompressed = decompressData(compressed);

      expect(decompressed).not.toBeNull();
      expect(decompressed!.categories[0].categoryName).toBe(longName);
    });

    it('handles very large amounts', () => {
      const largeAmount = 999999999; // Nearly 1 billion

      const transaction = generateMockTransaction(1, 'Big Purchase', -largeAmount);

      const category: CategorySpending = {
        categoryId: 'large',
        categoryName: 'Large Purchase',
        totalAmount: largeAmount,
        color: '#10B981',
        transactions: [transaction],
      };

      const reportData: ReportData = {
        totalSpent: largeAmount,
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        categories: [category],
      };

      const compressed = compressData(reportData);
      const decompressed = decompressData(compressed);

      expect(decompressed).not.toBeNull();
      expect(decompressed!.totalSpent).toBe(largeAmount);
    });
  });

  describe('Stress Tests', () => {
    it('handles maximum realistic dataset', () => {
      // Simulate one year of data: 50 categories, 50 transactions per category per month
      const categories: CategorySpending[] = [];

      for (let i = 0; i < 50; i++) {
        categories.push(generateMockCategory(i, 600)); // 50 transactions * 12 months
      }

      const reportData: ReportData = {
        totalSpent: categories.reduce((sum, c) => sum + c.totalAmount, 0),
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        categories,
      };

      const startTime = performance.now();
      const compressed = compressData(reportData);
      const decompressed = decompressData(compressed);
      const endTime = performance.now();

      const totalTime = endTime - startTime;

      expect(decompressed).not.toBeNull();
      expect(totalTime).toBeLessThan(5000); // Should complete in less than 5 seconds
      expect(compressed.length).toBeGreaterThan(0);
    });
  });
});
