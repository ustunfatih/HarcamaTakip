import { searchKey } from '../utils/searchKey';

type SearchIndexWorkerEntry = {
  transaction: {
    payee_name?: string | null;
    memo?: string | null;
    [key: string]: unknown;
  };
  categoryName: string;
  categoryId: string;
};

self.onmessage = (event: MessageEvent<SearchIndexWorkerEntry[]>) => {
  const entries = Array.isArray(event.data) ? event.data : [];
  self.postMessage(entries.map((entry) => ({
    transaction: entry.transaction,
    categoryName: entry.categoryName,
    categoryId: entry.categoryId,
    payeeKey: searchKey(entry.transaction.payee_name),
    memoKey: searchKey(entry.transaction.memo),
    categoryKey: searchKey(entry.categoryName),
  })));
};
