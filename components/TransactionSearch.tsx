import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Filter, ChevronUp } from 'lucide-react';
import { SearchResult, QUICK_FILTERS } from '../hooks/useTransactionSearch';
import { formatCurrency } from '../utils';
import { getAdaptiveSurfaceClasses } from '../utils/ui/adaptiveSurface';

interface TransactionSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
  activeFilters: string[];
  onToggleFilter: (filterId: string) => void;
  onClearFilters: () => void;
  results: SearchResult[];
  resultCount: number;
  categoryCount: number;
  hasActiveSearch: boolean;
  onTransactionClick?: (categoryId: string, transactionId: string) => void;
}

const INITIAL_RESULTS_BATCH = 20;
const RESULTS_BATCH_SIZE = 20;

const formatDate = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
};

const highlightMatch = (text: string, query: string): React.ReactNode => {
  if (!query.trim()) return text;

  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark key={`${part}-${index}`} className="bg-yellow-200 dark:bg-yellow-700 rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
};

interface SearchResultItemProps {
  result: SearchResult;
  query: string;
  onSelect: (categoryId: string, transactionId: string) => void;
}

const SearchResultItem = memo<SearchResultItemProps>(({ result, query, onSelect }) => (
  <button
    onClick={() => onSelect(result.categoryId, result.transaction.id)}
    className="w-full px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
  >
    <div className="flex justify-between items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm text-[#191919] dark:text-white truncate">
          {highlightMatch(
            result.transaction.payee_name || 'Bilinmeyen',
            query
          )}
        </div>

        <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
          <span className="bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full truncate max-w-[150px]">
            {result.categoryName}
          </span>
          <span>{formatDate(result.transaction.date)}</span>
        </div>

        {result.matchType === 'memo' && result.transaction.memo && (
          <div className="text-xs text-gray-400 mt-1 truncate">
            Not: {highlightMatch(result.transaction.memo, query)}
          </div>
        )}
      </div>

      <div
        className={`font-bold text-sm whitespace-nowrap ${
          result.transaction.amount > 0
            ? 'text-green-600 dark:text-green-400'
            : 'text-[#191919] dark:text-white'
        }`}
      >
        {result.transaction.amount > 0 ? '+' : ''}
        <span className="font-financial">{formatCurrency(Math.abs(result.transaction.amount / 1000))}</span>
      </div>
    </div>
  </button>
));

SearchResultItem.displayName = 'SearchResultItem';

/**
 * Search input with quick filters and results display
 */
export const TransactionSearch: React.FC<TransactionSearchProps> = ({
  query,
  onQueryChange,
  activeFilters,
  onToggleFilter,
  onClearFilters,
  results,
  resultCount,
  categoryCount,
  hasActiveSearch,
  onTransactionClick,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleResultCount, setVisibleResultCount] = useState(INITIAL_RESULTS_BATCH);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Close results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        resultsRef.current &&
        !resultsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsExpanded(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Expand when typing
  useEffect(() => {
    if (query.length > 0) {
      setIsExpanded(true);
    }
  }, [query]);

  useEffect(() => {
    setVisibleResultCount(INITIAL_RESULTS_BATCH);
  }, [query, activeFilters, hasActiveSearch]);

  const handleClear = () => {
    onClearFilters();
    setIsExpanded(false);
    setShowFilters(false);
  };

  const visibleResults = useMemo(
    () => results.slice(0, visibleResultCount),
    [results, visibleResultCount]
  );

  const handleSelectResult = useCallback((categoryId: string, transactionId: string) => {
    onTransactionClick?.(categoryId, transactionId);
    setIsExpanded(false);
  }, [onTransactionClick]);

  const handleResultsScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const distanceFromBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
    if (distanceFromBottom > 64) return;

    setVisibleResultCount((prev) => (
      prev >= results.length ? prev : Math.min(prev + RESULTS_BATCH_SIZE, results.length)
    ));
  }, [results.length]);

  return (
    <div className="relative mb-4">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
          <Search size={18} />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onFocus={() => setIsExpanded(true)}
          placeholder="İşlem veya satıcı ara..."
          className="w-full pl-11 pr-20 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl text-sm font-medium text-[#191919] dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
        />

        {/* Right side buttons */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            aria-label={showFilters ? 'Filtreleri gizle' : 'Filtreleri göster'}
            type="button"
            className={`p-2 rounded-xl transition-all ${
              activeFilters.length > 0
                ? getAdaptiveSurfaceClasses('blue', 'soft')
                : 'bg-gray-100 dark:bg-zinc-800 text-gray-500'
            }`}
          >
            <Filter size={16} />
            {activeFilters.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-hig-caption2 font-bold rounded-full flex items-center justify-center">
                {activeFilters.length}
              </span>
            )}
          </button>

          {/* Clear button */}
          {hasActiveSearch && (
            <button
              onClick={handleClear}
              aria-label="Aramayı temizle"
              type="button"
              className="p-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-all"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Quick Filters */}
      {showFilters && (
        <div className="mt-2 p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl animate-fade-in">
          <div className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest mb-2">
            Hızlı Filtreler
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_FILTERS.map((filter) => (
              <button
                key={filter.id}
                onClick={() => onToggleFilter(filter.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeFilters.includes(filter.id)
                    ? getAdaptiveSurfaceClasses('blue', 'soft')
                    : 'bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-zinc-700'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {isExpanded && hasActiveSearch && (
        <div
          ref={resultsRef}
          className="absolute left-0 right-0 mt-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-xl z-50 max-h-[60vh] overflow-hidden animate-fade-in"
        >
          {/* Results header */}
          <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-800 px-4 py-2 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500">
              {resultCount} sonuç, {categoryCount} kategori
            </span>
            <button
              onClick={() => setIsExpanded(false)}
              aria-label="Sonuçları kapat"
              type="button"
              className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg"
            >
              <ChevronUp size={16} className="text-gray-400" />
            </button>
          </div>

          {/* Results list */}
          <div className="overflow-y-auto max-h-[calc(60vh-48px)]" onScroll={handleResultsScroll}>
            {results.length === 0 ? (
              <div className="p-8 text-center">
                <Search size={32} className="mx-auto text-gray-300 dark:text-zinc-600 mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                  Sonuç bulunamadı
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  Farklı bir arama terimi deneyin
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-zinc-800">
                {visibleResults.map((result, index) => (
                  <SearchResultItem
                    key={`${result.transaction.id}-${index}`}
                    result={result}
                    query={query}
                    onSelect={handleSelectResult}
                  />
                ))}

                {results.length > visibleResults.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleResultCount((prev) => Math.min(prev + RESULTS_BATCH_SIZE, results.length))}
                    className="w-full px-4 py-3 text-center text-xs font-semibold text-blue-600 dark:text-blue-400 bg-gray-50 dark:bg-zinc-800/50 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    {Math.min(RESULTS_BATCH_SIZE, results.length - visibleResults.length)} sonuç daha yükle
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionSearch;
