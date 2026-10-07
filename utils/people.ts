export type PersonKey = 'orange' | 'purple' | 'fatih' | 'none';

const FATIH_FLAG_NAMES = ['bonus', 'mastercard', 'amex'];

/**
 * Maps a YNAB transaction to the household member it belongs to. Mirrors the
 * person filter in hooks/useReportData.ts (Fatih's cards are matched by flag
 * name, the others by flag color).
 */
export const personKeyOf = (
  transaction: { flag_color?: string | null; flag_name?: string | null },
): PersonKey => {
  if (FATIH_FLAG_NAMES.includes((transaction.flag_name || '').toLowerCase())) return 'fatih';
  if (transaction.flag_color === 'orange') return 'orange';
  if (transaction.flag_color === 'purple') return 'purple';
  return 'none';
};
