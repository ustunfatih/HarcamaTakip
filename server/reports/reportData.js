/**
 * Server-side YNAB data fetcher and aggregator for weekly reports.
 * Calls the YNAB API directly (not through the client-side proxy).
 */

import {
  classifyTransaction,
  getCategoryComparisonKey,
  normalizeReportTransactions,
  payeeIdentityKey,
} from '../../utils/transactionSemantics.js';

const YNAB_BASE_URL = 'https://api.ynab.com/v1';
const YNAB_REQUEST_TIMEOUT_MS = 20_000;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const getHeaders = () => ({
  'Authorization': `Bearer ${process.env.YNAB_ACCESS_TOKEN}`,
  'Content-Type': 'application/json',
});

const fetchYNAB = async (path) => {
  const url = `${YNAB_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), YNAB_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers: getHeaders(), signal: controller.signal });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      const error = new Error(`YNAB API error ${response.status}: ${text}`);
      error.status = response.status;
      throw error;
    }
    return await response.json();
  } catch (cause) {
    if (cause?.name === 'AbortError') {
      const error = new Error(`YNAB API request timed out after ${YNAB_REQUEST_TIMEOUT_MS}ms.`);
      error.status = 504;
      throw error;
    }
    throw cause;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Whether a transaction belongs to the given flag (person). Shared by the
 * report fetchers below and by api/kisi.js's write-path ownership check.
 */
export const matchesTransactionFlag = (t, flagFilter) => {
  if (!flagFilter) return true;
  if (flagFilter === 'fatih') {
    const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
    return ['bonus', 'mastercard', 'amex'].includes(fName);
  }
  return t.flag_color === flagFilter;
};

/**
 * Fetch a single transaction by ID.
 */
export const fetchTransactionById = async (budgetId, transactionId) => {
  const data = await fetchYNAB(`/budgets/${budgetId}/transactions/${transactionId}`);
  return data.data.transaction;
};

/**
 * Update a transaction's payee_name.
 */
export const updateTransactionPayee = async (budgetId, transactionId, payeeName) => {
  const url = `${YNAB_BASE_URL}/budgets/${budgetId}/transactions/${transactionId}`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ transaction: { payee_name: payeeName } }),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    const error = new Error(`YNAB API error ${response.status}: ${text}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
};

/**
 * Fetch transactions for a budget within a date range.
 * Filters by flag to isolate per-user data.
 */
export const fetchTransactions = async (budgetId, startDate, endDate, flagFilter, accountId = null) => {
  const params = new URLSearchParams({ since_date: startDate, until_date: endDate });
  const data = await fetchYNAB(`/budgets/${budgetId}/transactions?${params}`);
  const transactions = data.data.transactions;

  const matchingTransactions = transactions.filter(t => {
    const tDate = t.date;
    const matchesAccount = !accountId || accountId === 'all' || t.account_id === accountId;
    const matchesFlag = matchesTransactionFlag(t, flagFilter);

    return tDate >= startDate && tDate <= endDate && matchesAccount && matchesFlag;
  });

  return normalizeReportTransactions(matchingTransactions);
};

/**
 * Fetch budget categories for a specific month.
 */
export const fetchBudgetCategories = async (budgetId, month) => {
  const data = await fetchYNAB(`/budgets/${budgetId}/months/${month}`);
  return data.data.month.categories || [];
};

/**
 * Fetch all budgets to resolve budget ID.
 */
export const fetchBudgets = async () => {
  const data = await fetchYNAB('/budgets');
  return data.data.budgets;
};

/** Resolve the budget's own currency metadata for accurate report labels. */
export const getBudgetCurrency = (budget) => {
  const currencyFormat = budget?.currency_format || {};
  const currencyCode = typeof currencyFormat.iso_code === 'string' ? currencyFormat.iso_code : undefined;
  // Turkish Lira is always shown as ₺, whatever symbol (e.g. "TL") the YNAB budget carries.
  const currencySymbol = currencyCode === 'TRY'
    ? '₺'
    : typeof currencyFormat.currency_symbol === 'string' && currencyFormat.currency_symbol.trim()
    ? currencyFormat.currency_symbol.trim()
    : currencyCode || '¤';
  return { currencySymbol, currencyCode };
};

/**
 * Fetch on-budget, non-closed accounts for the account filter.
 * Returns [{ id, name }].
 */
export const fetchAccounts = async (budgetId) => {
  const data = await fetchYNAB(`/budgets/${budgetId}/accounts`);
  return (data.data.accounts || [])
    .filter((account) => !account.deleted && !account.closed && account.on_budget)
    // Balances feed monthlyIntelligence's accountHealth section; id+name alone
    // are enough for the account filter, but not for the health summary.
    .map((account) => ({
      id: account.id,
      name: account.name,
      type: account.type || 'checking',
      balance: (account.balance || 0) / 1000,
      clearedBalance: (account.cleared_balance || 0) / 1000,
      unclearedBalance: (account.uncleared_balance || 0) / 1000,
      onBudget: account.on_budget !== false,
    }));
};

