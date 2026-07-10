import { getReportSettings } from './reports/config.js';
import {
  aggregatePayees,
  aggregateByCategory,
  fetchBudgets,
  fetchTransactions,
  getReportRangePlan,
} from './reports/reportData.js';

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

export const buildMobileReportBootstrap = async (session, options = {}) => {
  const settings = getReportSettings();
  const selectedRange = resolveSelectedRange(settings, options);
  const rangePlan = getReportRangePlan(selectedRange.start, selectedRange.end);
  const budgetId = options.budgetId || await resolveBudgetId(session, settings);
  const flagFilter = options.flag === 'all' ? null : (options.flag || resolveFlagFilter(session));
  const allTransactions = await fetchTransactions(
    budgetId,
    rangePlan.superset.start,
    rangePlan.superset.end,
    flagFilter,
    options.accountId || null,
  );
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
  const categoryBreakdown = categories.slice(0, 6).map((category) => {
    const share = totalSpent > 0 ? Math.round((category.totalAmount / totalSpent) * 100) : 0;

    return {
      id: category.categoryId,
      name: formatCategoryName(category.categoryName),
      amount: formatMoney(category.totalAmount),
      amountValue: category.totalAmount,
      transactionCount: category.transactions.length,
      shareLabel: `%${share}`,
      payees: aggregatePayees(category.transactions).slice(0, 8).map((payee) => ({
        name: payee.name,
        amount: formatMoney(payee.total),
        amountValue: payee.total,
      })),
    };
  });

  return {
    session,
    periodLabel: `${formatDateLabel(rangePlan.selected.start)} - ${formatDateLabel(rangePlan.selected.end)}`,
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
    comparison: buildDailyCumulativeComparison(
      selectedTransactions,
      fixedMonthlyPreviousTransactions,
      rangePlan.selected.end,
    ),
    weekdayRhythm: buildWeekdayRhythm(selectedTransactions),
    categories: categoryBreakdown,
    focusAreas: categories.slice(0, 3).map((category, index) => ({
      title: `${index + 1}. ${formatCategoryName(category.categoryName)}`,
      body: `${formatMoney(category.totalAmount)} harcama · ${category.transactions.length} işlem`,
    })),
  };
};
