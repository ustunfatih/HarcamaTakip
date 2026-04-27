import { describe, it, expect } from '../../scripts/vitest-lite.cjs';
import { computeEffectiveBudget } from '../../utils/budgets/computeEffectiveBudget';
import { prorateMonthlyTarget } from '../../utils/budgets/prorateBudget';
import { UserBudget } from '../../types';

declare const require: any;
declare const process: any;

const makeUser = (overrides: Partial<UserBudget> = {}): UserBudget => ({
  id: 'baris',
  flagValue: 'orange',
  label: 'Barış',
  monthlyTotal: 0,
  categories: {},
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

// ── computeEffectiveBudget ──────────────────────────────────────────────────

describe('computeEffectiveBudget', () => {
  describe('empty budgets', () => {
    it('returns hasData:false when budgets array is empty', () => {
      const result = computeEffectiveBudget([], '');
      expect(result.hasData).toBe(false);
      expect(result.source).toBe('none');
    });

    it('returns hasData:false for specific flag with no matching user', () => {
      const result = computeEffectiveBudget([], 'orange');
      expect(result.hasData).toBe(false);
    });

    it('returns hasData:false when all users have zero total and no categories', () => {
      const budgets = [makeUser({ monthlyTotal: 0, categories: {} })];
      const result = computeEffectiveBudget(budgets, '');
      expect(result.hasData).toBe(false);
    });
  });

  describe('Tümü (selectedFlag empty string)', () => {
    it('aggregates monthlyTotal from users with total > 0', () => {
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 25000 }),
        makeUser({ id: 'sengul', flagValue: 'purple', label: 'Şengül', monthlyTotal: 20000 }),
        makeUser({ id: 'fatih', flagValue: 'fatih', label: 'Fatih', monthlyTotal: 0 }),
      ];
      const result = computeEffectiveBudget(budgets, '');
      expect(result.hasData).toBe(true);
      expect(result.monthlyTotal).toBe(45000);
      expect(result.source).toBe('all');
      expect(result.userLabel).toBe('Tüm kullanıcılar');
    });

    it('merges category targets by summing duplicates across users', () => {
      const catId = 'cat-yemek-123';
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 25000, categories: { [catId]: 7000 } }),
        makeUser({ id: 'sengul', flagValue: 'purple', monthlyTotal: 20000, categories: { [catId]: 5000 } }),
      ];
      const result = computeEffectiveBudget(budgets, '');
      expect(result.categoryTargets[catId]).toBe(12000);
    });

    it('includes users with category targets but zero monthlyTotal', () => {
      const catId = 'cat-ulasim';
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 0, categories: { [catId]: 3000 } }),
      ];
      const result = computeEffectiveBudget(budgets, '');
      expect(result.hasData).toBe(true);
      expect(result.categoryTargets[catId]).toBe(3000);
    });

    it('returns empty categoryTargets when no user has any', () => {
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 25000, categories: {} }),
      ];
      const result = computeEffectiveBudget(budgets, '');
      expect(result.categoryTargets).toEqual({});
    });
  });

  describe('specific flag', () => {
    it('returns data for the matching user', () => {
      const catId = 'cat-market';
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 25000, categories: { [catId]: 7000 } }),
        makeUser({ id: 'sengul', flagValue: 'purple', monthlyTotal: 20000, categories: {} }),
      ];
      const result = computeEffectiveBudget(budgets, 'orange');
      expect(result.hasData).toBe(true);
      expect(result.monthlyTotal).toBe(25000);
      expect(result.categoryTargets[catId]).toBe(7000);
      expect(result.source).toBe('user');
      expect(result.userLabel).toBe('Barış bütçesi');
    });

    it('returns hasData:false when matched user has no data', () => {
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 0, categories: {} }),
      ];
      const result = computeEffectiveBudget(budgets, 'orange');
      expect(result.hasData).toBe(false);
      expect(result.source).toBe('none');
    });

    it('returns hasData:true when user has category targets but zero monthlyTotal', () => {
      const catId = 'cat-eglence';
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 0, categories: { [catId]: 2000 } }),
      ];
      const result = computeEffectiveBudget(budgets, 'orange');
      expect(result.hasData).toBe(true);
      expect(result.categoryTargets[catId]).toBe(2000);
    });

    it('does not return other users categories', () => {
      const catId = 'cat-market';
      const budgets = [
        makeUser({ id: 'baris', flagValue: 'orange', monthlyTotal: 25000, categories: {} }),
        makeUser({ id: 'sengul', flagValue: 'purple', monthlyTotal: 20000, categories: { [catId]: 5000 } }),
      ];
      const result = computeEffectiveBudget(budgets, 'orange');
      expect(result.categoryTargets[catId]).toBe(undefined);
    });
  });
});

// ── prorateMonthlyTarget ────────────────────────────────────────────────────

describe('prorateMonthlyTarget', () => {
  it('returns full monthlyTarget for a complete 30-day month (April)', () => {
    const result = prorateMonthlyTarget(30000, '2026-04-01', '2026-04-30');
    expect(result).toBe(30000);
  });

  it('returns full monthlyTarget for a complete 31-day month (January)', () => {
    const result = prorateMonthlyTarget(31000, '2026-01-01', '2026-01-31');
    expect(result).toBe(31000);
  });

  it('prorates correctly for 7 days in a 30-day month', () => {
    // 25000 × 7/30 ≈ 5833.33
    const result = prorateMonthlyTarget(25000, '2026-04-01', '2026-04-07');
    const expected = 25000 * (7 / 30);
    expect(result).toBe(expected);
  });

  it('prorates correctly for 15 days in a 31-day month', () => {
    const result = prorateMonthlyTarget(31000, '2026-01-01', '2026-01-15');
    const expected = 31000 * (15 / 31);
    expect(result).toBe(expected);
  });

  it('returns 0 for zero or negative monthlyTarget', () => {
    expect(prorateMonthlyTarget(0, '2026-04-01', '2026-04-30')).toBe(0);
    expect(prorateMonthlyTarget(-5000, '2026-04-01', '2026-04-30')).toBe(0);
  });

  it('handles single-day ranges (start === end)', () => {
    // 1 day in 30-day month
    const result = prorateMonthlyTarget(30000, '2026-04-15', '2026-04-15');
    const expected = 30000 * (1 / 30);
    expect(result).toBe(expected);
  });

  it('anchors to startDate month for cross-month ranges', () => {
    // April has 30 days; range is Apr 15 – May 15 = 31 days → 25000 × 31/30
    const result = prorateMonthlyTarget(25000, '2026-04-15', '2026-05-15');
    const expected = 25000 * (31 / 30);
    expect(result).toBe(expected);
  });

  it('handles February correctly in a non-leap year (28 days)', () => {
    const result = prorateMonthlyTarget(28000, '2026-02-01', '2026-02-28');
    expect(result).toBe(28000);
  });

  it('handles February in a leap year (29 days)', () => {
    const result = prorateMonthlyTarget(29000, '2024-02-01', '2024-02-29');
    expect(result).toBe(29000);
  });
});
