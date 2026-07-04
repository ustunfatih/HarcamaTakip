import { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../types';
import { filterMissingPayee } from '../utils/missingPayee';

export interface MissingPayeeData {
  missingTransactions: YNABTransaction[];
  payeeSuggestions: string[];
}

/** Only meaningful in the "Tümü" (all) view — a single person's flag never has this ambiguity to resolve here. */
export function useMissingPayeeTransactions(reportData: ReportData, selectedFlag: string): MissingPayeeData {
  return useMemo(() => {
    if (selectedFlag !== '') return { missingTransactions: [], payeeSuggestions: [] };

    const all = reportData.categories.flatMap((c) => c.transactions);
    const missingTransactions = filterMissingPayee(all);

    const seen = new Set<string>();
    const payeeSuggestions: string[] = [];
    for (const t of all) {
      if (t.payee_name && !seen.has(t.payee_name)) {
        seen.add(t.payee_name);
        payeeSuggestions.push(t.payee_name);
      }
    }

    return { missingTransactions, payeeSuggestions };
  }, [reportData, selectedFlag]);
}
