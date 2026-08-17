import { getReportSettings } from './reports/config.js';
import {
  aggregateByCategory,
  fetchAccounts,
  fetchBudgets,
  fetchScheduledTransactions,
  fetchTransactions,
  getReportRangePlan,
  matchesTransactionFlag,
} from './reports/reportData.js';
import { getBudgets } from './budgetStorage.js';
import { computeEffectiveBudget, prorateMonthlyTarget } from './budgets/effectiveBudget.js';
import { buildUpcomingPayments, expandScheduledTransactions } from './reports/scheduledPayments.js';
import { FAMILY_FLAGS } from './familyFlags.js';

export const MOBILE_SCHEMA_VERSION = 3;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const toDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayInTimezone = (timezone = 'Europe/Istanbul') => (
  new Date(new Date().toLocaleString('en-US', { timeZone: timezone }))
);

const getMonthToDateRange = (timezone) => {
  const today = getTodayInTimezone(timezone);
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  return {
    start: toDateString(start),
    end: toDateString(today),
  };
};

const getPreviousMonthRange = (timezone) => {
  const today = getTodayInTimezone(timezone);
  const year = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
  const month = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return {
    start: toDateString(new Date(year, month, 1)),
    end: toDateString(new Date(year, month, lastDay)),
  };
};

const resolveSelectedRange = (settings, options = {}) => {
  if (options.start && options.end) return { start: options.start, end: options.end };
  if (options.datePreset === 'thisYear') {
    const today = getTodayInTimezone(settings.timezone);
    return {
      start: `${today.getFullYear()}-01-01`,
      end: toDateString(today),
    };
  }
  if (options.datePreset === 'lastYear') {
    const today = getTodayInTimezone(settings.timezone);
    const start = new Date(today);
    start.setFullYear(start.getFullYear() - 1);
    return {
      start: toDateString(start),
      end: toDateString(today),
    };
  }
  if (options.datePreset === 'prevMonth') return getPreviousMonthRange(settings.timezone);
  return getMonthToDateRange(settings.timezone);
};

const formatMoney = (amount) => (
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount)
);

const formatPercent = (value) => new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
}).format(value);

const formatDateLabel = (dateString) => (
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(new Date(`${dateString}T12:00:00`))
);

const formatCategoryName = (categoryName) => {
  const normalizedName = String(categoryName || '').trim();
  if (!normalizedName || normalizedName.toLowerCase() === 'uncategorized') return 'Kategorisiz';
  return normalizedName;
};

const WEEKDAY_SHORT_LABELS = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];
const WEEKDAY_FULL_LABELS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const getRangeDayCount = (startDate, endDate) => {
  const start = new Date(`${startDate}T12:00:00`);
  const end = new Date(`${endDate}T12:00:00`);
  return Math.floor((end - start) / MS_PER_DAY) + 1;
};

const resolveBudgetId = async (session, settings) => {
  if (session.defaultBudgetId) return session.defaultBudgetId;
  if (settings.budgetId) return settings.budgetId;

  const budgets = await fetchBudgets();
  if (!budgets?.length) {
    throw new Error('YNAB bütçesi bulunamadı.');
  }

  return budgets[0].id;
};

const resolveFlagFilter = (session) => session.flag || session.userId || null;

