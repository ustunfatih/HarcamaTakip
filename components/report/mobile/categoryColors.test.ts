import { describe, expect, it } from '../../../scripts/vitest-lite.cjs';
import { assignCategoryColors, getStableCategoryColor } from './categoryColors';

const categories = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    categoryId: `id-${index}`,
    categoryName: `Kategori ${index}`,
  }));

describe('assignCategoryColors', () => {
  it('never repeats a color within the first twelve categories', () => {
    const colors = assignCategoryColors(categories(12));
    expect(new Set(colors.values()).size).toBe(12);
  });

  it('still colors every category past twelve', () => {
    const colors = assignCategoryColors(categories(20));
    expect(colors.size).toBe(20);
    expect(new Set(colors.values()).size).toBe(12);
  });

  it('keeps the largest category on the same color whatever follows it', () => {
    const [first] = categories(1);
    const alone = assignCategoryColors([first]).get(first.categoryId);
    const withOthers = assignCategoryColors(categories(9)).get(first.categoryId);
    expect(withOthers).toBe(alone);
  });

  it('gives the largest category the same color as the stable lookup', () => {
    const [first] = categories(1);
    expect(assignCategoryColors([first]).get(first.categoryId))
      .toBe(getStableCategoryColor(first.categoryId, first.categoryName));
  });
});
