import { SearchIndexEntry, YNABTransaction } from '../types';
import { searchKey } from './searchKey';

interface SearchIndexWorkerInput {
  transaction: YNABTransaction;
  categoryName: string;
  categoryId: string;
}

const buildInline = (entries: SearchIndexWorkerInput[]): SearchIndexEntry[] => entries.map((entry) => ({
  ...entry,
  payeeKey: searchKey(entry.transaction.payee_name),
  memoKey: searchKey(entry.transaction.memo),
  categoryKey: searchKey(entry.categoryName),
}));

/** Builds large searchable indexes off the report render thread when possible. */
export const buildSearchIndexAsync = (entries: SearchIndexWorkerInput[]): Promise<SearchIndexEntry[]> => {
  if (entries.length < 250 || typeof Worker === 'undefined') {
    return Promise.resolve(buildInline(entries));
  }

  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('../workers/searchIndex.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      resolve(buildInline(entries));
      return;
    }

    const fallbackTimer = window.setTimeout(() => {
      worker.terminate();
      resolve(buildInline(entries));
    }, 1800);

    worker.onmessage = (event: MessageEvent<SearchIndexEntry[]>) => {
      window.clearTimeout(fallbackTimer);
      worker.terminate();
      resolve(Array.isArray(event.data) ? event.data : buildInline(entries));
    };
    worker.onerror = () => {
      window.clearTimeout(fallbackTimer);
      worker.terminate();
      resolve(buildInline(entries));
    };
    worker.postMessage(entries);
  });
};