const buildDailyCumulativeComparison = (currentTransactions, previousTransactions, selectedEndDate) => {
  const currentDaily = {};
  const previousDaily = {};
  const currentDayLimit = new Date(`${selectedEndDate}T12:00:00`).getDate();

  currentTransactions.forEach((transaction) => {
    if (transaction.amount >= 0 || transaction.category_name === 'Split') return;
    const day = new Date(`${transaction.date}T12:00:00`).getDate();
    currentDaily[day] = (currentDaily[day] || 0) + Math.abs(transaction.amount) / 1000;
  });

  previousTransactions.forEach((transaction) => {
    if (transaction.amount >= 0 || transaction.category_name === 'Split') return;
    const day = new Date(`${transaction.date}T12:00:00`).getDate();
    previousDaily[day] = (previousDaily[day] || 0) + Math.abs(transaction.amount) / 1000;
  });

  let currentRunning = 0;
  let previousRunning = 0;
  const points = [];

  for (let day = 1; day <= 31; day += 1) {
    currentRunning += currentDaily[day] || 0;
    previousRunning += previousDaily[day] || 0;
    points.push({
      index: day,
      label: String(day),
      current: day <= currentDayLimit ? currentRunning : null,
      previous: previousRunning,
    });
  }

  const delta = currentRunning - previousRunning;
  const deltaTone = delta < 0 ? 'good' : delta > 0 ? 'bad' : 'neutral';
  const deltaPrefix = delta < 0 ? 'daha az' : delta > 0 ? 'daha fazla' : 'aynı seviyede';

  return {
    title: 'Aylık kümülatif',
    subtitle: 'Bu ay vs geçen ay',
    currentLabel: 'Bu ay',
    previousLabel: 'Geçen ay',
    currentTotal: formatMoney(currentRunning),
    currentTotalValue: currentRunning,
    previousTotal: formatMoney(previousRunning),
    previousTotalValue: previousRunning,
    deltaAmount: delta,
    deltaLabel: delta === 0 ? 'Geçen ayla aynı seviyede' : `${formatMoney(Math.abs(delta))} ${deltaPrefix}`,
    deltaTone,
    points,
  };
};

const YTD_MONTH_LABELS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

/**
 * Year-to-date cumulative comparison. The previous line uses the same
 * calendar span as the current line, rather than the previous month. This is
 * the comparison needed when the selected range is 1 January through today.
 */
