import { describe, expect, it } from '../../../scripts/vitest-lite.cjs';
import { categorySummary } from './categorySummary';

const items = (...amounts: number[]) => amounts.map((totalAmount, i) => ({
  categoryId: String(i), categoryName: String(i), color: '', transactions: [], totalAmount,
}));

describe('category summary', () => {
  it('keeps all six categories when they fit', () => {
    const result = categorySummary(items(1, 4, 2, 5, 6, 3), 21);
    expect(result.summary.map(row => row.amount)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(result.summary).toEqual(result.details);
  });

  it('ranks the remainder by amount and keeps individual detail rows', () => {
    const result = categorySummary(items(4, 10, 3, 8, 5, 6, 9), 45);
    expect(result.summary.map(row => row.amount)).toEqual([10, 9, 8, 7, 6, 5]);
    expect(result.summary[3].isOther).toBe(true);
    expect(result.details.map(row => row.amount)).toEqual([10, 9, 8, 6, 5, 4, 3]);
    expect(result.otherCategories.map(row => row.totalAmount)).toEqual([4, 3]);
  });

  it('includes unallocated spending once in the six-row limit', () => {
    const result = categorySummary(items(1, 2, 3, 4, 5, 6), 30);
    expect(result.summary.map(row => row.amount)).toEqual([10, 6, 5, 4, 3, 2]);
  });
});
