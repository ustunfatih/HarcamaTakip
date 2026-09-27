/**
 * Pure aggregation over a year of transactions, per person + family-wide.
 * Input: { transactionsByFlag: { [flag]: YNABTransaction[] }, users: [{flag,name}], year }.
 * No I/O — safe to unit test with synthetic fixtures.
 */
import {
  classifyTransaction,
  getCategoryComparisonKey,
  normalizeReportTransactions,
  payeeIdentityKey,
} from '../../utils/transactionSemantics.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const toAmount = (milliunits) => Math.abs(milliunits) / 1000;
const monthKey = (dateStr) => dateStr.slice(0, 7); // YYYY-MM

const computePayeeTotals = (expenses) => {
  const map = {};
  for (const t of expenses) {
    const name = t.payee_name || 'Bilinmeyen';
    const identity = payeeIdentityKey(t);
    if (!map[identity]) map[identity] = { name, totalAmount: 0, visits: 0 };
    map[identity].totalAmount += toAmount(t.amount);
    map[identity].visits += 1;
  }
  return map;
};

const computeCategoryTotals = (expenses) => {
  const map = new Map();
  for (const t of expenses) {
    const cat = t.category_name || 'Kategorisiz';
    const identity = getCategoryComparisonKey(t.category_id, cat);
    const current = map.get(identity) || { label: cat, amount: 0 };
    current.amount += toAmount(t.amount);
    map.set(identity, current);
  }
  return {
    totals: Object.fromEntries(Array.from(map, ([identity, value]) => [identity, value.amount])),
    labels: Object.fromEntries(Array.from(map, ([identity, value]) => [identity, value.label])),
  };
};

const computeMonthlyTotals = (expenses) => {
  const map = {};
  for (const t of expenses) {
    const key = monthKey(t.date);
    map[key] = (map[key] || 0) + toAmount(t.amount);
  }
  return map;
};

/** Longest run of consecutive calendar days with zero spending, between two transaction dates. */
const computeLongestNoSpendStreak = (expenses) => {
  const dates = Array.from(new Set(expenses.map((t) => t.date))).sort();
  if (dates.length < 2) return 0;
  let longest = 0;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const gapDays = Math.round((curr.getTime() - prev.getTime()) / MS_PER_DAY) - 1;
    if (gapDays > longest) longest = gapDays;
  }
  return longest;
};

const computeBusiestDay = (expenses) => {
  const counts = {};
  for (const t of expenses) counts[t.date] = (counts[t.date] || 0) + 1;
  let best = null;
  for (const [date, count] of Object.entries(counts)) {
    if (!best || count > best.count) best = { date, count };
  }
  return best;
};

const computeLargestTransaction = (expenses) => {
  if (!expenses.length) return null;
  const largest = expenses.reduce((max, t) => (Math.abs(t.amount) > Math.abs(max.amount) ? t : max), expenses[0]);
  return { date: largest.date, payeeName: largest.payee_name || 'Bilinmeyen', amount: toAmount(largest.amount) };
};

const buildPersonStats = (transactions) => {
  const expenses = normalizeReportTransactions(transactions)
    .filter((t) => classifyTransaction(t) === 'expense');
  const totalSpent = expenses.reduce((sum, t) => sum + toAmount(t.amount), 0);
  const monthlyTotals = computeMonthlyTotals(expenses);
  const monthlyEntries = Object.entries(monthlyTotals).sort((a, b) => b[1] - a[1]);
  const payeeTotals = computePayeeTotals(expenses);
  const categorySummary = computeCategoryTotals(expenses);

  return {
    totalSpent,
    monthlyTotals,
    mostExpensiveMonth: monthlyEntries[0] ? { month: monthlyEntries[0][0], amount: monthlyEntries[0][1] } : null,
    categoryTotals: categorySummary.totals,
    categoryLabels: categorySummary.labels,
    payeeTotals,
    topPayees: Object.values(payeeTotals).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 5),
    largestTransaction: computeLargestTransaction(expenses),
    busiestDay: computeBusiestDay(expenses),
    distinctPayeeCount: Object.keys(payeeTotals).length,
    longestNoSpendStreak: computeLongestNoSpendStreak(expenses),
  };
};

/** The category whose share of this person's spending most exceeds the family-average share. */
const computeSignatureCategory = (personCategoryTotals, personCategoryLabels, personTotal, familyCategoryTotals, familyTotal) => {
  if (personTotal <= 0 || familyTotal <= 0) return null;
  let best = null;
  for (const [category, amount] of Object.entries(personCategoryTotals)) {
    const personShare = amount / personTotal;
    const familyShare = (familyCategoryTotals[category] || 0) / familyTotal;
    const delta = personShare - familyShare;
    if (!best || delta > best.delta) {
      best = { category: personCategoryLabels[category] || category, delta, personShare, familyShare };
    }
  }
  return best;
};

/** Payee that every tracked person spent at at least once, ranked by combined total. */
const computeCommonFavorite = (perPersonStats) => {
  const statsList = Object.values(perPersonStats);
  if (statsList.length < 2) return null;

  const [first, ...rest] = statsList.map((s) => s.payeeTotals);
  const shared = Object.keys(first).filter((identity) => rest.every((map) => identity in map));
  if (shared.length === 0) return null;

  const ranked = shared
    .map((identity) => ({
      name: first[identity].name,
      totalAmount: statsList.reduce((sum, s) => sum + (s.payeeTotals[identity]?.totalAmount || 0), 0),
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  return ranked[0];
};

export const buildYearlyStats = ({ transactionsByFlag, users, year }) => {
  const perPerson = {};
  for (const user of users) {
    perPerson[user.flag] = { name: user.name, ...buildPersonStats(transactionsByFlag[user.flag] || []) };
  }

  const familyCategoryTotals = {};
  const familyMonthlyTotals = {};
  let familyTotal = 0;
  for (const stats of Object.values(perPerson)) {
    familyTotal += stats.totalSpent;
    for (const [identity, amount] of Object.entries(stats.categoryTotals)) {
      familyCategoryTotals[identity] = (familyCategoryTotals[identity] || 0) + amount;
    }
    for (const [month, amount] of Object.entries(stats.monthlyTotals)) {
      familyMonthlyTotals[month] = (familyMonthlyTotals[month] || 0) + amount;
    }
  }

  for (const stats of Object.values(perPerson)) {
    stats.signatureCategory = computeSignatureCategory(
      stats.categoryTotals,
      stats.categoryLabels,
      stats.totalSpent,
      familyCategoryTotals,
      familyTotal,
    );
    stats.shareOfFamily = familyTotal > 0 ? stats.totalSpent / familyTotal : 0;
    delete stats.categoryLabels;
  }

  const peakMonthEntry = Object.entries(familyMonthlyTotals).sort((a, b) => b[1] - a[1])[0] || null;

  return {
    year,
    perPerson,
    family: {
      totalSpent: familyTotal,
      totalByMonth: familyMonthlyTotals,
      peakMonth: peakMonthEntry ? { month: peakMonthEntry[0], amount: peakMonthEntry[1] } : null,
      commonFavorite: computeCommonFavorite(perPerson),
    },
  };
};
