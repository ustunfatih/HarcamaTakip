import { YNABTransaction } from '../../../types';
import {
  isExpenseTransaction,
  normalizeReportTransactions,
} from '../../../utils/transactionSemantics.js';

export const summarizeGameSpending = (transactions: YNABTransaction[]) => {
  const categories = new Map<
    string,
    { id: string; name: string; amount: number }
  >();
  let total = 0;
  for (const transaction of normalizeReportTransactions(transactions)) {
    if (!isExpenseTransaction(transaction)) continue;
    const amount = Math.abs(transaction.amount) / 1000;
    const id = transaction.category_id ||
      `uncategorized:${transaction.category_name || 'Kategorisiz'}`;
    const category = categories.get(id) ||
      { id, name: transaction.category_name || 'Kategorisiz', amount: 0 };
    category.amount += amount;
    categories.set(id, category);
    total += amount;
  }
  return {
    total,
    categories: [...categories.values()].sort((a, b) =>
      a.name.localeCompare(b.name, 'tr')
    ),
  };
};
