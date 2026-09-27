import { useState, useMemo, useCallback } from 'react';
import { ReportData, CategorySpending, SearchIndexEntry, YNABTransaction } from '../types';
import { searchKey } from '../utils/searchKey';

export interface SearchResult {
  transaction: YNABTransaction;
  categoryName: string;
  categoryId: string;
  matchType: 'payee' | 'memo' | 'category';
  matchedText: string;
}

export interface SearchFilter {
  id: string;
  label: string;
  filter: (t: YNABTransaction) => boolean;
}

// Predefined quick filters
export const QUICK_FILTERS: SearchFilter[] = [
  {
    id: 'positive-inflows',
    label: 'Pozitif hareketler',
    filter: (t) => t.amount > 0,
  },
  {
    id: 'over1000',
    label: '₺1000+',
    filter: (t) => Math.abs(t.amount) >= 1000000, // YNAB uses milliunits
  },
  {
    id: 'over500',
    label: '₺500+',
    filter: (t) => Math.abs(t.amount) >= 500000,
  },
  {
    id: 'thisWeek',
    label: 'Bu Hafta',
    filter: (t) => {
      const txDate = new Date(t.date);
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return txDate >= weekAgo;
    },
  },
];

/**
 * Build one search-index row. Keys are folded via `searchKey` so lookups are
 * case- and diacritic-insensitive; `useReportData` builds its prebuilt index
 * the same way.
 */
export const buildSearchIndexEntry = (
  transaction: YNABTransaction,
  categoryId: string,
  categoryName: string,
  categoryKey: string = searchKey(categoryName)
): SearchIndexEntry => ({
  transaction,
  categoryName,
  categoryId,
  payeeKey: searchKey(transaction.payee_name),
  memoKey: searchKey(transaction.memo),
  categoryKey,
});

/**
 * Match a single index row against an already-folded query. Returns the first
 * match by precedence (payee, then memo, then category), or null.
 * `normalizedQuery` must come from `searchKey` — both sides have to be folded
 * or Turkish input silently stops matching.
 */
export const matchSearchEntry = (
  entry: SearchIndexEntry,
  normalizedQuery: string
): SearchResult | null => {
  const { transaction } = entry;
  const base = {
    transaction,
    categoryName: entry.categoryName,
    categoryId: entry.categoryId,
  };

  // No query: everything that reached here passed the active filters.
  if (!normalizedQuery) {
    return { ...base, matchType: 'payee', matchedText: transaction.payee_name || '' };
  }
  if (entry.payeeKey.includes(normalizedQuery)) {
    return { ...base, matchType: 'payee', matchedText: transaction.payee_name || '' };
  }
  if (entry.memoKey.includes(normalizedQuery)) {
    return { ...base, matchType: 'memo', matchedText: transaction.memo || '' };
  }
  if (entry.categoryKey.includes(normalizedQuery)) {
    return { ...base, matchType: 'category', matchedText: entry.categoryName };
  }
  return null;
};

interface UseTransactionSearchProps {
  reportData: ReportData | null;
}

interface UseTransactionSearchReturn {
  query: string;
  setQuery: (query: string) => void;
  activeFilters: string[];
  toggleFilter: (filterId: string) => void;
  clearFilters: () => void;
  results: SearchResult[];
  resultCount: number;
  categoryCount: number;
  isSearching: boolean;
  hasActiveSearch: boolean;
}

/**
 * Hook for searching and filtering transactions across all categories
 */
export const useTransactionSearch = ({
  reportData,
}: UseTransactionSearchProps): UseTransactionSearchReturn => {
  const [query, setQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const toggleFilter = useCallback((filterId: string) => {
    setActiveFilters((prev) =>
      prev.includes(filterId)
        ? prev.filter((id) => id !== filterId)
        : [...prev, filterId]
    );
  }, []);

  const clearFilters = useCallback(() => {
    setActiveFilters([]);
    setQuery('');
  }, []);

  const hasActiveSearch = query.trim().length > 0 || activeFilters.length > 0;

  const searchableTransactions = useMemo<SearchIndexEntry[]>(() => {
    if (!reportData) return [];
    if (reportData.searchIndex && reportData.searchIndex.length > 0) {
      return reportData.searchIndex;
    }
    const flattened: SearchIndexEntry[] = [];

    reportData.categories.forEach((category: CategorySpending) => {
      const categoryKey = searchKey(category.categoryName);
      category.transactions.forEach((transaction: YNABTransaction) => {
        flattened.push(
          buildSearchIndexEntry(
            transaction,
            category.categoryId,
            category.categoryName,
            categoryKey
          )
        );
      });
    });

    return flattened;
  }, [reportData]);

  // Perform search with memoization
  const results = useMemo(() => {
    if (!reportData || !hasActiveSearch) return [];

    const searchResults: SearchResult[] = [];
    const normalizedQuery = searchKey(query.trim());

    searchableTransactions.forEach((entry) => {
      // Apply quick filters first
      if (activeFilters.length > 0) {
        const passesFilters = activeFilters.every((filterId) => {
          const filter = QUICK_FILTERS.find((f) => f.id === filterId);
          return filter ? filter.filter(entry.transaction) : true;
        });

        if (!passesFilters) return;
      }

      const match = matchSearchEntry(entry, normalizedQuery);
      if (match) searchResults.push(match);
    });

    // Sort by amount (highest first)
    return searchResults.sort(
      (a, b) => Math.abs(b.transaction.amount) - Math.abs(a.transaction.amount)
    );
  }, [reportData, query, activeFilters, hasActiveSearch, searchableTransactions]);

  // Count unique categories in results
  const categoryCount = useMemo(() => {
    const uniqueCategories = new Set(results.map((r) => r.categoryId));
    return uniqueCategories.size;
  }, [results]);

  return {
    query,
    setQuery,
    activeFilters,
    toggleFilter,
    clearFilters,
    results,
    resultCount: results.length,
    categoryCount,
    isSearching: hasActiveSearch,
    hasActiveSearch,
  };
};

export default useTransactionSearch;
