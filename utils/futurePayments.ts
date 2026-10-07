import { ExpandedScheduledTransaction, FuturePaymentMonth, FutureCategoryBreakdown } from '../types';
import { parseLocalDate } from './dates';

const TR_MONTHS = [
  'OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN',
  'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK',
];

const DEFAULT_COLORS = [
  '#0075FF', '#00C853', '#FF3B30', '#FF9500', '#AF52DE',
  '#5856D6', '#FF2D55', '#34C759', '#5AC8FA',
];

/**
 * Aggregate expanded scheduled expense transactions into per-month buckets,
 * each with a category breakdown sorted by amount.
 *
 * - Income (amount >= 0) is excluded.
 * - Amounts are converted from milliunits to currency units (÷1000).
 * - Result is sorted chronologically by month key (YYYY-MM).
 */
export function buildFuturePaymentMonths(
  expanded: ExpandedScheduledTransaction[],
  options?: { colors?: string[] },
): FuturePaymentMonth[] {
  const colors = options?.colors ?? DEFAULT_COLORS;
  const months: Record<string, { txs: ExpandedScheduledTransaction[]; total: number }> = {};

  for (const t of expanded) {
    if (t.amount >= 0) continue;
    const d = parseLocalDate(t.date);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!months[key]) months[key] = { txs: [], total: 0 };
    months[key].txs.push(t);
    months[key].total += Math.abs(t.amount) / 1000;
  }

  return Object.keys(months).sort().map((key) => {
    const [yearStr, monthStr] = key.split('-');
    const year = Number(yearStr);
    const monthNum = Number(monthStr);
    const bucket = months[key];
    const catMap: Record<string, FutureCategoryBreakdown> = {};

    bucket.txs.forEach((t) => {
      const catId = t.category_id || 'uncategorized';
      if (!catMap[catId]) {
        catMap[catId] = {
          categoryId: catId,
          categoryName: t.category_name || 'Kategorisiz',
          amount: 0,
          color: colors[Object.keys(catMap).length % colors.length],
          transactions: [],
        };
      }
      catMap[catId].amount += Math.abs(t.amount) / 1000;
      catMap[catId].transactions.push(t);
    });

    return {
      month: key,
      label: `${TR_MONTHS[monthNum - 1]} ${year}`,
      total: bucket.total,
      categories: Object.values(catMap).sort((a, b) => b.amount - a.amount),
    };
  });
}
