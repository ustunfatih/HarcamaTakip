const CATEGORY_PALETTE = [
  '#176B5B',
  '#B56B4A',
  '#6C5B9B',
  '#B4863B',
  '#3E7C86',
  '#8C6755',
  '#52729B',
  '#6C8B72',
  '#A5535D',
  '#7E7B4B',
  '#4E7182',
  '#8B5E83',
];

/** Returns one repeatable color for a category, regardless of list order. */
export const getStableCategoryColor = (categoryId: string, categoryName = '') => {
  const key = `${categoryId}:${categoryName}`;
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  return CATEGORY_PALETTE[Math.abs(hash) % CATEGORY_PALETTE.length];
};
