import React from 'react';
import { TransactionSearch } from '../../TransactionSearch';
import { useTransactionSearch } from '../../../hooks/useTransactionSearch';
import { ReportData } from '../../../types';

interface LedgerMobileSearchPanelProps {
  reportData: ReportData;
  disabled: boolean;
  onTransactionClick: (categoryId: string, transactionId: string) => void;
}

export const LedgerMobileSearchPanel = React.memo<LedgerMobileSearchPanelProps>(({
  reportData,
  disabled,
  onTransactionClick,
}) => {
  const search = useTransactionSearch({ reportData: disabled ? null : reportData });

  if (disabled) {
    return null;
  }

  return (
    <TransactionSearch
      query={search.query}
      onQueryChange={search.setQuery}
      activeFilters={search.activeFilters}
      onToggleFilter={search.toggleFilter}
      onClearFilters={search.clearFilters}
      results={search.results}
      resultCount={search.resultCount}
      categoryCount={search.categoryCount}
      hasActiveSearch={search.hasActiveSearch}
      onTransactionClick={onTransactionClick}
    />
  );
});

LedgerMobileSearchPanel.displayName = 'LedgerMobileSearchPanel';