/**
 * Fetch scheduled (future/recurring) transactions for the Plan tab.
 * Returns the raw YNAB scheduled_transactions array; expansion happens in
 * server/reports/scheduledPayments.js.
 */
export const fetchScheduledTransactions = async (budgetId) => {
  const data = await fetchYNAB(`/budgets/${budgetId}/scheduled_transactions`);
  return data.data.scheduled_transactions || [];
};

/**
 * Aggregate transactions into category spending objects.
 * Replicates the logic from htmlGenerator.ts and useReportData.ts.
 */
export const aggregateByCategory = (transactions) => {
  const categoryMap = {};

  for (const t of transactions) {
    if (classifyTransaction(t) !== 'expense') continue; // gross outflow rows only

    const catName = t.category_name || 'Kategorisiz';
    const catId = t.category_id || catName;
    const categoryKey = getCategoryComparisonKey(t.category_id, catName);

    if (!categoryMap[categoryKey]) {
      categoryMap[categoryKey] = {
        categoryId: catId,
        categoryName: catName,
        totalAmount: 0,
        transactions: [],
      };
    }

    categoryMap[categoryKey].totalAmount += Math.abs(t.amount) / 1000;
    categoryMap[categoryKey].transactions.push(t);
  }

  return Object.values(categoryMap).sort((a, b) => b.totalAmount - a.totalAmount);
};

/**
 * Aggregate payees within a category (replicates htmlGenerator.ts:59-67).
 */
export const aggregatePayees = (transactions) => {
  const stats = new Map();
  for (const t of transactions) {
    if (classifyTransaction(t) !== 'expense') continue;
    const payee = t.payee_name || 'Bilinmeyen Satıcı';
    const key = payeeIdentityKey(t);
    const amount = Math.abs(t.amount) / 1000;
    const current = stats.get(key) || { name: payee, total: 0 };
    current.total += amount;
    stats.set(key, current);
  }

  return Array.from(stats.values())
    .sort((a, b) => b.total - a.total);
};

/**
 * Aggregate transactions by payee with transaction counts.
 */
export const aggregateByPayee = (transactions) => {
  const payeeMap = {};

  for (const t of transactions) {
    if (classifyTransaction(t) !== 'expense') continue;

    const payeeName = t.payee_name || 'Bilinmeyen Satıcı';
    const key = payeeIdentityKey(t);

    if (!payeeMap[key]) {
      payeeMap[key] = {
        payeeId: t.payee_id || key,
        payeeName,
        totalAmount: 0,
        transactionCount: 0,
        transactions: [],
      };
    }

    payeeMap[key].totalAmount += Math.abs(t.amount) / 1000;
    payeeMap[key].transactionCount += 1;
    payeeMap[key].transactions.push(t);
  }

  return Object.values(payeeMap).sort((a, b) => b.totalAmount - a.totalAmount);
};

const toDate = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const dateToStr = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const getDaysInMonth = (year, monthIndex) => new Date(year, monthIndex + 1, 0).getDate();

const getRangeLength = (startDate, endDate) => {
  const start = toDate(startDate);
  const end = toDate(endDate);
  return Math.floor((end - start) / MS_PER_DAY) + 1;
};

const getPreviousRange = (startDate, endDate) => {
  const days = getRangeLength(startDate, endDate);
  const previousEnd = addDays(toDate(startDate), -1);
  const previousStart = addDays(previousEnd, -(days - 1));

  return {
    start: dateToStr(previousStart),
    end: dateToStr(previousEnd),
  };
};

const getTrailingRange = (referenceDate, daysCount) => {
  const end = toDate(referenceDate);
  const start = addDays(end, -(daysCount - 1));

  return {
    start: dateToStr(start),
    end: dateToStr(end),
  };
};

const getMonthToDateRange = (referenceDate) => {
  const end = toDate(referenceDate);
  const monthStart = new Date(end.getFullYear(), end.getMonth(), 1);
  const currentDay = end.getDate();
  const prevMonthIndex = end.getMonth() - 1;
  const prevMonthYear = prevMonthIndex < 0 ? end.getFullYear() - 1 : end.getFullYear();
  const normalizedPrevMonthIndex = (prevMonthIndex + 12) % 12;
  const prevMonthDays = getDaysInMonth(prevMonthYear, normalizedPrevMonthIndex);
  const prevDay = Math.min(currentDay, prevMonthDays);
  const previousMonthStart = new Date(prevMonthYear, normalizedPrevMonthIndex, 1);
  const previousMonthEnd = new Date(prevMonthYear, normalizedPrevMonthIndex, prevDay);

  return {
    current: {
      start: dateToStr(monthStart),
      end: dateToStr(end),
    },
    previous: {
      start: dateToStr(previousMonthStart),
      end: dateToStr(previousMonthEnd),
    },
  };
};