export const buildYtdCumulativeComparison = (ytdTransactions, today) => {
  const year = today.getFullYear();
  const todayStr = toDateString(today);
  const previousYear = year - 1;
  const sameDayLastYear = `${previousYear}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const currentMonthly = new Array(12).fill(0);
  const previousMonthly = new Array(12).fill(0);

  for (const transaction of ytdTransactions) {
    if (transaction.amount >= 0 || transaction.category_name === 'Split' || transaction.transfer_account_id) continue;

    const transactionYear = Number(transaction.date.slice(0, 4));
    const monthIndex = Number(transaction.date.slice(5, 7)) - 1;
    if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) continue;

    const value = Math.abs(transaction.amount) / 1000;
    if (transactionYear === year && transaction.date >= `${year}-01-01` && transaction.date <= todayStr) {
      currentMonthly[monthIndex] += value;
    } else if (transactionYear === previousYear && transaction.date >= `${previousYear}-01-01` && transaction.date <= sameDayLastYear) {
      previousMonthly[monthIndex] += value;
    }
  }

  let currentRunning = 0;
  let previousRunning = 0;
  const currentMonth = today.getMonth();
  const points = YTD_MONTH_LABELS.map((label, index) => {
    currentRunning += currentMonthly[index];
    previousRunning += previousMonthly[index];
    return {
      index,
      label,
      current: index <= currentMonth ? currentRunning : null,
      previous: previousRunning,
    };
  });

  const deltaAmount = currentRunning - previousRunning;
  const deltaPct = previousRunning > 0 ? (deltaAmount / previousRunning) * 100 : null;
  const deltaTone = deltaAmount < 0 ? 'good' : deltaAmount > 0 ? 'bad' : 'neutral';

  return {
    title: 'Yıllık kümülatif',
    subtitle: 'Bu yıl vs geçen yıl',
    currentLabel: 'Bu yıl',
    previousLabel: 'Geçen yıl',
    currentTotal: formatMoney(currentRunning),
    currentTotalValue: currentRunning,
    previousTotal: formatMoney(previousRunning),
    previousTotalValue: previousRunning,
    deltaAmount,
    deltaLabel: previousRunning > 0
      ? `Geçen yıla göre ${deltaAmount >= 0 ? '+' : ''}${formatPercent(deltaPct)}%`
      : 'Geçen yıl verisi yok',
    deltaTone,
    points,
  };
};

const buildWeekdayRhythm = (transactions) => {
  const weekdayTotals = Array(7).fill(0);
  const weekdayCounts = Array(7).fill(0);

  transactions.forEach((transaction) => {
    if (transaction.amount >= 0 || transaction.category_name === 'Split') return;

    const dateParts = String(transaction.date).split('-').map(Number);
    if (dateParts.length !== 3 || dateParts.some((part) => Number.isNaN(part))) return;

    const dayIndex = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).getDay();
    weekdayTotals[dayIndex] += Math.abs(transaction.amount) / 1000;
    weekdayCounts[dayIndex] += 1;
  });

  const maxTotal = Math.max(...weekdayTotals, 1);
  const total = weekdayTotals.reduce((sum, amount) => sum + amount, 0);
  const average = total / 7;
  const busiestDayIndex = weekdayTotals.reduce((maxIndex, amount, index) => (
    amount > weekdayTotals[maxIndex] ? index : maxIndex
  ), 0);

  return {
    title: 'Haftalık dağılım',
    subtitle: 'Günlere göre harcama ritmi',
    averageLabel: `${formatMoney(average)} ortalama`,
    busiestDayLabel: `${WEEKDAY_FULL_LABELS[busiestDayIndex]} en yoğun gün`,
    points: weekdayTotals.map((amount, index) => ({
      index,
      shortLabel: WEEKDAY_SHORT_LABELS[index],
      fullLabel: WEEKDAY_FULL_LABELS[index],
      amount: formatMoney(amount),
      amountValue: amount,
      transactionCount: weekdayCounts[index],
      share: maxTotal > 0 ? Math.round((amount / maxTotal) * 100) : 0,
    })),
  };
};

const aggregatePayeesWithCounts = (transactions) => {
  const stats = {};
  for (const transaction of transactions) {
    const name = transaction.payee_name || 'Bilinmeyen Satıcı';
    if (!stats[name]) stats[name] = { name, total: 0, count: 0 };
    stats[name].total += Math.abs(transaction.amount) / 1000;
    stats[name].count += 1;
  }
  return Object.values(stats).sort((a, b) => b.total - a.total);
};

// Full category list (no cap) with share %, previous-period amount for trend
// badges, prorated budget target, and top-8 payees with counts.
const buildCategoryList = (categories, previousCategories, totalSpent, proratedTargets) => {
  const previousById = new Map(previousCategories.map((c) => [c.categoryId, c.totalAmount]));
  return categories.map((category) => {
    const share = totalSpent > 0 ? Math.round((category.totalAmount / totalSpent) * 100) : 0;
    const target = proratedTargets[category.categoryId];
    return {
      id: category.categoryId,
      name: formatCategoryName(category.categoryName),
      amount: formatMoney(category.totalAmount),
      amountValue: category.totalAmount,
      transactionCount: category.transactions.length,
      shareLabel: `%${share}`,
      sharePercent: share,
      previousAmountValue: previousById.get(category.categoryId) ?? 0,
      budgetTargetValue: target != null && target > 0 ? target : null,
      payees: aggregatePayeesWithCounts(category.transactions).slice(0, 8).map((payee) => ({
        name: payee.name,
        amount: formatMoney(payee.total),
        amountValue: payee.total,
        transactionCount: payee.count,
      })),
    };
  });
};

// payee_name null/empty/whitespace, excluding transfers (mirrors utils/missingPayee.ts).
const isMissingPayee = (t) => {
  if (t.transfer_account_id) return false;
  const name = t.payee_name;
  if (name && name.trim().toLowerCase().startsWith('transfer')) return false;
  return !name || name.trim().length === 0;
};

// Flat transaction list powering iOS search + payee drill-down.
const buildTransactionList = (transactions, accountNamesById) => (
  transactions
    .filter((t) => t.amount < 0 && t.category_name !== 'Split' && !t.transfer_account_id && !t.deleted)
    .map((t) => ({
      id: t.id,
      date: t.date,
      payee: t.payee_name || 'Bilinmeyen Satıcı',
      categoryId: t.category_id || t.category_name || 'uncategorized',
      categoryName: formatCategoryName(t.category_name),
      amountValue: Math.abs(t.amount) / 1000,
      flagColor: t.flag_color || null,
      accountName: accountNamesById.get(t.account_id) || null,
      needsPayee: isMissingPayee(t),
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
);

// Top 3 categories by absolute change vs the previous aligned period.
const buildMovers = (categories, previousCategories) => {
  const previousById = new Map(previousCategories.map((c) => [c.categoryId, c.totalAmount]));
  return categories
    .map((category) => {
      const previous = previousById.get(category.categoryId) ?? 0;
      const changeAmountValue = category.totalAmount - previous;
      const changePercent = previous > 0 ? Math.round((changeAmountValue / previous) * 100) : null;
      return {
        name: formatCategoryName(category.categoryName),
        changeAmountValue,
        changePercent,
        direction: changeAmountValue > 0 ? 'up' : changeAmountValue < 0 ? 'down' : 'flat',
      };
    })
    .filter((mover) => Math.abs(mover.changeAmountValue) > 0)
    .sort((a, b) => Math.abs(b.changeAmountValue) - Math.abs(a.changeAmountValue))
    .slice(0, 3);
};

// Categories over their prorated target → the summary/analysis risk chip.
const buildBudgetRisk = (categories, proratedTargets) => {
  const overruns = [];
  for (const category of categories) {
    const target = proratedTargets[category.categoryId];
    if (target != null && target > 0 && category.totalAmount > target) {
      overruns.push({
        name: formatCategoryName(category.categoryName),
        percent: Math.round((category.totalAmount / target) * 100),
        overrun: category.totalAmount - target,
      });
    }
  }
  if (overruns.length === 0) return null;
  overruns.sort((a, b) => b.overrun - a.overrun);
  return {
    label: overruns[0].name,
    percent: overruns[0].percent,
    overrunTotalValue: overruns.reduce((sum, item) => sum + item.overrun, 0),
    count: overruns.length,
  };
};

const sumSpending = (transactions) => (
  aggregateByCategory(transactions).reduce((sum, category) => sum + category.totalAmount, 0)
);

// Per-person spending split (mirrors the web whoSplit). Uses the same flag
// matcher so Fatih's special flag-name rule is respected.
const buildPersonSplit = (transactions) => {
  const rows = FAMILY_FLAGS.filter((flag) => flag.value).map((flag) => {
    const total = transactions
      .filter((t) => t.amount < 0 && t.category_name !== 'Split' && !t.transfer_account_id && matchesTransactionFlag(t, flag.value))
      .reduce((sum, t) => sum + Math.abs(t.amount) / 1000, 0);
    return { value: flag.value, label: flag.label, amountValue: total };
  }).filter((row) => row.amountValue > 0);

  const sum = rows.reduce((total, row) => total + row.amountValue, 0) || 1;
  return rows
    .sort((a, b) => b.amountValue - a.amountValue)
    .map((row) => ({ ...row, percent: Math.round((row.amountValue / sum) * 100) }));
};

// Year-to-date spend vs the same span last year, computed from one wide fetch.
const buildYtd = (ytdTransactions, today) => {
  const year = today.getFullYear();
  const thisYearStart = `${year}-01-01`;
  const todayStr = toDateString(today);
  const lastYearStart = `${year - 1}-01-01`;
  const sameDayLastYear = `${year - 1}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const current = ytdTransactions.filter((t) => t.date >= thisYearStart && t.date <= todayStr);
  const previous = ytdTransactions.filter((t) => t.date >= lastYearStart && t.date <= sameDayLastYear);
  const currentTotal = sumSpending(current);
  const previousTotal = sumSpending(previous);
  const deltaValue = currentTotal - previousTotal;
  const deltaPercent = previousTotal > 0 ? (deltaValue / previousTotal) * 100 : null;

  return {
    totalValue: currentTotal,
    totalLabel: formatMoney(currentTotal),
    deltaValue,
    deltaLabel: previousTotal > 0
      ? `Geçen yıla göre ${deltaValue >= 0 ? '+' : ''}${formatPercent(deltaPercent)}%`
      : 'Geçen yıl verisi yok',
    monthlySeries: buildYtdMonthlySeries(ytdTransactions, today),
  };
};

