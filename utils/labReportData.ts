import type { InflowItem, LabSpendComparison, YNABTransaction } from '../types';
import { addCalendarDays } from './scheduledDate.js';
import { searchKey } from './searchKey';
import { getCategoryComparisonKey, isExpenseTransaction } from './transactionSemantics.js';

/** Compose both sides over the same number of observed days, before ranking any categories. */
export function buildLabSpendComparison(
  current: { start: string; transactions: YNABTransaction[] },
  previous: { start: string; transactions: YNABTransaction[] },
  days: number,
): LabSpendComparison | undefined {
  if (days < 1) return undefined;
  const currentEnd = addCalendarDays(current.start, days - 1);
  const previousEnd = addCalendarDays(previous.start, days - 1);
  if (!currentEnd || !previousEnd) return undefined;

  const categories = new Map<string, LabSpendComparison['categories'][number]>();
  for (const [period, side, end] of [['current', current, currentEnd], ['previous', previous, previousEnd]] as const) {
    for (const transaction of side.transactions) {
      if (transaction.date < side.start || transaction.date > end || !isExpenseTransaction(transaction)) continue;
      const label = transaction.category_name || 'Kategorisiz';
      const id = getCategoryComparisonKey(transaction.category_id, label);
      const category = categories.get(id) ?? { id, label, current: 0, previous: 0 };
      category[period] -= transaction.amount;
      categories.set(id, category);
    }
  }

  return {
    current: { start: current.start, end: currentEnd },
    previous: { start: previous.start, end: previousEnd },
    categories: [...categories.values()],
  };
}

/** Called only for incoming transactions the report has already excluded from income. */
export function labRefundEvidence(row: Pick<YNABTransaction, 'memo' | 'category_name'>): InflowItem['refundEvidence'] {
  if (/(?:^|[\s,;])#(?:iade|refund)(?=$|[\s.,;])/.test(searchKey(row.memo))) return 'memo';
  if (/^(?:iade|iadeler|refund|refunds)$/.test(searchKey(row.category_name).trim())) return 'category';
  return undefined;
}
