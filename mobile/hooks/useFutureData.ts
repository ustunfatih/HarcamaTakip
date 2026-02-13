import { useState, useEffect, useMemo, useRef } from 'react';
import { YNABService } from '../services/ynabService';
import storage from '../utils/storage';
import type {
  YNABBudgetSummary,
  ExpandedScheduledTransaction,
  FuturePaymentMonth,
  FutureCategoryBreakdown,
} from '../types/ynab';

const COLORS = [
  '#0075FF',
  '#00C853',
  '#FF3B30',
  '#FF9500',
  '#AF52DE',
  '#5856D6',
  '#FF2D55',
  '#34C759',
  '#5AC8FA',
];

const MONTHS = [
  'OCAK',
  'ŞUBAT',
  'MART',
  'NİSAN',
  'MAYIS',
  'HAZİRAN',
  'TEMMUZ',
  'AĞUSTOS',
  'EYLÜL',
  'EKİM',
  'KASIM',
  'ARALIK',
];

interface UseFutureDataReturn {
  isLoading: boolean;
  isBootstrapping: boolean;
  error: string | null;
  budgets: YNABBudgetSummary[];
  selectedBudget: string | null;
  expanded: ExpandedScheduledTransaction[];
  monthlyData: FuturePaymentMonth[];
  next30DaysTransactions: ExpandedScheduledTransaction[];
  next30Total: number;
  stats: {
    total: number;
    avg: number;
    recurring: number;
    oneTime: number;
    max: { total: number; label: string };
  };
  monthsAhead: number;
  setMonthsAhead: (months: number) => void;
  retry: () => void;
}

export default function useFutureData(): UseFutureDataReturn {
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [budgets, setBudgets] = useState<YNABBudgetSummary[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ExpandedScheduledTransaction[]>([]);
  const [monthsAhead, setMonthsAhead] = useState(6);

  // Cache refs
  const cacheKeyRef = useRef<string>('');
  const isFetchingRef = useRef(false);

  // Initialize: Load budgets
  const bootstrap = async () => {
    try {
      setIsBootstrapping(true);
      setError(null);

      const token = await storage.getItem('ynab_token');
      if (!token) {
        setError('YNAB token bulunamadı. Ayarlar sekmesinden token ekleyin.');
        return;
      }

      const service = new YNABService();
      const budgetList = await service.getBudgets();
      setBudgets(budgetList);

      if (budgetList.length > 0) {
        setSelectedBudget(budgetList[0].id);
      }
    } catch (err: any) {
      console.error('[useFutureData] Bootstrap error:', err);
      setError(err.message || 'Bütçeler yüklenirken hata oluştu.');
    } finally {
      setIsBootstrapping(false);
    }
  };

  // Fetch scheduled transactions
  const fetchData = async () => {
    if (!selectedBudget) return;
    if (isFetchingRef.current) return;

    const cacheKey = `${selectedBudget}-all-null-${monthsAhead}`;

    // Skip if we already have this data
    if (cacheKeyRef.current === cacheKey && expanded.length > 0) {
      setIsLoading(false);
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const service = new YNABService();
      const scheduled = await service.getScheduledTransactions(
        selectedBudget,
        'all',
        null
      );
      const expandedTxs = service.expandScheduledTransactions(
        scheduled,
        monthsAhead
      );
      setExpanded(expandedTxs);
      cacheKeyRef.current = cacheKey;
    } catch (err: any) {
      console.error('[useFutureData] Fetch error:', err);
      setError(err.message || 'Veriler yüklenirken hata oluştu.');
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  };

  // Bootstrap on mount
  useEffect(() => {
    bootstrap();
  }, []);

  // Fetch data when budget or monthsAhead changes
  useEffect(() => {
    if (selectedBudget && !isBootstrapping) {
      fetchData();
    }
  }, [selectedBudget, monthsAhead]);

  // Compute monthly data
  const monthlyData = useMemo((): FuturePaymentMonth[] => {
    const map: Record<string, any> = {};

    expanded.forEach((t) => {
      if (t.amount >= 0) return; // Only expenses

      const d = new Date(t.date);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

      if (!map[k]) {
        map[k] = { txs: [], total: 0 };
      }

      map[k].txs.push(t);
      map[k].total += Math.abs(t.amount) / 1000;
    });

    return Object.keys(map)
      .sort()
      .map((k) => {
        const [y, mN] = k.split('-').map(Number);
        const d = map[k];
        const cMap: Record<string, FutureCategoryBreakdown> = {};

        d.txs.forEach((t: any) => {
          const cId = t.category_id || 'un';
          if (!cMap[cId]) {
            cMap[cId] = {
              categoryId: cId,
              categoryName: t.category_name || 'Kategorisiz',
              amount: 0,
              color: COLORS[Object.keys(cMap).length % COLORS.length],
              transactions: [],
            };
          }
          cMap[cId].amount += Math.abs(t.amount) / 1000;
          cMap[cId].transactions.push(t);
        });

        return {
          month: k,
          label: `${MONTHS[mN - 1]} ${y}`,
          total: d.total,
          categories: Object.values(cMap).sort((a, b) => b.amount - a.amount),
        };
      });
  }, [expanded]);

  // Compute stats
  const stats = useMemo(() => {
    const total = monthlyData.reduce((s, m) => s + m.total, 0);
    const recurring = expanded.filter(
      (t) => t.isRecurring && t.amount < 0
    ).length;

    return {
      total,
      avg: monthlyData.length ? total / monthlyData.length : 0,
      recurring,
      oneTime: expanded.filter((t) => !t.isRecurring && t.amount < 0).length,
      max: monthlyData.reduce(
        (max, m) => (m.total > max.total ? m : max),
        { total: 0, label: '-' }
      ),
    };
  }, [monthlyData, expanded]);

  // Next 30 days transactions
  const next30DaysTransactions = useMemo(() => {
    const now = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);

    return expanded
      .filter((t) => {
        const d = new Date(t.date);
        return t.amount < 0 && d >= now && d <= thirtyDaysLater;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [expanded]);

  const next30Total = useMemo(
    () => next30DaysTransactions.reduce((s, t) => s + Math.abs(t.amount) / 1000, 0),
    [next30DaysTransactions]
  );

  const retry = () => {
    cacheKeyRef.current = '';
    if (selectedBudget) {
      fetchData();
    } else {
      bootstrap();
    }
  };

  return {
    isLoading,
    isBootstrapping,
    error,
    budgets,
    selectedBudget,
    expanded,
    monthlyData,
    next30DaysTransactions,
    next30Total,
    stats,
    monthsAhead,
    setMonthsAhead,
    retry,
  };
}