// Per-month spend for the year-over-year bars. Both arrays are 12 long and
// indexed by calendar month (0 = Ocak). The current year is truncated at
// `elapsedMonths` by the client so it does not draw bars for months that have
// not happened. Mirrors `YtdMonthlySeries` in types.ts.
//
// This reuses the two-year fetch `buildYtd` already performs, so it costs one
// pass over transactions already in memory rather than another YNAB call.
export const buildYtdMonthlySeries = (ytdTransactions, today) => {
  const year = today.getFullYear();
  const current = new Array(12).fill(0);
  const previous = new Array(12).fill(0);

  for (const transaction of ytdTransactions) {
    if (transaction.amount >= 0) continue;
    if (transaction.category_name === 'Split') continue;
    if (transaction.transfer_account_id) continue;

    const transactionYear = Number(transaction.date.slice(0, 4));
    const monthIndex = Number(transaction.date.slice(5, 7)) - 1;
    if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) continue;

    const value = Math.abs(transaction.amount) / 1000;
    if (transactionYear === year) current[monthIndex] += value;
    else if (transactionYear === year - 1) previous[monthIndex] += value;
  }

  return {
    current: current.map((value) => Math.round(value)),
    previous: previous.map((value) => Math.round(value)),
    elapsedMonths: today.getMonth() + 1,
    currentYear: year,
    previousYear: year - 1,
  };
};