/**
 * Build the range plan for a selected report window.
 */
export const getReportRangePlan = (selectedStart, selectedEnd) => {
  const selected = { start: selectedStart, end: selectedEnd };
  const previousSelected = getPreviousRange(selectedStart, selectedEnd);
  const fixedWeeklyCurrent = getTrailingRange(selectedEnd, 7);
  const fixedWeeklyPrevious = getPreviousRange(fixedWeeklyCurrent.start, fixedWeeklyCurrent.end);
  const monthToDate = getMonthToDateRange(selectedEnd);

  const ranges = [
    selected,
    previousSelected,
    fixedWeeklyCurrent,
    fixedWeeklyPrevious,
    monthToDate.current,
    monthToDate.previous,
  ];

  return {
    selected,
    previousSelected,
    fixedWeeklyCurrent,
    fixedWeeklyPrevious,
    fixedMonthlyCurrent: monthToDate.current,
    fixedMonthlyPrevious: monthToDate.previous,
    superset: {
      start: ranges.reduce((min, range) => (range.start < min ? range.start : min), ranges[0].start),
      end: ranges.reduce((max, range) => (range.end > max ? range.end : max), ranges[0].end),
    },
  };
};

export const getRangeLengthInclusive = getRangeLength;

/**
 * Build a complete report data object for a single user.
 */
export const buildUserReport = async (budgetId, flagFilter, weekStart, weekEnd, currency = {}) => {
  // Fetch current week transactions
  const transactions = await fetchTransactions(budgetId, weekStart, weekEnd, flagFilter);

  // Aggregate by category
  const categories = aggregateByCategory(transactions);

  // Calculate total spending
  const totalSpent = categories.reduce((sum, c) => sum + c.totalAmount, 0);

  return {
    totalSpent,
    startDate: weekStart,
    endDate: weekEnd,
    categories,
    transactions,
    currencySymbol: currency.currencySymbol || '₺',
    currencyCode: currency.currencyCode,
  };
};

/**
 * Compute date ranges for the current week (Monday-Sunday) in Turkey timezone.
 */
export const getWeekDateRange = (referenceDate = new Date()) => {
  // Convert to Turkey time
  const turkeyDate = new Date(referenceDate.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));

  // Find last Monday (start of the reporting week)
  const dayOfWeek = turkeyDate.getDay();
  const daysToLastMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const weekEnd = new Date(turkeyDate);
  weekEnd.setDate(turkeyDate.getDate() - daysToLastMonday - 1); // Sunday

  const weekStart = new Date(weekEnd);
  weekStart.setDate(weekEnd.getDate() - 6); // Monday

  const toDateStr = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    weekStart: toDateStr(weekStart),
    weekEnd: toDateStr(weekEnd),
  };
};

/**
 * Get comparison date ranges: previous week, same week last month, YTD periods.
 */
export const getComparisonRanges = (weekStart, weekEnd) => {
  const start = new Date(weekStart);
  const end = new Date(weekEnd);

  // Previous week
  const prevWeekEnd = new Date(start);
  prevWeekEnd.setDate(prevWeekEnd.getDate() - 1);
  const prevWeekStart = new Date(prevWeekEnd);
  prevWeekStart.setDate(prevWeekStart.getDate() - 6);

  // Month-to-date: 1st of current month to weekEnd
  const monthStart = new Date(end.getFullYear(), end.getMonth(), 1);
  // Previous month same period
  const prevMonthStart = new Date(end.getFullYear(), end.getMonth() - 1, 1);
  const prevMonthEnd = new Date(prevMonthStart);
  prevMonthEnd.setDate(prevMonthEnd.getDate() + Math.floor((end - monthStart) / (86400000)));

  // YTD: Jan 1 to weekEnd
  const ytdStart = new Date(end.getFullYear(), 0, 1);
  // Previous year same period
  const prevYtdStart = new Date(end.getFullYear() - 1, 0, 1);
  const prevYtdEnd = new Date(end.getFullYear() - 1, end.getMonth(), end.getDate());

  const toDateStr = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    prevWeek: { start: toDateStr(prevWeekStart), end: toDateStr(prevWeekEnd) },
    monthToDate: { start: toDateStr(monthStart), end: toDateStr(end) },
    prevMonthToDate: { start: toDateStr(prevMonthStart), end: toDateStr(prevMonthEnd) },
    ytd: { start: toDateStr(ytdStart), end: toDateStr(end) },
    prevYtd: { start: toDateStr(prevYtdStart), end: toDateStr(prevYtdEnd) },
  };
};
