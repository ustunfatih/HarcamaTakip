import { useCallback, useEffect, useRef, useState } from 'react';
import { RateLimitError, RequestAbortedError, YNABService } from '../services/ynabService';
import {
  BudgetCategorySummary,
  BudgetOverview,
  CashFlowForecast,
  CategorySpending,
  ComparisonConfig,
  ComparisonDataPoint,
  ExpandedScheduledTransaction,
  FuturePaymentMonth,
  NetWorthSnapshot,
  ReportBrief,
  ReportData,
  YNABAccount,
  YNABBudgetCategory,
  YNABBudgetSummary,
  YNABScheduledTransaction,
  YNABTransaction,
  YtdComparisonContext,
  YtdMonthlySeries,
} from '../types';
import {
  CURRENCY_SYMBOLS,
  decompressData,
  getCurrencyCode,
  getCurrencySymbol,
  setCurrency,
} from '../utils';
import { applyMerchantRules, loadMerchantRules } from '../utils/merchantRules';
import { logPerf, isPerfEnabled } from '../utils/perf';
import {
  buildReportBrief,
  buildPreviousEqualRange,
  getFixedMonthlyComparisonRange,
  getFixedWeeklyComparisonRange,
  normalizeTransactionsForReport,
} from '../utils/reportBrief';
import { getCapDay } from '../components/report/mobile/kumulatifUtils';
import { LOCAL_SNAPSHOT_STORAGE_KEY, parseLocalSnapshot, serializeLocalSnapshot } from '../utils/localSnapshot';
import { buildFuturePaymentMonths } from '../utils/futurePayments';
import { buildMonthlyIntelligence } from '../utils/monthlyIntelligence';
import { buildSearchIndexAsync } from '../utils/searchIndexWorker';

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const SAFE_TO_SPEND_DAYS = 30;
const MIN_GENERATE_INTERVAL_MS = 1200;
const SCHEDULED_CACHE_TTL_MS = 5 * 60 * 1000;

type ScheduledCacheEntry = {
  cachedAt: number;
  scheduled: YNABScheduledTransaction[];
  expandedByMonths: Map<number, ExpandedScheduledTransaction[]>;
};

const scheduledTransactionsCache = new Map<string, ScheduledCacheEntry>();
const scheduledInFlightRequests = new Map<string, Promise<YNABScheduledTransaction[]>>();
const apiInFlightRequests = new Map<string, Promise<unknown>>();

const deduplicatedFetch = <T>(key: string, fetcher: () => Promise<T>): Promise<T> => {
  const existing = apiInFlightRequests.get(key);
  if (existing) return existing as Promise<T>;
  const request = fetcher().finally(() => {
    apiInFlightRequests.delete(key);
  });
  apiInFlightRequests.set(key, request);
  return request;
};

type ReportSnapshot = {
  signature: string;
  rawTransactions: YNABTransaction[];
  prevTransactions: YNABTransaction[];
  historyTransactions: YNABTransaction[];
  budgetCategories: YNABBudgetCategory[] | null;
  scheduledTransactions: YNABScheduledTransaction[] | null;
};

const toScheduledCacheKey = (budgetId: string, accountId: string, flagFilter: string | null) =>
  `${budgetId}::${accountId || 'all'}::${flagFilter || ''}`;

const getValidScheduledCacheEntry = (key: string): ScheduledCacheEntry | null => {
  const entry = scheduledTransactionsCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > SCHEDULED_CACHE_TTL_MS) {
    scheduledTransactionsCache.delete(key);
    return null;
  }
  return entry;
};

/**
 * Apply YNAB flag filter client-side — mirrors the logic in ynabService.getTransactions.
 * Used to avoid a round-trip when only the flag changes (transactions are already cached).
 */
const applyFlagFilter = (transactions: YNABTransaction[], flagFilter: string | null): YNABTransaction[] => {
  if (!flagFilter) return transactions;
  return transactions.filter((t) => {
    if (flagFilter === 'fatih') {
      const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
      return ['bonus', 'mastercard', 'amex'].includes(fName);
    }
    return t.flag_color === flagFilter;
  });
};

const setScheduledCacheEntry = (key: string, scheduled: YNABScheduledTransaction[]): ScheduledCacheEntry => {
  const nextEntry: ScheduledCacheEntry = {
    cachedAt: Date.now(),
    scheduled,
    expandedByMonths: new Map<number, ExpandedScheduledTransaction[]>(),
  };
  scheduledTransactionsCache.set(key, nextEntry);
  if (scheduledTransactionsCache.size > 50) {
    const oldestKey = scheduledTransactionsCache.keys().next().value!;
    scheduledTransactionsCache.delete(oldestKey);
  }
  return nextEntry;
};

export const getCachedExpandedScheduledTransactions = (
  budgetId: string,
  accountId: string,
  flagFilter: string | null,
  monthsAhead: number
): ExpandedScheduledTransaction[] | null => {
  if (!budgetId) return null;
  const key = toScheduledCacheKey(budgetId, accountId, flagFilter);
  const entry = getValidScheduledCacheEntry(key);
  if (!entry) return null;
  const cachedExpanded = entry.expandedByMonths.get(monthsAhead);
  if (cachedExpanded) return cachedExpanded;

  const service = new YNABService();
  const expanded = service.expandScheduledTransactions(entry.scheduled, monthsAhead);
  entry.expandedByMonths.set(monthsAhead, expanded);
  return expanded;
};

export const fetchScheduledTransactionsShared = async (
  service: YNABService,
  budgetId: string,
  accountId: string,
  flagFilter: string | null,
  signal?: AbortSignal,
  noCache?: boolean,
): Promise<YNABScheduledTransaction[]> => {
  const key = toScheduledCacheKey(budgetId, accountId, flagFilter);
  const cached = getValidScheduledCacheEntry(key);
  if (cached) return cached.scheduled;

  if (!signal) {
    const inFlight = scheduledInFlightRequests.get(key);
    if (inFlight) return inFlight;
  }

  const request = service.getScheduledTransactions(budgetId, accountId, flagFilter, { signal, noCache })
    .then((scheduled) => {
      setScheduledCacheEntry(key, scheduled);
      return scheduled;
    })
    .finally(() => {
      scheduledInFlightRequests.delete(key);
    });

  if (!signal) {
    scheduledInFlightRequests.set(key, request);
  }
  return request;
};