// Spend against budget with a pace marker: where spending "should" be for the
// elapsed share of the period. The web derives this client-side from
// useEffectiveBudget; mobile has no equivalent, so it is computed here.
export const buildBudgetPace = (totalSpent, effectiveBudget, rangeStart, rangeEnd, today) => {
  if (!effectiveBudget?.hasData) return null;

  const monthlyTotal = Object.values(effectiveBudget.categoryTargets || {})
    .reduce((sum, target) => sum + (target > 0 ? target : 0), 0);
  if (monthlyTotal <= 0) return null;

  const budgetTotal = prorateMonthlyTarget(monthlyTotal, rangeStart, rangeEnd);
  if (budgetTotal <= 0) return null;

  const totalDays = getRangeDayCount(rangeStart, rangeEnd);
  const todayStr = toDateString(today);
  // Clamp: the selected range may be entirely in the past or the future.
  const clampedToday = todayStr < rangeStart ? rangeStart : (todayStr > rangeEnd ? rangeEnd : todayStr);
  const elapsedDays = getRangeDayCount(rangeStart, clampedToday);
  const daysLeft = Math.max(0, totalDays - elapsedDays);

  const usedPct = (totalSpent / budgetTotal) * 100;
  const pacePct = totalDays > 0 ? (elapsedDays / totalDays) * 100 : 100;
  const remaining = budgetTotal - totalSpent;
  const isAhead = usedPct > pacePct;

  return {
    spentValue: totalSpent,
    budgetTotalValue: budgetTotal,
    budgetTotalLabel: formatMoney(budgetTotal),
    usedPct: Math.round(usedPct * 10) / 10,
    pacePct: Math.round(pacePct * 10) / 10,
    daysLeft,
    remainingValue: remaining,
    remainingLabel: formatMoney(Math.max(0, remaining)),
    dailyAllowanceValue: daysLeft > 0 ? Math.max(0, remaining) / daysLeft : 0,
    dailyAllowanceLabel: formatMoney(daysLeft > 0 ? Math.max(0, remaining) / daysLeft : 0),
    isAhead,
    stateText: isAhead ? 'Beklenenin üzerinde' : 'Bütçe temposunda',
  };
};

