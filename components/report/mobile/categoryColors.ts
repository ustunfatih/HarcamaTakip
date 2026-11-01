/** Number of `--ht-cat-*` tokens in web-v2.css, which vary by palette. */
const CATEGORY_COLOR_COUNT = 12;

const preferredColorIndex = (categoryId: string, categoryName: string) => {
  const key = `${categoryId}:${categoryName}`;
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  return Math.abs(hash) % CATEGORY_COLOR_COUNT;
};

/** One repeatable color for a category, for when the full list isn't known. Two categories may share it. */
export const getStableCategoryColor = (categoryId: string, categoryName = '') =>
  `var(--ht-cat-${preferredColorIndex(categoryId, categoryName)})`;

/**
 * Gives each category a color, keyed by categoryId. A category keeps its
 * preferred color from one period to the next unless a larger category already
 * holds it, in which case it takes the next free one, so `categories` should be
 * sorted by spending. Colors repeat only past the twelfth category.
 */
export const assignCategoryColors = (
  categories: ReadonlyArray<{ categoryId: string; categoryName: string }>,
): Map<string, string> => {
  const colors = new Map<string, string>();
  const taken = new Set<number>();
  for (const { categoryId, categoryName } of categories) {
    if (colors.has(categoryId)) continue;
    let index = preferredColorIndex(categoryId, categoryName);
    if (taken.size < CATEGORY_COLOR_COUNT) {
      while (taken.has(index)) index = (index + 1) % CATEGORY_COLOR_COUNT;
      taken.add(index);
    }
    colors.set(categoryId, `var(--ht-cat-${index})`);
  }
  return colors;
};
