/**
 * Preview endpoint for testing report generation.
 * Returns the HTML report directly in the browser.
 *
 * Usage:
 *   GET /api/reports/preview?flag=orange
 *   GET /api/reports/preview?flag=purple
 *   GET /api/reports/preview?flag=fatih
 *   GET /api/reports/preview?flag=orange&startDate=2026-04-01&endDate=2026-04-30
 *
 * Requires CRON_SECRET for authentication.
 */

import { getUserByFlag, getReportSettings } from './config.js';
import crypto from 'node:crypto';
import {
  fetchTransactions,
  fetchBudgetCategories,
  fetchBudgets,
  getBudgetCurrency,
  getWeekDateRange,
  getReportRangePlan,
  getComparisonRanges,
  aggregateByCategory,
} from './reportData.js';
import { generateGeminiSummary, buildYearToDateComparison } from './analyzer.js';
import { buildReportBrief } from './reportBrief.js';
import { generateReportHTML } from './htmlReportGenerator.js';

/**
 * Fetch and compute the year-to-date comparison for the YTD card.
 * Best-effort: on any failure (or missing budgetId), the YTD card is simply omitted.
 */
const fetchYtdComparison = async (budgetId, flag, selectedRange) => {
  try {
    const { ytd, prevYtd } = getComparisonRanges(selectedRange.start, selectedRange.end);
    const [currentYearTx, previousYearTx] = await Promise.all([
      fetchTransactions(budgetId, ytd.start, ytd.end, flag),
      fetchTransactions(budgetId, prevYtd.start, prevYtd.end, flag),
    ]);
    const referenceDate = new Date(`${selectedRange.end}T00:00:00`);
    return buildYearToDateComparison(currentYearTx, previousYearTx, referenceDate);
  } catch (err) {
    console.warn('[Preview] YTD comparison failed (non-critical):', err.message);
    return null;
  }
};

export const config = {
  maxDuration: 60,
};

const getSelectedRange = (url) => {
  const startDate = url.searchParams.get('startDate');
  const endDate = url.searchParams.get('endDate');

  if (startDate && endDate) {
    return { start: startDate, end: endDate };
  }

  return getWeekDateRange();
};

const hasPreviewSecret = (req) => {
  const expected = process.env.CRON_SECRET;
  const authorization = req.headers?.authorization || req.headers?.Authorization || '';
  const provided = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!expected || !provided) return false;
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!process.env.CRON_SECRET) {
    res.status(503).json({ error: 'Preview is disabled until CRON_SECRET is configured.' });
    return;
  }
  if (!hasPreviewSecret(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const flag = url.searchParams.get('flag');

  if (!flag) {
    res.status(400).json({
      error: 'Missing ?flag= parameter',
      usage: '/api/reports/preview?flag=orange',
      availableFlags: ['orange', 'purple', 'fatih'],
    });
    return;
  }

  const user = getUserByFlag(flag);
  if (!user) {
    res.status(404).json({ error: `No user found for flag: ${flag}` });
    return;
  }

  const settings = getReportSettings();
  const selectedRange = getSelectedRange(url);

  try {
    const budgets = await fetchBudgets();
    const selectedBudget = settings.budgetId
      ? budgets.find((budget) => budget.id === settings.budgetId)
      : budgets[0];
    if (!selectedBudget) {
      res.status(500).json({ error: settings.budgetId ? 'Configured YNAB budget was not found.' : 'No YNAB budgets found. Ensure YNAB_ACCESS_TOKEN is set.' });
      return;
    }
    const budgetId = selectedBudget.id;
    const currency = getBudgetCurrency(selectedBudget);

    const rangePlan = getReportRangePlan(selectedRange.start, selectedRange.end);
    const allTx = await fetchTransactions(budgetId, rangePlan.superset.start, rangePlan.superset.end, user.flag);
    const currentTx = allTx.filter(t => t.date >= rangePlan.selected.start && t.date <= rangePlan.selected.end);
    const categories = aggregateByCategory(currentTx);

    const reportData = {
      totalSpent: categories.reduce((sum, category) => sum + category.totalAmount, 0),
      startDate: rangePlan.selected.start,
      endDate: rangePlan.selected.end,
      categories,
      transactions: currentTx,
      currencySymbol: currency.currencySymbol,
      currencyCode: currency.currencyCode,
    };

    const monthKey = rangePlan.selected.end.slice(0, 7);
    const budgetMonthCategories = await fetchBudgetCategories(budgetId, monthKey);
    const ytdComparison = await fetchYtdComparison(budgetId, user.flag, rangePlan.selected);
    const brief = buildReportBrief({
      reportData,
      allTransactions: allTx,
      rangePlan,
      budgetMonthCategories,
      ytdComparison,
    });

    const geminiSummary = await generateGeminiSummary(reportData, brief, { timeoutMs: 2500 });
    brief.aiSummary = {
      status: geminiSummary ? 'ready' : 'pending',
      text: geminiSummary || 'Yorum hazırlanıyor.',
    };

    const htmlString = generateReportHTML({
      reportData,
      userName: user.name,
      brief,
    });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(htmlString);
  } catch (error) {
    console.error(`[Preview] Error generating preview for ${user.name}:`, error);
    res.status(500).json({ error: error.message });
  }
}