// Average monthly spend over the trailing full months in the two-year window.
// Feeds the "Tahmin" tile on Gelecek and the Asistan forecast line.
export const buildHistoricalMonthlyAverage = (ytdTransactions, today) => {
  const totalsByMonth = new Map();
  const currentMonthKey = toDateString(today).slice(0, 7);

  for (const transaction of ytdTransactions) {
    if (transaction.amount >= 0) continue;
    if (transaction.category_name === 'Split') continue;
    if (transaction.transfer_account_id) continue;

    const monthKey = transaction.date.slice(0, 7);
    // The running month is partial and would drag the average down.
    if (monthKey >= currentMonthKey) continue;
    totalsByMonth.set(monthKey, (totalsByMonth.get(monthKey) || 0) + Math.abs(transaction.amount) / 1000);
  }

  if (totalsByMonth.size === 0) return 0;
  const sum = [...totalsByMonth.values()].reduce((total, value) => total + value, 0);
  return sum / totalsByMonth.size;
};


/**
 * The narrative builders live in TypeScript because the web app owns them:
 * `utils/monthlyIntelligence.ts` and `utils/reportBrief.ts`. Node strips the
 * type annotations natively (both modules are pure, with type-only imports), so
 * the server consumes the *same* implementation rather than a second copy that
 * could drift.
 *
 * The import is lazy and failure-tolerant on purpose. Serverless platforms
 * bundle functions by tracing imports, and a tracer that does not follow a
 * `.ts` specifier from a `.js` entry would leave these files out of the
 * deployment. That must not take down the bootstrap endpoint — it is the iOS
 * app's only data source. If the import fails we log once and omit two optional
 * fields, so the app loses the intelligence panel and the brief card but keeps
 * every metric, category, chart and payment.
 */
let sharedBuildersPromise = null;

const loadSharedBuilders = () => {
  sharedBuildersPromise ??= Promise.all([
    import('../utils/monthlyIntelligence.ts'),
    import('../utils/reportBrief.ts'),
  ])
    .then(([intelligence, brief]) => ({
      buildMonthlyIntelligence: intelligence.buildMonthlyIntelligence,
      buildReportBrief: brief.buildReportBrief,
    }))
    .catch((error) => {
      console.error(
        '[mobile-bootstrap] shared TS builders unavailable; omitting monthlyIntelligence and reportBrief.',
        error?.message || error,
      );
      return null;
    });
  return sharedBuildersPromise;
};

// Exposed so a deployed environment can be probed without hitting YNAB.
export const areSharedBuildersAvailable = async () => (await loadSharedBuilders()) !== null;

const toRangeDates = (range) => ({ startDate: range.start, endDate: range.end });

const toFuturePaymentMonths = (upcoming) => (upcoming?.months || []).map((month) => ({
  month: month.month,
  label: month.label,
  total: month.totalValue,
  categories: [],
}));

