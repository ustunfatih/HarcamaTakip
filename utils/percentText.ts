const ONES = ["'ı", "'i", "'si", "'ü", "'ü", "'i", "'sı", "'si", "'i", "'u"];
const TENS = ['', "'u", "'si", "'u", "'ı", "'si", "'ı", "'i", "'i", "'ı"];

/**
 * Turkish possessive suffix for a whole number, as in "bütçenin %80'i" and
 * "%60'ı". The suffix follows how the number is read aloud, so it depends on
 * the last non-zero part of the number.
 */
export const possessiveSuffix = (value: number): string => {
  const n = Math.abs(Math.round(value));
  if (n === 0) return ONES[0];
  if (n % 10 !== 0) return ONES[n % 10];
  if (n % 100 !== 0) return TENS[(n % 100) / 10];
  if (n % 1000 !== 0) return "'ü"; // yüz
  if (n % 1_000_000 !== 0) return "'i"; // bin
  return "'u"; // milyon
};

/** "%310'u" */
export const percentPossessive = (value: number): string => {
  const n = Math.round(value);
  return `%${n}${possessiveSuffix(n)}`;
};
