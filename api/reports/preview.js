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

import { getUserByFlag, getReportSettings } from '../../server/reports/config.js';
import {
  fetchTransactions,
  fetchBudgetCategories,
  fetchBudgets,
  getWeekDateRange,
  getReportRangePlan,
  aggregateByCategory,
} from '../../server/reports/reportData.js';
import { generateGeminiSummary } from '../../server/reports/analyzer.js';
import { buildReportBrief } from '../../server/reports/reportBrief.js';
import { generateReportHTML } from '../../server/reports/htmlReportGenerator.js';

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

export default async function handler(req, res) {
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
    let budgetId = settings.budgetId;
    if (!budgetId) {
      const budgets = await fetchBudgets();
      if (!budgets?.length) {
        res.status(500).json({ error: 'No YNAB budgets found. Ensure YNAB_ACCESS_TOKEN is set.' });
        return;
      }
      budgetId = budgets[0].id;
    }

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
      currencySymbol: '₺',
      currencyCode: 'TRY',
    };

    const monthKey = rangePlan.selected.end.slice(0, 7);
    const budgetMonthCategories = await fetchBudgetCategories(budgetId, monthKey);
    const brief = buildReportBrief({
      reportData,
      allTransactions: allTx,
      rangePlan,
      budgetMonthCategories,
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