export const buildMobileReportBootstrap = async (session, options = {}) => {
  const settings = getReportSettings();
  const selectedRange = resolveSelectedRange(settings, options);
  const rangePlan = getReportRangePlan(selectedRange.start, selectedRange.end);
  const budgetId = options.budgetId || await resolveBudgetId(session, settings);
  const flagFilter = options.flag === 'all' ? null : (options.flag || resolveFlagFilter(session));
  const effectiveFlagValue = options.flag === 'all' ? '' : (options.flag ?? resolveFlagFilter(session) ?? '');
  const accountId = options.accountId || null;
  const today = getTodayInTimezone(settings.timezone);
  const ytdStart = `${today.getFullYear() - 1}-01-01`;

  const [allTransactions, ytdTransactions, accounts, scheduled, storedBudgets] = await Promise.all([
    fetchTransactions(budgetId, rangePlan.superset.start, rangePlan.superset.end, flagFilter, accountId),
    fetchTransactions(budgetId, ytdStart, toDateString(today), flagFilter, accountId),
    fetchAccounts(budgetId).catch(() => []),
    fetchScheduledTransactions(budgetId).catch(() => []),
    getBudgets().catch(() => []),
  ]);
  const accountNamesById = new Map(accounts.map((account) => [account.id, account.name]));
  const selectedTransactions = allTransactions.filter((transaction) => (
    transaction.date >= rangePlan.selected.start && transaction.date <= rangePlan.selected.end
  ));
  const fixedMonthlyPreviousTransactions = allTransactions.filter((transaction) => (
    transaction.date >= rangePlan.fixedMonthlyPrevious.start && transaction.date <= rangePlan.fixedMonthlyPrevious.end
  ));
  const previousTransactions = allTransactions.filter((transaction) => (
    transaction.date >= rangePlan.previousSelected.start && transaction.date <= rangePlan.previousSelected.end
  ));

  const categories = aggregateByCategory(selectedTransactions);
  const previousCategories = aggregateByCategory(previousTransactions);
  const totalSpent = categories.reduce((sum, category) => sum + category.totalAmount, 0);
  const previousTotalSpent = previousCategories.reduce((sum, category) => sum + category.totalAmount, 0);
  const deltaPercent = previousTotalSpent > 0
    ? Math.round(((totalSpent - previousTotalSpent) / previousTotalSpent) * 100)
    : null;
  const topCategory = categories[0];
  const dayCount = getRangeDayCount(rangePlan.selected.start, rangePlan.selected.end);
  const dailyAverage = dayCount > 0 ? totalSpent / dayCount : 0;
  const todayStr = toDateString(today);
  const isYearToDate = options.datePreset === 'thisYear'
    || (rangePlan.selected.start === `${today.getFullYear()}-01-01` && rangePlan.selected.end === todayStr);
  const ytd = buildYtd(ytdTransactions, today);
  const comparison = isYearToDate
    ? buildYtdCumulativeComparison(ytdTransactions, today)
    : buildDailyCumulativeComparison(
      selectedTransactions,
      fixedMonthlyPreviousTransactions,
      rangePlan.selected.end,
    );

  const effectiveBudget = computeEffectiveBudget(storedBudgets, effectiveFlagValue);
  const proratedTargets = {};
  if (effectiveBudget.hasData) {
    for (const [catId, monthly] of Object.entries(effectiveBudget.categoryTargets)) {
      if (monthly > 0) {
        proratedTargets[catId] = prorateMonthlyTarget(monthly, rangePlan.selected.start, rangePlan.selected.end);
      }
    }
  }

  const categoryList = buildCategoryList(categories, previousCategories, totalSpent, proratedTargets);
  const upcoming = buildUpcomingPayments(scheduled, today, 12);

  // Shape the web builders expect. Only seven ReportData fields are read by
  // either of them, so this stays a projection rather than a full ReportData.
  const sharedReportData = {
    totalSpent,
    startDate: rangePlan.selected.start,
    endDate: rangePlan.selected.end,
    categories,
    transactions: selectedTransactions,
    currencySymbol: '₺',
    currencyCode: 'TRY',
    budgetOverview: null,
  };

  const builders = await loadSharedBuilders();
  let monthlyIntelligence = null;
  let reportBrief = null;

  if (builders) {
    try {
      monthlyIntelligence = builders.buildMonthlyIntelligence({
        reportData: sharedReportData,
        selectedTransactions,
        previousTransactions,
        historyTransactions: ytdTransactions,
        scheduledTransactions: expandScheduledTransactions(scheduled, today, 12),
        futurePaymentsByMonth: toFuturePaymentMonths(upcoming),
        accountSnapshots: accounts,
        referenceDate: today,
      });
    } catch (error) {
      console.error('[mobile-bootstrap] monthlyIntelligence failed:', error?.message || error);
    }

    try {
      reportBrief = builders.buildReportBrief({
        reportData: sharedReportData,
        normalizedTransactions: allTransactions,
        fixedWeeklyRange: {
          current: toRangeDates(rangePlan.fixedWeeklyCurrent),
          previous: toRangeDates(rangePlan.fixedWeeklyPrevious),
        },
        fixedMonthlyRange: {
          current: toRangeDates(rangePlan.fixedMonthlyCurrent),
          previous: toRangeDates(rangePlan.fixedMonthlyPrevious),
        },
      });
    } catch (error) {
      console.error('[mobile-bootstrap] reportBrief failed:', error?.message || error);
    }
  }

  return {
    session,
    schemaVersion: MOBILE_SCHEMA_VERSION,
    budgetId,
    periodLabel: `${formatDateLabel(rangePlan.selected.start)} - ${formatDateLabel(rangePlan.selected.end)}`,
    // Raw range, so the client can count days and caption a period without
    // re-parsing the localised label.
    rangeStart: rangePlan.selected.start,
    rangeEnd: rangePlan.selected.end,
    lastSyncedAtLabel: `Canlı YNAB verisi · ${new Intl.DateTimeFormat('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: settings.timezone || 'Europe/Istanbul',
    }).format(new Date())} itibarıyla`,
    metrics: [
      {
        label: 'Aylık harcama',
        value: formatMoney(totalSpent),
        numericValue: totalSpent,
        unit: 'currency',
        detail: deltaPercent === null
          ? 'Önceki dönem verisi yok'
          : `Önceki eş aralığa göre ${deltaPercent >= 0 ? '+' : ''}${deltaPercent}%`,
        tone: 'blue',
      },
      {
        label: 'Günlük ortalama',
        value: formatMoney(dailyAverage),
        numericValue: dailyAverage,
        unit: 'currency',
        detail: `${dayCount} günlük seçili aralık`,
        tone: 'green',
      },
      {
        label: 'İşlem',
        value: String(selectedTransactions.length),
        numericValue: selectedTransactions.length,
        unit: 'count',
        detail: topCategory ? `En büyük kategori: ${formatCategoryName(topCategory.categoryName)}` : 'Harcama işlemi bulunamadı',
        tone: 'amber',
      },
    ],
    comparison,
    weekdayRhythm: buildWeekdayRhythm(selectedTransactions),
    categories: categoryList,
    focusAreas: categories.slice(0, 3).map((category, index) => ({
      title: `${index + 1}. ${formatCategoryName(category.categoryName)}`,
      body: `${formatMoney(category.totalAmount)} harcama · ${category.transactions.length} işlem`,
    })),
    transactions: buildTransactionList(selectedTransactions, accountNamesById),
    ytd,
    movers: buildMovers(categories, previousCategories),
    upcoming,
    budgetRisk: buildBudgetRisk(categories, proratedTargets),
    personSplit: buildPersonSplit(selectedTransactions),
    flags: FAMILY_FLAGS,
    accounts,
    // v3
    budgetPace: buildBudgetPace(
      totalSpent,
      effectiveBudget,
      rangePlan.selected.start,
      rangePlan.selected.end,
      today,
    ),
    historicalMonthlyAverage: buildHistoricalMonthlyAverage(ytdTransactions, today),
    monthlyIntelligence,
    reportBrief,
  };
};
