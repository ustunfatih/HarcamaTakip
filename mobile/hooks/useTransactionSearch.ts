/**
 * Transaction search and filtering hook
 * Ported from /hooks/useTransactionSearch.ts - platform-agnostic
 */

import { useState, useMemo, useCallback } from 'react';
import { ReportData, CategorySpending, SearchIndexEntry, YNABTransaction } from '../types/ynab';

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
    id: 'refunds',
    label: 'İadeler',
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
      const categoryLower = category.categoryName.toLowerCase();
      category.transactions.forEach((transaction: YNABTransaction) => {
        flattened.push({
          transaction,
          categoryName: category.categoryName,
          categoryId: category.categoryId,
          payeeLower: (transaction.payee_name || '').toLowerCase(),
          memoLower: (transaction.memo || '').toLowerCase(),
          categoryLower,
        });
      });
    });

    return flattened;
  }, [reportData]);

  // Perform search with memoization
  const results = useMemo(() => {
    if (!reportData || !hasActiveSearch) return [];

    const searchResults: SearchResult[] = [];
    const normalizedQuery = query.toLowerCase().trim();

    searchableTransactions.forEach((entry) => {
      const transaction = entry.transaction;
        // Apply quick filters first
        if (activeFilters.length > 0) {
          const passesFilters = activeFilters.every((filterId) => {
            const filter = QUICK_FILTERS.find((f) => f.id === filterId);
            return filter ? filter.filter(transaction) : true;
          });

          if (!passesFilters) return;
        }

        // If no query, include all transactions that pass filters
        if (!normalizedQuery) {
          searchResults.push({
            transaction,
            categoryName: entry.categoryName,
            categoryId: entry.categoryId,
            matchType: 'payee',
            matchedText: transaction.payee_name || '',
          });
          return;
        }

        // Search in payee name
        if (entry.payeeLower.includes(normalizedQuery)) {
          searchResults.push({
            transaction,
            categoryName: entry.categoryName,
            categoryId: entry.categoryId,
            matchType: 'payee',
            matchedText: transaction.payee_name || '',
          });
          return;
        }

        // Search in memo
        if (entry.memoLower.includes(normalizedQuery)) {
          searchResults.push({
            transaction,
            categoryName: entry.categoryName,
            categoryId: entry.categoryId,
            matchType: 'memo',
            matchedText: transaction.memo || '',
          });
          return;
        }

        // Search in category name
        if (entry.categoryLower.includes(normalizedQuery)) {
          searchResults.push({
            transaction,
            categoryName: entry.categoryName,
            categoryId: entry.categoryId,
            matchType: 'category',
            matchedText: entry.categoryName,
          });
        }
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
