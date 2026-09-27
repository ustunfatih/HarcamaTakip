import type { YNABTransaction } from '../types';

export type TransactionClassification =
  | 'expense'
  | 'income'
  | 'categorized_inflow'
  | 'unclassified_inflow'
  | 'excluded';

export interface TransactionClassificationOptions {
  categoryGroupNameById?: ReadonlyMap<string, string> | Readonly<Record<string, string>>;
}

export function normalizeReportTransactions(transactions?: YNABTransaction[]): YNABTransaction[];
export function classifyTransaction(
  transaction: YNABTransaction,
  options?: TransactionClassificationOptions
): TransactionClassification;
export function isExpenseTransaction(transaction: YNABTransaction): boolean;
export function getCategoryComparisonKey(categoryId?: string | null, categoryName?: string | null): string;
export function payeeIdentityKey(transaction: Pick<YNABTransaction, 'payee_id' | 'payee_name'>): string;