const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateSafe = (dateString: string): Date | null => {
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toBudgetMonth = (dateString: string): string => {
  const [year, month] = dateString.split('-');
  return `${year}-${month}-01`;
};

const addYearsClamped = (date: Date, years: number): Date => {
  const target = new Date(date);
  const originalDay = target.getDate();
  target.setFullYear(target.getFullYear() + years);
  if (target.getDate() !== originalDay) {
    target.setDate(0);
  }
  return target;
};

const minDateString = (dates: string[]): string =>
  dates.reduce((min, current) => (current < min ? current : min));

const maxDateString = (dates: string[]): string =>
  dates.reduce((max, current) => (current > max ? current : max));

const filterTransactionsByDateRange = (
  transactions: YNABTransaction[],
  startDate: string,
  endDate: string
): YNABTransaction[] =>
  transactions.filter((transaction) => transaction.date >= startDate && transaction.date <= endDate);

const isSpendTransaction = (transaction: YNABTransaction): boolean =>
  transaction.amount < 0 && transaction.category_name !== 'Split' && !transaction.transfer_account_id && !transaction.deleted;

const sumSpending = (transactions: YNABTransaction[]): number =>
  transactions.reduce((sum, transaction) => sum + (isSpendTransaction(transaction) ? Math.abs(transaction.amount) / 1000 : 0), 0);

/** Buckets spend into a 12-slot array indexed by calendar month (0 = Ocak). */
const sumSpendingByMonth = (transactions: YNABTransaction[]): number[] => {
  const months = new Array(12).fill(0);
  transactions.forEach((transaction) => {
    if (!isSpendTransaction(transaction)) return;
    const monthIndex = Number(transaction.date.slice(5, 7)) - 1;
    if (monthIndex < 0 || monthIndex > 11) return;
    months[monthIndex] += Math.abs(transaction.amount) / 1000;
  });
  return months;
};

const buildTopCategoryDriver = (
  currentTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[]
): YtdComparisonContext['topDriver'] => {
  const toMap = (transactions: YNABTransaction[]) => {
    const map = new Map<string, { label: string; amount: number }>();
    transactions.filter(isSpendTransaction).forEach((transaction) => {
      const label = transaction.category_name || 'Kategorisiz';
      const key = label.toLowerCase();
      const current = map.get(key) || { label, amount: 0 };
      current.amount += Math.abs(transaction.amount) / 1000;
      map.set(key, current);
    });
    return map;
  };

  const current = toMap(currentTransactions);
  const previous = toMap(previousTransactions);
  const keys = new Set([...current.keys(), ...previous.keys()]);
  return Array.from(keys)
    .map((key) => {
      const currentEntry = current.get(key);
      const previousEntry = previous.get(key);
      const currentAmount = currentEntry?.amount || 0;
      const previousAmount = previousEntry?.amount || 0;
      return {
        label: currentEntry?.label || previousEntry?.label || 'Kategorisiz',
        amountDelta: currentAmount - previousAmount,
        currentAmount,
        previousAmount,
      };
    })
    .sort((left, right) => Math.abs(right.amountDelta) - Math.abs(left.amountDelta))[0];
};

const buildCashFlowForecast = (
  startingBalance: number,
  scheduled: ExpandedScheduledTransaction[],
  horizonDays: number
) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const horizonDate = new Date(today);
  horizonDate.setDate(horizonDate.getDate() + horizonDays);

  const dailyMap: Record<string, { inflow: number; outflow: number }> = {};
  let upcomingInflows = 0;
  let upcomingOutflows = 0;

  scheduled.forEach((t) => {
    const date = new Date(t.date);
    if (Number.isNaN(date.getTime())) return;
    if (date < today || date > horizonDate) return;
    const amount = t.amount / 1000;
    if (amount >= 0) upcomingInflows += amount;
    else upcomingOutflows += Math.abs(amount);
    const key = toLocalDateString(date);
    if (!dailyMap[key]) dailyMap[key] = { inflow: 0, outflow: 0 };
    if (amount >= 0) dailyMap[key].inflow += amount;
    else dailyMap[key].outflow += Math.abs(amount);
  });

  let balance = startingBalance;
  let minimumBalance = startingBalance;
  const points = [];

  for (let i = 0; i <= horizonDays; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const key = toLocalDateString(date);
    const day = dailyMap[key] || { inflow: 0, outflow: 0 };
    balance += day.inflow - day.outflow;
    minimumBalance = Math.min(minimumBalance, balance);
    points.push({ date: key, balance, inflow: day.inflow, outflow: day.outflow });
  }

  const safeToSpend = startingBalance + upcomingInflows - upcomingOutflows;
  const safeToSpendPerDay = horizonDays > 0 ? safeToSpend / horizonDays : safeToSpend;

  return {
    horizonDays,
    startingBalance,
    endingBalance: balance,
    minimumBalance,
    upcomingInflows,
    upcomingOutflows,
    safeToSpend,
    safeToSpendPerDay,
    points,
  };
};

interface UseReportDataReturn {
  step: number;
  setStep: (step: number) => void;
  isLoading: boolean;
  isBootstrapping: boolean;
  isBackgroundRefreshing: boolean;
  error: string | null;
  lastError: Error | null;
  isSharedView: boolean;
  budgets: YNABBudgetSummary[];
  accounts: YNABAccount[];
  selectedBudget: string;
  selectedAccount: string;
  selectedFlag: string;
  reportData: ReportData | null;
  reportBrief: ReportBrief | null;
  selectedDatePreset: string;
  showCustomDateInput: boolean;
  startDate: string;
  endDate: string;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  setSelectedAccount: (id: string) => void;
  setSelectedFlag: (flag: string) => void;
  setShowCustomDateInput: (value: boolean) => void;
  generateReport: (
    overrideStart?: string,
    overrideEnd?: string,
    overrideFlag?: string,
    overrideBudget?: string,
    overrideAccount?: string,
    overridePreset?: string,
    silent?: boolean
  ) => Promise<void>;
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }) => void;
  onBudgetChange: (budgetId: string) => Promise<void>;
  refreshFromLocalSnapshot: () => Promise<void>;
  forceRefresh: () => Promise<void>;
  retry: () => void;
  resetView: (message?: string) => void;
}

