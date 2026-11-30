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
  InflowItem,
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
} from '../utils/reportBrief';
import {
  classifyTransaction,
  getCategoryComparisonKey,
  normalizeReportTransactions,
  payeeIdentityKey,
} from '../utils/transactionSemantics.js';
import { getCapDay } from '../components/report/mobile/kumulatifUtils';
import { LOCAL_SNAPSHOT_STORAGE_KEY, parseLocalSnapshot, serializeLocalSnapshot } from '../utils/localSnapshot';
import { buildFuturePaymentMonths } from '../utils/futurePayments';
import { buildMonthlyIntelligence } from '../utils/monthlyIntelligence';
import { parseLocalDate } from '../utils/dates';
import { personKeyOf } from '../utils/people';
import { buildSearchIndexAsync } from '../utils/searchIndexWorker';
import type { ForecastCalibration } from '../utils/forecasting/spendingForecast';
import { IS_BETA } from '../config/channel';
import { buildLabSpendComparison, labRefundEvidence } from '../utils/labReportData';

const MONTH_NAMES = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const SAFE_TO_SPEND_DAYS = 30;
const MIN_GENERATE_INTERVAL_MS = 1200;
const SCHEDULED_CACHE_TTL_MS = 5 * 60 * 1000;

type ScheduledCacheEntry = {
  cachedAt: number;
  sourceDataFetchedAt: number | null;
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
  sourceDataFetchedAt: number | null;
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

const setScheduledCacheEntry = (
  key: string,
  scheduled: YNABScheduledTransaction[],
  sourceDataFetchedAt: number | null,
): ScheduledCacheEntry => {
  const nextEntry: ScheduledCacheEntry = {
    cachedAt: Date.now(),
    sourceDataFetchedAt,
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
  if (cached) {
    service.recordSourceDataFetchedAt(cached.sourceDataFetchedAt);
    return cached.scheduled;
  }

  if (!signal) {
    const inFlight = scheduledInFlightRequests.get(key);
    if (inFlight) return inFlight;
  }

  const request = service.getScheduledTransactions(budgetId, accountId, flagFilter, { signal, noCache })
    .then((scheduled) => {
      setScheduledCacheEntry(key, scheduled, service.sourceDataFetchedAt);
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

const inclusiveCalendarDays = (startDate: string, endDate: string): number => {
  const parseOrdinal = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const [, year, month, day] = match;
    const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day));
    const parsed = new Date(timestamp);
    if (
      parsed.getUTCFullYear() !== Number(year) ||
      parsed.getUTCMonth() !== Number(month) - 1 ||
      parsed.getUTCDate() !== Number(day)
    ) return null;
    return timestamp / 86_400_000;
  };
  const start = parseOrdinal(startDate);
  const end = parseOrdinal(endDate);
  return start === null || end === null || end < start ? 0 : end - start + 1;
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

const addMonthsClamped = (date: Date, months: number): Date => {
  const target = new Date(date);
  const originalDay = target.getDate();
  target.setDate(1);
  target.setMonth(target.getMonth() + months);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(originalDay, lastDay));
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
  classifyTransaction(transaction) === 'expense';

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

const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

/**
 * Replays a simple linear-pace forecast against fully observed prior months.
 * Only months wholly inside the fetched history window qualify. Percentage
 * error is limited to non-zero actuals because a zero actual has no valid
 * percentage denominator.
 */
const buildForecastCalibration = (
  transactions: YNABTransaction[],
  historyStart: string,
  historyEnd: string,
): ForecastCalibration => {
  if (transactions.length === 0) {
    return {
      status: 'unavailable',
      completedMonthCount: 0,
      sampleCount: 0,
      medianAbsolutePercentageError: null,
      medianAbsoluteError: null,
      horizonsDays: [],
    };
  }

  const [startYear, startMonth] = historyStart.split('-').map(Number);
  const [endYear, endMonth] = historyEnd.split('-').map(Number);
  const completedMonths: Array<{ year: number; month: number; days: number }> = [];
  let year = startYear;
  let month = startMonth;
  while (year < endYear || (year === endYear && month <= endMonth)) {
    const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
    const days = new Date(year, month, 0).getDate();
    const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(days).padStart(2, '0')}`;
    if (monthStart >= historyStart && monthEnd <= historyEnd) {
      completedMonths.push({ year, month, days });
    }
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  const absoluteErrors: number[] = [];
  const percentageErrors: number[] = [];
  const eligibleMonthKeys = new Set<string>();
  const eligibleHorizons = new Set<number>();
  const horizons = [7, 14, 21];

  completedMonths.forEach(({ year: monthYear, month: monthNumber, days }) => {
    const prefix = `${monthYear}-${String(monthNumber).padStart(2, '0')}-`;
    const dailySpend = new Map<number, number>();
    let actualTotal = 0;
    transactions.forEach((transaction) => {
      if (!isSpendTransaction(transaction) || !transaction.date?.startsWith(prefix)) return;
      const day = Number(transaction.date.slice(8, 10));
      if (!Number.isInteger(day) || day < 1 || day > days) return;
      const amount = Math.abs(transaction.amount) / 1000;
      dailySpend.set(day, (dailySpend.get(day) || 0) + amount);
      actualTotal += amount;
    });
    if (actualTotal <= 0) return;

    let elapsedSpend = 0;
    let elapsedThroughDay = 0;
    horizons.forEach((cutoffDay) => {
      if (cutoffDay >= days) return;
      for (let day = elapsedThroughDay + 1; day <= cutoffDay; day += 1) {
        elapsedSpend += dailySpend.get(day) || 0;
      }
      elapsedThroughDay = cutoffDay;
      const projection = (elapsedSpend / cutoffDay) * days;
      const absoluteError = Math.abs(projection - actualTotal);
      absoluteErrors.push(absoluteError);
      percentageErrors.push((absoluteError / actualTotal) * 100);
      eligibleMonthKeys.add(`${monthYear}-${String(monthNumber).padStart(2, '0')}`);
      eligibleHorizons.add(cutoffDay);
    });
  });

  const sampleCount = percentageErrors.length;
  const ready = eligibleMonthKeys.size >= 3 && sampleCount >= 6;
  return {
    status: ready ? 'ready' : 'insufficient_history',
    completedMonthCount: eligibleMonthKeys.size,
    sampleCount,
    medianAbsolutePercentageError: median(percentageErrors),
    medianAbsoluteError: median(absoluteErrors),
    horizonsDays: Array.from(eligibleHorizons).sort((left, right) => left - right),
  };
};

const buildTopCategoryDriver = (
  currentTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[]
): YtdComparisonContext['topDriver'] => {
  const toMap = (transactions: YNABTransaction[]) => {
    const map = new Map<string, { label: string; amount: number }>();
    transactions.filter(isSpendTransaction).forEach((transaction) => {
      const label = transaction.category_name || 'Kategorisiz';
      const key = getCategoryComparisonKey(transaction.category_id, label);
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
    const date = parseLocalDate(t.date);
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
  handleDatePreset: (preset: string, customRange?: { start: string; end: string }, flag?: string) => void;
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
  const rawUnfilteredTxCacheRef = useRef<{
    key: string;
    transactions: YNABTransaction[];
    sourceDataFetchedAt: number | null;
  } | null>(null);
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
    toLocalDateString(today)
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
      if (restored.currencyCode?.toUpperCase() === 'QAR') {
        restored.currencySymbol = CURRENCY_SYMBOLS.QAR;
        setCurrency(CURRENCY_SYMBOLS.QAR, 'QAR');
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
      service.sourceDataFetchedAt = null;
      if (canUseLocalSnapshot && localSnapshot) {
        service.recordSourceDataFetchedAt(localSnapshot.sourceDataFetchedAt);
      }
      const budgetMonth = toBudgetMonth(useEnd);
      const merchantRules = loadMerchantRules();
      const scheduledPromise: Promise<YNABScheduledTransaction[]> = canUseLocalSnapshot && localSnapshot
        ? Promise.resolve(localSnapshot.scheduledTransactions || [])
        : fetchScheduledTransactionsShared(service, useBudget, useAccount, useFlag || null, abortController.signal, shouldBypassApiCache);
      const budgetCategoriesPromise: Promise<YNABBudgetCategory[]> = canUseLocalSnapshot && localSnapshot
        ? Promise.resolve(localSnapshot.budgetCategories || [])
        : service.getBudgetCategories(useBudget, budgetMonth, { signal: abortController.signal, noCache: shouldBypassApiCache });

      const historyStart = addMonthsClamped(parseLocalDate(useStart), -3);
      const historyEnd = parseLocalDate(useStart);
      historyEnd.setDate(historyEnd.getDate() - 1);
      const historyStartStr = toLocalDateString(historyStart);
      const historyEndStr = toLocalDateString(historyEnd);
      const selectedPreviousRange = buildPreviousEqualRange(useStart, useEnd);
      const fixedWeeklyComparisonRange = getFixedWeeklyComparisonRange();
      const fixedMonthlyComparisonRange = getFixedMonthlyComparisonRange();

      let prevRange: { start: string; end: string } | null = {
        start: selectedPreviousRange.startDate,
        end: selectedPreviousRange.endDate,
      };
      let comparisonConfig: ComparisonConfig | undefined;
      let comparisonType: ComparisonConfig['type'] | undefined;

      if (usePreset === 'thisMonth' || usePreset === 'prevMonth') {
        const isPrev = usePreset === 'prevMonth';
        const currStart = parseLocalDate(useStart);
        const prevStart = new Date(currStart.getFullYear(), currStart.getMonth() - 1, 1);
        const previousMonthDays = new Date(currStart.getFullYear(), currStart.getMonth(), 0).getDate();
        const prevEnd = isPrev
          ? new Date(currStart.getFullYear(), currStart.getMonth(), 0)
          : new Date(currStart.getFullYear(), currStart.getMonth() - 1, Math.min(new Date().getDate(), previousMonthDays));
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
        const curr = parseLocalDate(useStart);
        const pS = new Date(curr.getFullYear() - 1, 0, 1);
        const pE = addYearsClamped(parseLocalDate(useEnd), -1);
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
      if (reusableTransactionCache) {
        service.recordSourceDataFetchedAt(reusableTransactionCache.sourceDataFetchedAt);
      }

      const transactionFetchStartedAt = isPerfEnabled() ? performance.now() : null;
      const requiredRequests = await Promise.allSettled([
        canUseLocalSnapshot && localSnapshot
          ? Promise.resolve(localSnapshot.rawTransactions)
          : hadReusableTransactionCache
            // Cache hit: apply flag filter in memory — no API call needed
            ? Promise.resolve(applyFlagFilter(reusableTransactionCache!.transactions, useFlag || null))
            // Cache miss: fetch without flag filter, store full set, then filter
            : service.getTransactions(useBudget, useAccount, supersetStart, supersetEnd, null, { signal: abortController.signal, noCache: shouldBypassApiCache })
                .then((all) => {
                  rawUnfilteredTxCacheRef.current = {
                    key: txCacheKey,
                    transactions: all,
                    sourceDataFetchedAt: service.sourceDataFetchedAt,
                  };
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
      if (transactionFetchStartedAt !== null) {
        logPerf('report:transactions-fetch', {
          ms: Math.round(performance.now() - transactionFetchStartedAt),
          rows: rawSupersetTransactions.length,
          reused: reusedTransactionCache,
        });
      }
      const transactionNormalizeStartedAt = isPerfEnabled() ? performance.now() : null;
      const processedSupersetTransactions = applyMerchantRules(rawSupersetTransactions, merchantRules);
      const normalizedSupersetTransactions = normalizeReportTransactions(processedSupersetTransactions);
      const rawTransactions = filterTransactionsByDateRange(rawSupersetTransactions, useStart, useEnd);
      const previousComparisonRange = prevRange || {
        start: selectedPreviousRange.startDate,
        end: selectedPreviousRange.endDate,
      };
      const previousPeriodDays = inclusiveCalendarDays(previousComparisonRange.start, previousComparisonRange.end);
      const todayKey = toLocalDateString(new Date());
      const prevTransactionsRaw = filterTransactionsByDateRange(
        rawSupersetTransactions,
        previousComparisonRange.start,
        previousComparisonRange.end,
      );
      const historyRaw = canUseLocalSnapshot && localSnapshot
        ? localSnapshot.historyTransactions
        : filterTransactionsByDateRange(rawSupersetTransactions, historyStartStr, historyEndStr);
      const transactions = normalizeReportTransactions(applyMerchantRules(rawTransactions, merchantRules));
      const prevTransactionsTrend = normalizeReportTransactions(applyMerchantRules(prevTransactionsRaw, merchantRules));
      const histTx = normalizeReportTransactions(applyMerchantRules(historyRaw, merchantRules));
      if (transactionNormalizeStartedAt !== null) {
        logPerf('report:transactions-normalize', {
          ms: Math.round(performance.now() - transactionNormalizeStartedAt),
          rawRows: rawSupersetTransactions.length,
          normalizedRows: normalizedSupersetTransactions.length,
          selectedRows: transactions.length,
        });
      }
      const forecastCalibrationStartedAt = isPerfEnabled() ? performance.now() : null;
      const forecastCalibration = buildForecastCalibration(histTx, historyStartStr, historyEndStr);
      if (forecastCalibrationStartedAt !== null) {
        logPerf('forecast:backtest', {
          ms: Math.round(performance.now() - forecastCalibrationStartedAt),
          months: forecastCalibration.completedMonthCount,
          windows: forecastCalibration.sampleCount,
        });
      }
      if (!isActiveRequest()) return;
      const categoryGroupNameById = await budgetCategoriesPromise
        .then((categories) => new Map(categories.map((category) => [category.id, category.category_group_name])))
        .catch(() => new Map<string, string>());
      const classificationOptions = { categoryGroupNameById };

      let comparisonData: ComparisonDataPoint[] = [];
      if (comparisonType === 'daily') {
        // The chart compares against the whole previous month, even while the
        // selected month is still in progress. Equal-period analyses keep using
        // prevTransactionsTrend above.
        const previousMonthEnd = new Date(`${useStart}T12:00:00`);
        previousMonthEnd.setDate(0);
        const chartPreviousTransactions = filterTransactionsByDateRange(
          histTx,
          previousComparisonRange.start,
          toLocalDateString(previousMonthEnd),
        );
        const daily: Record<number, number> = {};
        const prevD: Record<number, number> = {};
        transactions.forEach((t) => {
          if (!isSpendTransaction(t)) return;
          const day = Number(t.date.slice(8, 10));
          daily[day] = (daily[day] || 0) + (Math.abs(t.amount) / 1000);
        });
        chartPreviousTransactions.forEach((t) => {
          if (!isSpendTransaction(t)) return;
          const day = Number(t.date.slice(8, 10));
          prevD[day] = (prevD[day] || 0) + (Math.abs(t.amount) / 1000);
        });
        const capDay = getCapDay(useStart, useEnd);
        if (comparisonConfig) {
          // A shorter previous month cannot be compared beyond its own last day.
          comparisonConfig = {
            ...comparisonConfig,
            comparableThroughIndex: Math.min(capDay, previousMonthEnd.getDate()),
          };
        }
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
          if (!isSpendTransaction(t)) return;
          const month = Number(t.date.slice(5, 7)) - 1;
          monthly[month] = (monthly[month] || 0) + (Math.abs(t.amount) / 1000);
        });
        prevTransactionsTrend.forEach((t) => {
          if (!isSpendTransaction(t)) return;
          const month = Number(t.date.slice(5, 7)) - 1;
          prevM[month] = (prevM[month] || 0) + (Math.abs(t.amount) / 1000);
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
      const merchantActivity = new Map<string, { payee: string; amounts: number[]; dates: string[] }>();
      const trackMerchantActivity = (transaction: YNABTransaction) => {
        if (!transaction.payee_name) return;
        const key = payeeIdentityKey(transaction);
        const current = merchantActivity.get(key) || { payee: transaction.payee_name, amounts: [], dates: [] };
        current.amounts.push(Math.abs(transaction.amount / 1000));
        current.dates.push(transaction.date);
        merchantActivity.set(key, current);
      };
      histTx.forEach((t) => {
        if (!isSpendTransaction(t)) return;
        histExp += (Math.abs(t.amount) / 1000);
        trackMerchantActivity(t);
      });
      historicalMonthlyAverage = histExp / 3;
      // Single pass over current transactions for payee grouping (avoids spread + filter allocation)
      transactions.forEach((t) => {
        if (!isSpendTransaction(t)) return;
        trackMerchantActivity(t);
      });
      merchantActivity.forEach(({ payee, amounts, dates }) => {
        if (amounts.length >= 3) {
          const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
          const variance = amounts.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / amounts.length;
          if (Math.sqrt(variance) < (avg * 0.15) && avg > 100) {
            recurringItems.push({ payee, averageAmount: avg, count: amounts.length, lastDate: dates.sort().reverse()[0] });
          }
        }
      });

      const seen: Record<string, number> = {};
      transactions.forEach((t) => {
        if (!isSpendTransaction(t)) return;
        const k = `${payeeIdentityKey(t)}|${t.amount}|${t.date}`;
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
      let totalRefund = 0;
      let unclassifiedInflow = 0;
      let categorizedInflowCount = 0;
      let unclassifiedInflowCount = 0;
      let uncategorizedExpenseCount = 0;
      let undatedExpenseCount = 0;
      const inflows: InflowItem[] = [];
      const spendByPerson: Record<string, number> = {};
      // A person view only downloads that person's rows, so the household split is
      // rebuilt from the unfiltered cache; undefined when only a filtered snapshot exists.
      const householdSpendByPerson = (): Record<string, number> | undefined => {
        const cached = rawUnfilteredTxCacheRef.current;
        if (!cached || cached.key !== txCacheKey) return undefined;
        const household = normalizeReportTransactions(applyMerchantRules(
          filterTransactionsByDateRange(cached.transactions, useStart, useEnd),
          merchantRules,
        ));
        const totals: Record<string, number> = {};
        household.forEach((t) => {
          if (classifyTransaction(t, classificationOptions) !== 'expense') return;
          const personKey = personKeyOf(t);
          totals[personKey] = (totals[personKey] || 0) + Math.abs(t.amount) / 1000;
        });
        return totals;
      };
      const seenTransactionIds = new Set<string>();
      let duplicateTransactionIds = 0;
      const spendingAggregationStartedAt = isPerfEnabled() ? performance.now() : null;
      transactions.forEach((t) => {
        if (t.id) {
          if (seenTransactionIds.has(t.id)) duplicateTransactionIds += 1;
          else seenTransactionIds.add(t.id);
        }
        const classification = classifyTransaction(t, classificationOptions);
        const amount = Math.abs(t.amount) / 1000;
        if (classification === 'income') {
          totalIncome += amount;
          return;
        }
        if (classification === 'unclassified_inflow' || classification === 'categorized_inflow') {
          inflows.push({
            id: t.id,
            date: t.date,
            payee: t.payee_name || 'Bilinmeyen',
            category: t.category_name || '',
            amount,
            kind: classification === 'categorized_inflow' ? 'categorized' : 'unclassified',
            refundEvidence: IS_BETA ? labRefundEvidence(t) : undefined,
          });
        }
        if (classification === 'unclassified_inflow') {
          unclassifiedInflow += amount;
          unclassifiedInflowCount += 1;
          return;
        }
        if (classification === 'categorized_inflow') {
          totalRefund += amount;
          categorizedInflowCount += 1;
          return;
        }
        if (classification !== 'expense') return;

        totalExpense += amount;
        const personKey = personKeyOf(t);
        spendByPerson[personKey] = (spendByPerson[personKey] || 0) + amount;
        const categoryName = t.category_name || 'Kategorisiz';
        if (!t.category_id || !t.category_name || categoryName === 'Kategorisiz') uncategorizedExpenseCount += 1;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date || '')) undatedExpenseCount += 1;
        const categoryKey = getCategoryComparisonKey(t.category_id, categoryName);
        if (!categoryMap[categoryKey]) {
          categoryMap[categoryKey] = {
            categoryId: t.category_id || categoryName,
            categoryName,
            totalAmount: 0,
            transactions: [],
            color: '',
          };
        }
        categoryMap[categoryKey].totalAmount += amount;
        categoryMap[categoryKey].transactions.push(t);
        trackDayOfWeek(t.date, amount);
      });
      if (spendingAggregationStartedAt !== null) {
        logPerf('report:spending-aggregation', {
          ms: Math.round(performance.now() - spendingAggregationStartedAt),
          rows: transactions.length,
          categoryCount: Object.keys(categoryMap).length,
        });
      }

      const prevMap = new Map<string, { amount: number; categoryName: string }>();
      prevTransactionsTrend.forEach((t) => {
        if (!isSpendTransaction(t)) return;
        const categoryName = t.category_name || 'Kategorisiz';
        const key = getCategoryComparisonKey(t.category_id, categoryName);
        const current = prevMap.get(key) || { amount: 0, categoryName };
        current.amount += Math.abs(t.amount) / 1000;
        prevMap.set(key, current);
      });
      const trends: Record<string, any> = {};
      const trendsByCategoryKey = new Map<string, { previousAmount: number; changePercentage: number | null }>();
      const displayTrendTotals = new Map<string, { currentAmount: number; previousAmount: number }>();
      const allCategoryKeys = new Set([...Object.keys(categoryMap), ...prevMap.keys()]);
      allCategoryKeys.forEach((categoryKey) => {
        const current = categoryMap[categoryKey];
        const previous = prevMap.get(categoryKey);
        const label = current?.categoryName || previous?.categoryName || 'Kategorisiz';
        const currentAmount = current?.totalAmount || 0;
        const previousAmount = previous?.amount || 0;
        const trend = {
          previousAmount,
          changePercentage: previousAmount > 0
            ? ((currentAmount - previousAmount) / previousAmount) * 100
            : null
        };
        trendsByCategoryKey.set(categoryKey, trend);
        const displayTotals = displayTrendTotals.get(label) || { currentAmount: 0, previousAmount: 0 };
        displayTotals.currentAmount += currentAmount;
        displayTotals.previousAmount += previousAmount;
        displayTrendTotals.set(label, displayTotals);
      });
      displayTrendTotals.forEach(({ currentAmount, previousAmount }, label) => {
        trends[label] = {
          previousAmount,
          changePercentage: previousAmount > 0
            ? ((currentAmount - previousAmount) / previousAmount) * 100
            : null,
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
        const futureMonthsAhead = 12;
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
            const date = parseLocalDate(tx.date);
            if (Number.isNaN(date.getTime())) return false;
            return date >= todayLocal && date <= horizon;
          })
          .sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime())
          .slice(0, 20);
        const startingBalance = accountSnapshots.reduce((sum, account) => sum + account.balance, 0);
        cashFlowForecast = buildCashFlowForecast(startingBalance, expanded, SAFE_TO_SPEND_DAYS);
      } else {
        console.warn('[CashFlow] Unable to load scheduled transactions', scheduledResult.reason);
      }

      if (!isActiveRequest()) return;

      // Enrich categories with trend and budget data
      const budgetCategoryById = new Map<string, { budgeted: number }>();
      if (budgetOverview?.categories) {
        budgetOverview.categories.forEach((bc) => {
          budgetCategoryById.set(getCategoryComparisonKey(bc.id, bc.name), {
            budgeted: Math.abs(bc.budgeted / 1000),
          });
        });
      }
      const enrichedCategories = Object.values(categoryMap)
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .map((c) => {
          const categoryKey = getCategoryComparisonKey(
            c.categoryId === c.categoryName ? null : c.categoryId,
            c.categoryName,
          );
          const trend = trendsByCategoryKey.get(categoryKey);
          const budgetEntry = budgetCategoryById.get(categoryKey);
          return {
            ...c,
            trendPct: trend?.changePercentage ?? undefined,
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
        totalSpent: totalExpense,
        startDate: useStart,
        endDate: useEnd,
        categories: stableCategories,
        selectedFlag: useFlag || '',
        comparisonData: comparisonData.length > 0 ? comparisonData : undefined,
        comparisonConfig,
        comparisonType: comparisonConfig?.type || 'daily',
        labSpendComparison: IS_BETA ? buildLabSpendComparison(
          { start: useStart, transactions },
          { start: previousComparisonRange.start, transactions: prevTransactionsTrend },
          Math.min(previousPeriodDays, inclusiveCalendarDays(useStart, useEnd < todayKey ? useEnd : todayKey)),
        ) : undefined,
        dayOfWeekStats,
        dayOfWeekCounts,
        totalIncome,
        totalExpense,
        totalRefund,
        categorizedInflow: totalRefund,
        unclassifiedInflow,
        inflows: inflows.length > 0 ? inflows : undefined,
        spendByPerson: useFlag ? householdSpendByPerson() : spendByPerson,
        netSpending: totalRefund === 0 && unclassifiedInflow === 0 ? totalExpense : undefined,
        forecastCalibration,
        dataQuality: (() => {
          const categoryExpenseTotal = Object.values(categoryMap).reduce((sum, category) => sum + category.totalAmount, 0);
          const categoryExpenseDifference = totalExpense - categoryExpenseTotal;
          return {
            categoryExpenseDifference,
            duplicateTransactionIds,
            uncategorizedExpenseCount,
            undatedExpenseCount,
            categorizedInflowCount,
            unclassifiedInflowCount,
            internallyConsistent: Math.abs(categoryExpenseDifference) <= 0.001 && duplicateTransactionIds === 0,
          };
        })(),
        historicalMonthlyAverage,
        categoryTrends: trends,
        recurringItems,
        potentialDuplicates,
        cashFlowStats: {
          income: totalIncome,
          expense: totalExpense,
          categorizedInflow: totalRefund,
          refund: totalRefund,
          unclassifiedInflow,
          net: totalIncome + totalRefund + unclassifiedInflow - totalExpense,
          savingsRate: totalIncome > 0 && unclassifiedInflow === 0 && totalRefund === 0
            ? ((totalIncome - totalExpense) / totalIncome) * 100
            : null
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
          sourceDataFetchedAt: service.sourceDataFetchedAt === null
            ? null
            : new Date(service.sourceDataFetchedAt).toISOString(),
          sourceDataAgeMs: service.sourceDataFetchedAt === null
            ? null
            : Math.max(0, Date.now() - service.sourceDataFetchedAt),
          sourceIsStale: service.servedStaleData || canUseLocalSnapshot || service.sourceDataFetchedAt === null ||
            Date.now() - service.sourceDataFetchedAt > 60_000,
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
        selectedFlag: useFlag || '',
        previousComparisonAvailable: previousPeriodDays > 0,
        previousPeriodDays,
        previousPeriodStartDate: previousComparisonRange.start,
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
        sourceDataFetchedAt: service.sourceDataFetchedAt,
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

  const handleDatePreset = useCallback((preset: string, customRange?: { start: string; end: string }, flag?: string) => {
    if (preset === 'custom') {
      // The redesigned date sheet supplies both ends up front; the legacy shell
      // still calls this with no range to toggle its inline custom inputs.
      if (customRange?.start && customRange?.end) {
        setStartDate(customRange.start);
        setEndDate(customRange.end);
        setSelectedDatePreset('custom');
        setShowCustomDateInput(false);
        if (flag !== undefined) setSelectedFlag(flag);
        generateReport(customRange.start, customRange.end, flag, undefined, undefined, 'custom', Boolean(reportData));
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
      e = toLocalDateString(now);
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
    if (flag !== undefined) setSelectedFlag(flag);
    // silent=true: keep current data visible while refreshing for date changes too
    generateReport(s, e, flag, undefined, undefined, preset, Boolean(reportData));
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