export const useReportData = (enabled = true): UseReportDataReturn => {
  const hasInitializedRef = useRef(false);
  const reportRequestIdRef = useRef(0);
  const activeAbortControllerRef = useRef<AbortController | null>(null);
  const lastGenerateSignatureRef = useRef<string>('');
  const lastGenerateStartedAtRef = useRef(0);
  const rateLimitUntilRef = useRef<number>(0);
  const reportSnapshotRef = useRef<ReportSnapshot | null>(null);
  const forceGenerateRef = useRef(false);
  const forceApiCacheRef = useRef(false);
  const preferLocalSnapshotRef = useRef(false);
  /** Caches the full unfiltered transaction superset so flag changes skip the network. */
  const rawUnfilteredTxCacheRef = useRef<{ key: string; transactions: YNABTransaction[] } | null>(null);
  /** Stable identity map for category.transactions arrays — prevents cascade useMemo in CategoryCards. */
  const stableCategoryTxRef = useRef<Map<string, YNABTransaction[]>>(new Map());

  const [step, setStep] = useState<number>(2);
  const [isLoading, setIsLoading] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isBackgroundRefreshing, setIsBackgroundRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastError, setLastError] = useState<Error | null>(null);
  const [isSharedView, setIsSharedView] = useState(false);

  const [budgets, setBudgets] = useState<YNABBudgetSummary[]>([]);
  const [selectedBudget, setSelectedBudget] = useState<string>('');
  const [accounts, setAccounts] = useState<YNABAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedFlag, setSelectedFlag] = useState<string>('');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [reportBrief, setReportBrief] = useState<ReportBrief | null>(null);
  const [showCustomDateInput, setShowCustomDateInput] = useState(false);
  const [selectedDatePreset, setSelectedDatePreset] = useState<string>('thisMonth');

  const today = new Date();
  const [startDate, setStartDate] = useState<string>(
    toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1))
  );
  const [endDate, setEndDate] = useState<string>(
    toLocalDateString(new Date(today.getFullYear(), today.getMonth() + 1, 0))
  );

  const restoreLocalSnapshot = useCallback((): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      const snapshot = localStorage.getItem(LOCAL_SNAPSHOT_STORAGE_KEY);
      if (!snapshot) return false;
      const restored = parseLocalSnapshot(snapshot);
      if (!restored) {
        // Stale/lossy snapshot from an older app version — drop it.
        localStorage.removeItem(LOCAL_SNAPSHOT_STORAGE_KEY);
        return false;
      }
      setReportData(restored);
      setStep(3);
      setIsSharedView(false);
      return true;
    } catch {
      // Local snapshot is best-effort only
      return false;
    }
  }, []);

  const scheduleYtdContextLoad = useCallback((options: {
    requestId: number;
    budgetId: string;
    accountId: string;
    flag: string;
    referenceEndDate: string;
  }) => {
    const run = async () => {
      const referenceEnd = parseDateSafe(options.referenceEndDate);
      if (!referenceEnd) return;
      const currentStart = new Date(referenceEnd.getFullYear(), 0, 1);
      const previousEnd = addYearsClamped(referenceEnd, -1);
      const previousStart = new Date(previousEnd.getFullYear(), 0, 1);
      const currentStartStr = toLocalDateString(currentStart);
      const currentEndStr = toLocalDateString(referenceEnd);
      const previousStartStr = toLocalDateString(previousStart);
      const previousEndStr = toLocalDateString(previousEnd);

      try {
        const service = new YNABService();
        const [currentRaw, previousRaw] = await Promise.all([
          service.getTransactions(options.budgetId, options.accountId, currentStartStr, currentEndStr, null),
          service.getTransactions(options.budgetId, options.accountId, previousStartStr, previousEndStr, null),
        ]);

        if (options.requestId !== reportRequestIdRef.current) return;

        const currentTransactions = applyFlagFilter(currentRaw, options.flag || null);
        const previousTransactions = applyFlagFilter(previousRaw, options.flag || null);
        const currentTotal = sumSpending(currentTransactions);
        const previousTotal = sumSpending(previousTransactions);
        const deltaAmount = currentTotal - previousTotal;
        const deltaPct = previousTotal > 0 ? (deltaAmount / previousTotal) * 100 : null;
        const topDriver = buildTopCategoryDriver(currentTransactions, previousTransactions);
        // Both years' transactions are already in hand — bucketing them by month
        // gives the year-over-year chart its series without another request.
        const monthlySeries: YtdMonthlySeries = {
          current: sumSpendingByMonth(currentTransactions),
          previous: sumSpendingByMonth(previousTransactions),
          elapsedMonths: referenceEnd.getMonth() + 1,
          currentYear: referenceEnd.getFullYear(),
          previousYear: previousEnd.getFullYear(),
        };

        setReportData((currentReportData) => {
          if (!currentReportData || options.requestId !== reportRequestIdRef.current) return currentReportData;
          return {
            ...currentReportData,
            ytdContext: {
              status: 'ready',
              currentStartDate: currentStartStr,
              currentEndDate: currentEndStr,
              previousStartDate: previousStartStr,
              previousEndDate: previousEndStr,
              currentTotal,
              previousTotal,
              deltaAmount,
              deltaPct,
              topDriver,
              monthlySeries,
            },
          };
        });
      } catch (error) {
        if (options.requestId !== reportRequestIdRef.current) return;
        setReportData((currentReportData) => {
          if (!currentReportData) return currentReportData;
          return {
            ...currentReportData,
            ytdContext: {
              status: 'error',
              errorMessage: error instanceof Error ? error.message : 'YTD karşılaştırması alınamadı.',
            },
          };
        });
      }
    };

    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => { void run(); }, { timeout: 4000 });
    } else {
      window.setTimeout(() => { void run(); }, 1200);
    }
  }, []);

  const resetView = useCallback((message?: string) => {
    reportRequestIdRef.current += 1;
    activeAbortControllerRef.current?.abort();
    activeAbortControllerRef.current = null;
    reportSnapshotRef.current = null;
    setBudgets([]);
    setAccounts([]);
    setSelectedBudget('');
    setSelectedAccount('all');
    setReportData(null);
    setReportBrief(null);
    setIsSharedView(false);
    setError(message || null);
    setLastError(null);
    setStep(2);
  }, []);

  const generateReport = useCallback(async (
    overrideStart?: string,
    overrideEnd?: string,
    overrideFlag?: string,
    overrideBudget?: string,
    overrideAccount?: string,
    overridePreset?: string,
    silent?: boolean
  ) => {
    const useStart = overrideStart || startDate;
    const useEnd = overrideEnd || endDate;
    const useFlag = overrideFlag !== undefined ? overrideFlag : selectedFlag;
    const useBudget = overrideBudget || selectedBudget;
    const useAccount = overrideAccount || selectedAccount;
    const usePreset = overridePreset || selectedDatePreset;
    const signature = JSON.stringify({
      useStart,
      useEnd,
      useFlag,
      useBudget,
      useAccount,
      usePreset
    });
    const shouldForceGenerate = forceGenerateRef.current;
    forceGenerateRef.current = false;
    const shouldBypassApiCache = forceApiCacheRef.current;
    forceApiCacheRef.current = false;
    const shouldPreferLocalSnapshot = preferLocalSnapshotRef.current;
    preferLocalSnapshotRef.current = false;
    const localSnapshot = reportSnapshotRef.current;
    const canUseLocalSnapshot = Boolean(
      shouldPreferLocalSnapshot &&
      localSnapshot &&
      localSnapshot.signature === signature
    );

    if (!canUseLocalSnapshot && Date.now() < rateLimitUntilRef.current) {
      const secondsLeft = Math.max(1, Math.ceil((rateLimitUntilRef.current - Date.now()) / 1000));
      const rateLimitError = new RateLimitError(secondsLeft);
      setError(rateLimitError.message);
      // Only take over the screen when there is no report to keep showing —
      // e.g. a filter tap during a rate-limit window must not blank the app.
      if (!reportData) setLastError(rateLimitError);
      return;
    }

    const now = Date.now();
    if (
      !shouldForceGenerate &&
      signature === lastGenerateSignatureRef.current &&
      now - lastGenerateStartedAtRef.current < MIN_GENERATE_INTERVAL_MS
    ) {
      return;
    }

    lastGenerateSignatureRef.current = signature;
    lastGenerateStartedAtRef.current = now;

    activeAbortControllerRef.current?.abort();
    const abortController = new AbortController();
    activeAbortControllerRef.current = abortController;

    const requestId = ++reportRequestIdRef.current;
    const perfStart = isPerfEnabled() ? performance.now() : null;
    // In silent mode (filter-change with existing data) keep current data visible
    const hasPriorData = Boolean(reportData) || Boolean(silent);
    if (silent && hasPriorData) {
      setIsBackgroundRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      if (!useBudget) {
        if (requestId === reportRequestIdRef.current) {
          setError('Bütçe seçimi yapılamadı.');
          setIsLoading(false);
          setIsBackgroundRefreshing(false);
        }
        return;
      }

      const isActiveRequest = () => requestId === reportRequestIdRef.current && !abortController.signal.aborted;
      const service = new YNABService();
      service.servedStaleData = false;
      const budgetMonth = toBudgetMonth(useEnd);
      const merchantRules = loadMerchantRules();
      const scheduledPromise: Promise<YNABScheduledTransaction[]> = canUseLocalSnapshot && localSnapshot
        ? Promise.resolve(localSnapshot.scheduledTransactions || [])
        : fetchScheduledTransactionsShared(service, useBudget, useAccount, useFlag || null, abortController.signal, shouldBypassApiCache);
      const budgetCategoriesPromise: Promise<YNABBudgetCategory[]> = canUseLocalSnapshot && localSnapshot
        ? Promise.resolve(localSnapshot.budgetCategories || [])
        : service.getBudgetCategories(useBudget, budgetMonth, { signal: abortController.signal, noCache: shouldBypassApiCache });

      const historyStart = new Date(useStart);
      historyStart.setMonth(historyStart.getMonth() - 3);
      const historyEnd = new Date(useStart);
      historyEnd.setDate(historyEnd.getDate() - 1);
      const historyStartStr = toLocalDateString(historyStart);
      const historyEndStr = toLocalDateString(historyEnd);
      const selectedPreviousRange = buildPreviousEqualRange(useStart, useEnd);
      const fixedWeeklyComparisonRange = getFixedWeeklyComparisonRange();
      const fixedMonthlyComparisonRange = getFixedMonthlyComparisonRange();

      let prevRange: { start: string; end: string } | null = null;
      let comparisonConfig: ComparisonConfig | undefined;
      let comparisonType: ComparisonConfig['type'] | undefined;

      if (usePreset === 'thisMonth' || usePreset === 'prevMonth') {
        const isPrev = usePreset === 'prevMonth';
        const currStart = new Date(useStart);
        const prevStart = new Date(currStart.getFullYear(), currStart.getMonth() - 1, 1);
        const prevEnd = new Date(currStart.getFullYear(), currStart.getMonth(), 0);
        comparisonType = 'daily';
        comparisonConfig = {
          type: 'daily',
          title: 'Aylık Kümülatif',
          subtitle: isPrev ? 'Geçen Ay vs Önceki' : 'Bu Ay vs Geçen Ay',
          currentLabel: isPrev ? 'Geçen Ay' : 'Bu Ay',
          previousLabel: isPrev ? 'Önceki Ay' : 'Geçen Ay'
        };
        prevRange = { start: toLocalDateString(prevStart), end: toLocalDateString(prevEnd) };
      } else if (usePreset === 'thisYear') {
        const curr = new Date(useStart);
        const pS = new Date(curr.getFullYear() - 1, 0, 1);
        const pE = new Date(curr.getFullYear() - 1, 11, 31);
        comparisonType = 'monthly';
        comparisonConfig = {
          type: 'monthly',
          title: 'Yıllık Kümülatif',
          subtitle: 'Bu Yıl vs Geçen Yıl',
          currentLabel: 'Bu Yıl',
          previousLabel: 'Geçen Yıl'
        };
        prevRange = { start: toLocalDateString(pS), end: toLocalDateString(pE) };
      }

      const dateStarts = [useStart, historyStartStr];
      const dateEnds = [useEnd, historyEndStr];
      dateStarts.push(
        selectedPreviousRange.startDate,
        fixedWeeklyComparisonRange.current.startDate,
        fixedWeeklyComparisonRange.previous.startDate,
        fixedMonthlyComparisonRange.current.startDate,
        fixedMonthlyComparisonRange.previous.startDate
      );
      dateEnds.push(
        selectedPreviousRange.endDate,
        fixedWeeklyComparisonRange.current.endDate,
        fixedWeeklyComparisonRange.previous.endDate,
        fixedMonthlyComparisonRange.current.endDate,
        fixedMonthlyComparisonRange.previous.endDate
      );
      if (prevRange) {
        dateStarts.push(prevRange.start);
        dateEnds.push(prevRange.end);
      }
      const supersetStart = minDateString(dateStarts);
      const supersetEnd = maxDateString(dateEnds);
      // Cache key covers everything except the flag — when only the flag changes we can
      // re-filter the already-downloaded transactions without a network round-trip.
      const txCacheKey = `${useBudget}:${useAccount}:${supersetStart}:${supersetEnd}`;
      const reusableTransactionCache = rawUnfilteredTxCacheRef.current?.key === txCacheKey && !shouldBypassApiCache
        ? rawUnfilteredTxCacheRef.current
        : null;
      const hadReusableTransactionCache = Boolean(reusableTransactionCache);

      const requiredRequests = await Promise.allSettled([
        canUseLocalSnapshot && localSnapshot
          ? Promise.resolve(localSnapshot.rawTransactions)
          : hadReusableTransactionCache
            // Cache hit: apply flag filter in memory — no API call needed
            ? Promise.resolve(applyFlagFilter(reusableTransactionCache!.transactions, useFlag || null))
            // Cache miss: fetch without flag filter, store full set, then filter
            : service.getTransactions(useBudget, useAccount, supersetStart, supersetEnd, null, { signal: abortController.signal, noCache: shouldBypassApiCache })
                .then((all) => {
                  rawUnfilteredTxCacheRef.current = { key: txCacheKey, transactions: all };
                  return applyFlagFilter(all, useFlag || null);
                }),
      ]);
      const rawSupersetResult = requiredRequests[0];
      if (rawSupersetResult.status === 'rejected') {
        throw rawSupersetResult.reason;
      }

      const rawSupersetTransactions = rawSupersetResult.value;
      const reusedTransactionCache = Boolean(
        canUseLocalSnapshot ||
        hadReusableTransactionCache
      );
      const processedSupersetTransactions = applyMerchantRules(rawSupersetTransactions, merchantRules);
      const normalizedSupersetTransactions = normalizeTransactionsForReport(processedSupersetTransactions);
      const rawTransactions = filterTransactionsByDateRange(rawSupersetTransactions, useStart, useEnd);
      const prevTransactionsRaw = prevRange
        ? filterTransactionsByDateRange(rawSupersetTransactions, prevRange.start, prevRange.end)
        : [];
      const historyRaw = filterTransactionsByDateRange(rawSupersetTransactions, historyStartStr, historyEndStr);
      const transactions = applyMerchantRules(rawTransactions, merchantRules);
      const prevTransactionsTrend = applyMerchantRules(prevTransactionsRaw, merchantRules);
      const histTx = applyMerchantRules(historyRaw, merchantRules);
      if (!isActiveRequest()) return;

      let comparisonData: ComparisonDataPoint[] = [];
      if (comparisonType === 'daily') {
        const daily: Record<number, number> = {};
        const prevD: Record<number, number> = {};
        transactions.forEach((t) => {
          if (t.category_name !== 'Split') {
            const day = new Date(t.date).getDate();
            daily[day] = (daily[day] || 0) + (-t.amount / 1000);
          }
        });
        prevTransactionsTrend.forEach((t) => {
          if (t.category_name !== 'Split') {
            const day = new Date(t.date).getDate();
            prevD[day] = (prevD[day] || 0) + (-t.amount / 1000);
          }
        });
        const capDay = getCapDay(useStart, useEnd);
        let rC = 0;
        let rP = 0;
        for (let i = 1; i <= 31; i++) {
          rC += (daily[i] || 0);
          rP += (prevD[i] || 0);
          comparisonData.push({ index: i, label: `${i}`, current: i <= capDay ? rC : null, previous: rP });
        }
      } else if (comparisonType === 'monthly') {
        const monthly: Record<number, number> = {};
        const prevM: Record<number, number> = {};
        transactions.forEach((t) => {
          if (t.category_name !== 'Split') {
            const month = new Date(t.date).getMonth();
            monthly[month] = (monthly[month] || 0) + (-t.amount / 1000);
          }
        });
        prevTransactionsTrend.forEach((t) => {
          if (t.category_name !== 'Split') {
            const month = new Date(t.date).getMonth();
            prevM[month] = (prevM[month] || 0) + (-t.amount / 1000);
          }
        });
        const currentMonth = new Date().getMonth();
        let rC = 0;
        let rP = 0;
        for (let i = 0; i < 12; i++) {
          rC += (monthly[i] || 0);
          rP += (prevM[i] || 0);
          comparisonData.push({ index: i, label: MONTH_NAMES[i], current: i <= currentMonth ? rC : null, previous: rP });
        }
      }

      let totalIncome = 0;
      let totalExpense = 0;
      let historicalMonthlyAverage = 0;
      let recurringItems: any[] = [];
      let potentialDuplicates: any[] = [];
      let histExp = 0;
      // Single pass over histTx: compute historical expense total AND payee grouping simultaneously
      const pG: Record<string, number[]> = {};
      const pD: Record<string, string[]> = {};
      histTx.forEach((t) => {
        if (t.amount >= 0 || t.transfer_account_id) return;
        histExp += (-t.amount / 1000);
        if (t.payee_name && t.category_name !== 'Split') {
          (pG[t.payee_name] ??= []).push(Math.abs(t.amount / 1000));
          (pD[t.payee_name] ??= []).push(t.date);
        }
      });
      historicalMonthlyAverage = histExp / 3;
      // Single pass over current transactions for payee grouping (avoids spread + filter allocation)
      transactions.forEach((t) => {
        if (t.amount >= 0 || t.transfer_account_id || t.category_name === 'Split') return;
        if (t.payee_name) {
          (pG[t.payee_name] ??= []).push(Math.abs(t.amount / 1000));
          (pD[t.payee_name] ??= []).push(t.date);
        }
      });
      Object.entries(pG).forEach(([p, ams]) => {
        if (ams.length >= 3) {
          const avg = ams.reduce((a, b) => a + b, 0) / ams.length;
          const variance = ams.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / ams.length;
          if (Math.sqrt(variance) < (avg * 0.15) && avg > 100) {
            recurringItems.push({ payee: p, averageAmount: avg, count: ams.length, lastDate: pD[p].sort().reverse()[0] });
          }
        }
      });

      const seen: Record<string, number> = {};
      transactions.forEach((t) => {
        if (t.amount >= 0 || t.category_name === 'Split') return;
        const k = `${t.payee_name}|${t.amount}|${t.date}`;
        if (seen[k]) {
          potentialDuplicates.push({ payee: t.payee_name || 'Bilinmeyen', amount: Math.abs(t.amount / 1000), date: t.date });
        }
        seen[k] = (seen[k] || 0) + 1;
      });

      const dayOfWeekStats = Array(7).fill(0);
      const dayOfWeekCounts = Array(7).fill(0);
      const trackDayOfWeek = (dateString: string | undefined, amount: number) => {
        if (!dateString) return;
        const parts = dateString.split('-').map(Number);
        if (parts.length !== 3 || parts.some((p) => Number.isNaN(p))) return;
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        if (Number.isNaN(d.getTime())) return;
        const dayIndex = d.getDay();
        dayOfWeekStats[dayIndex] += amount;
        dayOfWeekCounts[dayIndex] += 1;
      };

      const categoryMap: Record<string, CategorySpending> = {};
      const process = (t: YNABTransaction, amt: number, cId: string, cName: string) => {
        if (amt > 0) totalExpense += amt; else totalIncome += Math.abs(amt);
        if (!categoryMap[cId]) categoryMap[cId] = { categoryId: cId, categoryName: cName, totalAmount: 0, transactions: [], color: '' };
        categoryMap[cId].totalAmount += amt;
        categoryMap[cId].transactions.push(t);
        trackDayOfWeek(t.date, amt);
      };
      transactions.forEach((t) => {
        if (t.category_name === 'Split' && t.subtransactions) {
          t.subtransactions.forEach((st) => {
            if (!st.deleted) {
              process(
                {
                  ...t,
                  id: st.id,
                  amount: st.amount,
                  payee_name: st.payee_name || t.payee_name,
                  category_id: st.category_id,
                  category_name: st.category_name || 'Kategorisiz'
                },
                -st.amount / 1000,
                st.category_id || 'uncategorized',
                st.category_name || 'Kategorisiz'
              );
            }
          });
        } else {
          process(t, -t.amount / 1000, t.category_id || 'uncategorized', t.category_name || 'Kategorisiz');
        }
      });

      const prevMap: Record<string, number> = {};
      prevTransactionsTrend.forEach((t) => {
        if (t.category_name !== 'Split') {
          const r = -t.amount / 1000;
          if (r > 0) {
            const key = t.category_name || 'Kategorisiz';
            prevMap[key] = (prevMap[key] || 0) + r;
          }
        }
      });
      const trends: Record<string, any> = {};
      Object.values(categoryMap).forEach((c) => {
        const p = prevMap[c.categoryName] || 0;
        trends[c.categoryName] = {
          previousAmount: p,
          changePercentage: p > 0 ? ((c.totalAmount - p) / p) * 100 : (c.totalAmount > 0 ? 100 : 0)
        };
      });

      const selectedAccounts = useAccount === 'all'
        ? accounts
        : accounts.filter((account) => account.id === useAccount);
      const accountSnapshots = selectedAccounts.map((account) => ({
        id: account.id,
        name: account.name,
        type: account.type,
        balance: account.balance / 1000,
        clearedBalance: account.cleared_balance / 1000,
        unclearedBalance: account.uncleared_balance / 1000,
        onBudget: account.on_budget
      }));
      const netWorthTotal = accountSnapshots.reduce((sum, account) => sum + account.balance, 0);
      const netWorthCash = accountSnapshots.filter((account) => account.balance > 0)
        .reduce((sum, account) => sum + account.balance, 0);
      const netWorthDebt = Math.abs(accountSnapshots.filter((account) => account.balance < 0)
        .reduce((sum, account) => sum + account.balance, 0));
      const netWorth: NetWorthSnapshot | undefined = accountSnapshots.length > 0
        ? { total: netWorthTotal, cash: netWorthCash, debt: netWorthDebt, accounts: accountSnapshots }
        : undefined;

      let budgetOverview: BudgetOverview | undefined;
      let budgetCategoriesRaw: YNABBudgetCategory[] | null = null;
      let cashFlowForecast: CashFlowForecast | undefined;
      let upcomingScheduled: ExpandedScheduledTransaction[] | undefined;
      let futurePaymentsByMonth: FuturePaymentMonth[] | undefined;
      let scheduledRaw: YNABScheduledTransaction[] | null = null;
      let expandedScheduledForIntelligence: ExpandedScheduledTransaction[] = [];

      const optionalRequests = await Promise.allSettled([budgetCategoriesPromise, scheduledPromise]);
      if (!isActiveRequest()) return;

      const budgetCategoriesResult = optionalRequests[0];
      if (budgetCategoriesResult.status === 'fulfilled') {
        const budgetCategories = budgetCategoriesResult.value;
        budgetCategoriesRaw = budgetCategories;
        const filtered = budgetCategories.filter((c) => !c.hidden && !c.deleted)
          .filter((c) => !['Internal Master Category', 'Credit Card Payments'].includes(c.category_group_name));
        const budgetCategoriesSummary: BudgetCategorySummary[] = filtered.map((c) => ({
          id: c.id,
          name: c.name,
          groupName: c.category_group_name,
          budgeted: c.budgeted / 1000,
          activity: c.activity / 1000,
          balance: c.balance / 1000
        }));
        budgetOverview = {
          month: budgetMonth,
          totalBudgeted: budgetCategoriesSummary.reduce((sum, c) => sum + c.budgeted, 0),
          totalActivity: budgetCategoriesSummary.reduce((sum, c) => sum + c.activity, 0),
          totalBalance: budgetCategoriesSummary.reduce((sum, c) => sum + c.balance, 0),
          categories: budgetCategoriesSummary
        };
      } else {
        console.warn('[Budget] Unable to load budget categories', budgetCategoriesResult.reason);
      }

      const scheduledResult = optionalRequests[1];
      if (scheduledResult.status === 'fulfilled') {
        const scheduled = scheduledResult.value;
        scheduledRaw = scheduled;
        const futureMonthsAhead = 6;
        const monthsAhead = Math.max(futureMonthsAhead, Math.ceil(SAFE_TO_SPEND_DAYS / 30) + 1);
        const expanded = service.expandScheduledTransactions(scheduled, monthsAhead);
        expandedScheduledForIntelligence = expanded;
        futurePaymentsByMonth = buildFuturePaymentMonths(expanded).slice(0, futureMonthsAhead);
        const todayLocal = new Date();
        todayLocal.setHours(0, 0, 0, 0);
        const horizon = new Date(todayLocal);
        horizon.setDate(horizon.getDate() + SAFE_TO_SPEND_DAYS);
        upcomingScheduled = expanded
          .filter((tx) => {
            const date = new Date(tx.date);
            if (Number.isNaN(date.getTime())) return false;
            return date >= todayLocal && date <= horizon;
          })
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .slice(0, 20);
        const startingBalance = accountSnapshots.reduce((sum, account) => sum + account.balance, 0);
        cashFlowForecast = buildCashFlowForecast(startingBalance, expanded, SAFE_TO_SPEND_DAYS);
      } else {
        console.warn('[CashFlow] Unable to load scheduled transactions', scheduledResult.reason);
      }

      if (!isActiveRequest()) return;

      // Enrich categories with trend and budget data
      const budgetCategoryByName = new Map<string, { budgeted: number }>();
      if (budgetOverview?.categories) {
        budgetOverview.categories.forEach((bc) => {
          budgetCategoryByName.set(bc.name.toLowerCase(), { budgeted: Math.abs(bc.budgeted / 1000) });
        });
      }
      const enrichedCategories = Object.values(categoryMap)
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .map((c) => {
          const trend = trends[c.categoryName];
          const budgetEntry = budgetCategoryByName.get(c.categoryName.toLowerCase());
          return {
            ...c,
            trendPct: trend?.changePercentage,
            previousAmount: trend?.previousAmount,
            budgetedAmount: budgetEntry?.budgeted,
            budgetUsedPct: budgetEntry && budgetEntry.budgeted > 0
              ? (c.totalAmount / budgetEntry.budgeted) * 100
              : undefined,
          };
        });

      // P5: Stabilize transaction array references. If a category's transaction list
      // is identical (same IDs in same order) to the previous run, reuse the exact
      // same array object. This prevents cascade useMemo invalidation in all mounted
      // CategoryCards on every background refresh.
      const stableCategories = enrichedCategories.map((c) => {
        const prev = stableCategoryTxRef.current.get(c.categoryId);
        if (
          prev &&
          prev.length === c.transactions.length &&
          prev.every((t, i) => t.id === c.transactions[i].id)
        ) {
          return { ...c, transactions: prev };
        }
        stableCategoryTxRef.current.set(c.categoryId, c.transactions);
        return c;
      });

      const searchIndex = await buildSearchIndexAsync(
        stableCategories.flatMap((category) => category.transactions.map((transaction) => ({
          transaction,
          categoryName: category.categoryName,
          categoryId: category.categoryId,
        })))
      );
      if (!isActiveRequest()) return;

      const baseReportData: ReportData = {
        totalSpent: stableCategories.reduce((s, c) => s + c.totalAmount, 0),
        startDate: useStart,
        endDate: useEnd,
        categories: stableCategories,
        comparisonData: comparisonData.length > 0 ? comparisonData : undefined,
        comparisonConfig,
        comparisonType: comparisonConfig?.type || 'daily',
        dayOfWeekStats,
        dayOfWeekCounts,
        totalIncome,
        totalExpense,
        historicalMonthlyAverage,
        categoryTrends: trends,
        recurringItems,
        potentialDuplicates,
        cashFlowStats: {
          income: totalIncome,
          expense: totalExpense,
          net: totalIncome - totalExpense,
          savingsRate: totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0
        },
        cashFlowForecast,
        budgetOverview,
        netWorth,
        upcomingScheduled,
        futurePaymentsByMonth,
        ytdContext: { status: 'loading' },
        currencySymbol: getCurrencySymbol(),
        currencyCode: getCurrencyCode(),
        searchIndex,
        syncMetadata: {
          mode: canUseLocalSnapshot ? 'snapshot' : reusedTransactionCache ? 'incremental' : 'full',
          syncedAt: new Date().toISOString(),
          cacheKey: txCacheKey,
          reusedTransactionCache,
          transactionCount: rawSupersetTransactions.length,
          scheduledCount: scheduledRaw?.length || 0,
          notes: [
            reusedTransactionCache
              ? 'İşlem verisi yerel senkronizasyon önbelleğinden yeniden kullanıldı.'
              : 'İşlem verisi YNAB API üzerinden taze yüklendi.',
            scheduledRaw
              ? 'Zamanlanmış işlemler komut merkezi için yüklendi.'
              : 'Zamanlanmış işlemler alınamadı; ileriye dönük analiz sınırlı.',
            ...(service.servedStaleData
              ? ['Bağlantı yavaş: son bilinen veriler gösteriliyor.']
              : []),
          ],
        },
      };

      const monthlyIntelligence = buildMonthlyIntelligence({
        reportData: baseReportData,
        selectedTransactions: transactions,
        previousTransactions: prevTransactionsTrend,
        historyTransactions: histTx,
        scheduledTransactions: expandedScheduledForIntelligence,
        futurePaymentsByMonth: futurePaymentsByMonth || [],
        accountSnapshots,
      });
      const nextReportData: ReportData = {
        ...baseReportData,
        monthlyIntelligence,
      };

      if (!isActiveRequest()) return;
      const nextReportBrief = buildReportBrief({
        reportData: nextReportData,
        normalizedTransactions: normalizedSupersetTransactions,
        fixedWeeklyRange: fixedWeeklyComparisonRange,
        fixedMonthlyRange: fixedMonthlyComparisonRange,
      });

      if (!isActiveRequest()) return;
      setReportData(nextReportData);
      setReportBrief(nextReportBrief);
      if (service.servedStaleData) {
        setError('Bağlantı yavaş: son bilinen veriler gösteriliyor.');
      }
      try {
        const serialized = serializeLocalSnapshot(nextReportData);
        const writeSnapshot = () => {
          try {
            localStorage.setItem(LOCAL_SNAPSHOT_STORAGE_KEY, serialized);
          } catch {
            // quota exceeded or unavailable — silently skip
          }
        };
        if (typeof requestIdleCallback !== 'undefined') {
          requestIdleCallback(writeSnapshot, { timeout: 2000 });
        } else {
          setTimeout(writeSnapshot, 0);
        }
      } catch {
        // Ignore snapshot persistence failures (quota/private mode).
      }
      reportSnapshotRef.current = {
        signature,
        rawTransactions,
        prevTransactions: prevTransactionsRaw,
        historyTransactions: historyRaw,
        budgetCategories: budgetCategoriesRaw,
        scheduledTransactions: scheduledRaw,
      };
      if (perfStart !== null) {
        logPerf('report:generate', {
          ms: Math.round(performance.now() - perfStart),
          transactions: transactions.length,
        categories: Object.keys(categoryMap).length,
        scheduled: upcomingScheduled?.length || 0,
      });
      }
      if (isActiveRequest()) {
        setStep(3);
        setShowCustomDateInput(false);
        scheduleYtdContextLoad({
          requestId,
          budgetId: useBudget,
          accountId: useAccount,
          flag: useFlag,
          referenceEndDate: useEnd,
        });
      }
    } catch (err: any) {
      if (requestId !== reportRequestIdRef.current || abortController.signal.aborted) return;
      if (err instanceof RequestAbortedError) return;
      if (err instanceof RateLimitError) {
        rateLimitUntilRef.current = Date.now() + err.retryAfter * 1000;
      }
      setError(err.message || 'Hata oluştu.');
      // Only block the UI with the full error screen when there is nothing to show
      if (!hasPriorData) {
        setLastError(err instanceof Error ? err : new Error(err.message || 'Hata oluştu.'));
      }
    } finally {
      if (requestId === reportRequestIdRef.current && activeAbortControllerRef.current === abortController) {
        activeAbortControllerRef.current = null;
        setIsLoading(false);
        setIsBackgroundRefreshing(false);
      }
    }
  }, [accounts, endDate, reportData, scheduleYtdContextLoad, selectedAccount, selectedBudget, selectedDatePreset, selectedFlag, startDate]);

  const loadInitialData = useCallback(async (preferBackgroundRefresh = false) => {
    if (Date.now() < rateLimitUntilRef.current) {
      const secondsLeft = Math.max(1, Math.ceil((rateLimitUntilRef.current - Date.now()) / 1000));
      const rateLimitError = new RateLimitError(secondsLeft);
      setError(rateLimitError.message);
      setLastError(rateLimitError);
      setStep(2);
      return;
    }

    if (preferBackgroundRefresh) {
      setIsBackgroundRefreshing(true);
    } else {
      setIsLoading(true);
    }
    let shouldClearLoading = true;
    try {
      const service = new YNABService();
      const bds = await service.getBudgets();
      setBudgets(bds);
      if (bds.length > 0) {
        const tr = bds.find((b) => b.name.includes('TR')) || bds[0];
        setSelectedBudget(tr.id);
        if (tr.currency_format) {
          const code = tr.currency_format.iso_code;
          const symbol = tr.currency_format.currency_symbol || CURRENCY_SYMBOLS[code] || code;
          setCurrency(symbol, code);
        }
        const accs = await service.getAccounts(tr.id);
        setAccounts(accs);
        const target = accs.find((a) => a.name.toLowerCase().includes('bonus'))?.id || accs[0]?.id || 'all';
        setSelectedAccount(target);
        // A restored snapshot is already a usable report. Keep it visible while
        // the live refresh runs instead of sending the user back to configuration.
        if (!preferBackgroundRefresh) {
          setStep(2);
        }
        shouldClearLoading = false;
        await generateReport(startDate, endDate, selectedFlag, tr.id, target, undefined, preferBackgroundRefresh);
      } else {
        resetView('Bütçe bulunamadı.');
      }
    } catch (err: any) {
      if (preferBackgroundRefresh) {
        console.warn('[Startup] Background refresh failed; keeping local snapshot visible.', err);
        setError(err.message || 'Arka plan yenileme başarısız oldu.');
      } else {
        setError(err.message || 'Bağlantı hatası.');
        setLastError(err instanceof Error ? err : new Error(err.message || 'Bağlantı hatası.'));
        setStep(2);
      }
    } finally {
      if (shouldClearLoading && !preferBackgroundRefresh) {
        setIsLoading(false);
      }
      if (preferBackgroundRefresh) {
        setIsBackgroundRefreshing(false);
      }
    }
  }, [endDate, generateReport, resetView, selectedFlag, startDate]);

  const handleDatePreset = useCallback((preset: string, customRange?: { start: string; end: string }) => {
    if (preset === 'custom') {
      // The redesigned date sheet supplies both ends up front; the legacy shell
      // still calls this with no range to toggle its inline custom inputs.
      if (customRange?.start && customRange?.end) {
        setStartDate(customRange.start);
        setEndDate(customRange.end);
        setSelectedDatePreset('custom');
        setShowCustomDateInput(false);
        generateReport(customRange.start, customRange.end, undefined, undefined, undefined, 'custom', Boolean(reportData));
        return;
      }
      setShowCustomDateInput(!showCustomDateInput);
      return;
    }
    const now = new Date();
    let s = '';
    let e = toLocalDateString(now);
    if (preset === 'ekstre' && customRange) {
      s = customRange.start;
      e = customRange.end;
    } else if (preset === 'thisMonth') {
      s = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 1));
      e = toLocalDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    } else if (preset === 'prevMonth') {
      s = toLocalDateString(new Date(now.getFullYear(), now.getMonth() - 1, 1));
      e = toLocalDateString(new Date(now.getFullYear(), now.getMonth(), 0));
    } else if (preset === 'thisYear') {
      s = toLocalDateString(new Date(now.getFullYear(), 0, 1));
    } else if (preset === 'lastYear') {
      s = toLocalDateString(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
    }
    setStartDate(s);
    setEndDate(e);
    setSelectedDatePreset(preset);
    // silent=true: keep current data visible while refreshing for date changes too
    generateReport(s, e, undefined, undefined, undefined, preset, Boolean(reportData));
  }, [generateReport, reportData, showCustomDateInput]);

  const onBudgetChange = useCallback(async (id: string) => {
    try {
      setSelectedBudget(id);
      const budget = budgets.find((b: YNABBudgetSummary) => b.id === id);
      if (budget?.currency_format) {
        const code = budget.currency_format.iso_code;
        const symbol = budget.currency_format.currency_symbol || CURRENCY_SYMBOLS[code] || code;
        setCurrency(symbol, code);
      } else {
        setCurrency('₺', 'TRY');
      }
      const accountsList = await new YNABService().getAccounts(id);
      setAccounts(accountsList);
      const firstAccount = accountsList[0]?.id || 'all';
      setSelectedAccount(firstAccount);
    } catch (err: any) {
      console.error('Failed to load accounts:', err);
      setError('Hesaplar yüklenemedi. Lütfen tekrar deneyin.');
    }
  }, [budgets, endDate, generateReport, reportData, selectedFlag, startDate]);

  useEffect(() => {
    if (!enabled) return;
    if (hasInitializedRef.current) return;
    // Mark initialized BEFORE any await: state updates during loadInitialData change
    // this effect's deps and re-fire it, which used to spawn competing init chains
    // that aborted/throttled each other's generateReport and left the app stuck.
    hasInitializedRef.current = true;

    const shared = new URLSearchParams(window.location.search).get('data') || window.location.hash.split('data=')[1];
    if (shared) {
      const data = decompressData(shared);
      if (data) {
        if (data.currencySymbol || data.currencyCode) {
          const code = data.currencyCode || 'TRY';
          const symbol = data.currencySymbol || CURRENCY_SYMBOLS[code] || code;
          setCurrency(symbol, code);
        }
        setReportData(data);
        setReportBrief(null);
        setIsSharedView(true);
        setStep(3);
      } else {
        setError('Link hatalı.');
      }
      setIsBootstrapping(false);
    } else {
      const hadSnapshot = restoreLocalSnapshot();
      if (hadSnapshot) {
        // Show cached data immediately; API refresh runs in background
        setIsBootstrapping(false);
        setIsBackgroundRefreshing(true);
      }
      const initialize = async () => {
        await loadInitialData(hadSnapshot);
        if (!hadSnapshot) setIsBootstrapping(false);
        setIsBackgroundRefreshing(false);
      };
      initialize().catch(() => {
        setIsBootstrapping(false);
        setIsBackgroundRefreshing(false);
      });
    }
  }, [enabled, loadInitialData, restoreLocalSnapshot]);

  const refreshFromLocalSnapshot = useCallback(async () => {
    preferLocalSnapshotRef.current = true;
    forceGenerateRef.current = true;
    await generateReport(startDate, endDate, selectedFlag, selectedBudget, selectedAccount, selectedDatePreset);
  }, [endDate, generateReport, selectedAccount, selectedBudget, selectedDatePreset, selectedFlag, startDate]);

  /**
   * Hard refresh: clears all client-side caches and forces a fresh API fetch,
   * bypassing both the in-memory transaction cache and the server-side proxy cache.
   */
  const forceRefresh = useCallback(async () => {
    rawUnfilteredTxCacheRef.current = null;
    scheduledTransactionsCache.clear();
    forceGenerateRef.current = true;
    forceApiCacheRef.current = true;
    await generateReport(startDate, endDate, selectedFlag, selectedBudget, selectedAccount, selectedDatePreset);
  }, [endDate, generateReport, selectedAccount, selectedBudget, selectedDatePreset, selectedFlag, startDate]);

  const retry = useCallback(() => {
    setError(null);
    setLastError(null);
    if (step === 2 && !reportData) {
      loadInitialData();
    } else if (step === 3 || reportData) {
      generateReport();
    }
  }, [generateReport, loadInitialData, reportData, step]);

  useEffect(() => () => {
    activeAbortControllerRef.current?.abort();
    activeAbortControllerRef.current = null;
  }, []);

  return {
    step,
    setStep,
    isLoading,
    isBootstrapping,
    isBackgroundRefreshing,
    error,
    lastError,
    isSharedView,
    budgets,
    accounts,
    selectedBudget,
    selectedAccount,
    selectedFlag,
    reportData,
    reportBrief,
    selectedDatePreset,
    showCustomDateInput,
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    setSelectedAccount,
    setSelectedFlag,
    setShowCustomDateInput,
    generateReport,
    handleDatePreset,
    onBudgetChange,
    refreshFromLocalSnapshot,
    forceRefresh,
    retry,
    resetView,
  };
};

export default useReportData;
