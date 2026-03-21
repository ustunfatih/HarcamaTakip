/**
 * Preview endpoint for testing report PDF generation.
 * Returns the PDF directly in the browser.
 *
 * Usage:
 *   GET /api/reports/preview?flag=orange
 *   GET /api/reports/preview?flag=purple
 *   GET /api/reports/preview?flag=fatih
 *
 * Requires CRON_SECRET for authentication.
 */

import { getUserByFlag, getReportSettings } from '../../server/reports/config.js';
import { fetchTransactions, aggregateByCategory, getWeekDateRange, getComparisonRanges, fetchBudgets } from '../../server/reports/reportData.js';
import { compareCategories, generateRuleBasedInsights, generateGeminiSummary } from '../../server/reports/analyzer.js';
import { generateReportPDF } from '../../server/reports/pdfGenerator.jsx';

export const config = {
  maxDuration: 60,
};

export default async function handler(req, res) {
  // Auth check
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    res.status(401).json({ error: 'Unauthorized. Use: Authorization: Bearer <CRON_SECRET>' });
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

    const { weekStart, weekEnd } = getWeekDateRange();
    const comparisons = getComparisonRanges(weekStart, weekEnd);

    // Fetch all transactions for this user
    const allRanges = [
      { start: weekStart, end: weekEnd },
      comparisons.prevWeek,
      comparisons.monthToDate,
      comparisons.prevMonthToDate,
      comparisons.ytd,
      comparisons.prevYtd,
    ];

    const supersetStart = allRanges.reduce((min, r) => r.start < min ? r.start : min, allRanges[0].start);
    const supersetEnd = allRanges.reduce((max, r) => r.end > max ? r.end : max, allRanges[0].end);

    const allTx = await fetchTransactions(budgetId, supersetStart, supersetEnd, user.flag);

    const filterByRange = (tx, start, end) => tx.filter(t => t.date >= start && t.date <= end);

    const currentCats = aggregateByCategory(filterByRange(allTx, weekStart, weekEnd));
    const prevWeekCats = aggregateByCategory(filterByRange(allTx, comparisons.prevWeek.start, comparisons.prevWeek.end));
    const monthCats = aggregateByCategory(filterByRange(allTx, comparisons.monthToDate.start, comparisons.monthToDate.end));
    const prevMonthCats = aggregateByCategory(filterByRange(allTx, comparisons.prevMonthToDate.start, comparisons.prevMonthToDate.end));
    const ytdCats = aggregateByCategory(filterByRange(allTx, comparisons.ytd.start, comparisons.ytd.end));
    const prevYtdCats = aggregateByCategory(filterByRange(allTx, comparisons.prevYtd.start, comparisons.prevYtd.end));

    const totalSpent = currentCats.reduce((s, c) => s + c.totalAmount, 0);
    const reportData = {
      totalSpent,
      startDate: weekStart,
      endDate: weekEnd,
      categories: currentCats,
      transactions: filterByRange(allTx, weekStart, weekEnd),
      currencySymbol: '₺',
      currencyCode: 'TRY',
    };

    const weekComparison = compareCategories(currentCats, prevWeekCats);
    const monthComparison = compareCategories(monthCats, prevMonthCats);
    const ytdComparison = compareCategories(ytdCats, prevYtdCats);

    const insights = generateRuleBasedInsights(reportData, weekComparison, monthComparison, ytdComparison);
    const geminiSummary = await generateGeminiSummary(reportData, insights);

    const pdfBuffer = await generateReportPDF({
      reportData,
      userName: user.name,
      weekComparison,
      monthComparison,
      ytdComparison,
      insights,
      geminiSummary,
    });

    const fileName = `rapor-${user.name.toLowerCase()}-${weekStart}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (error) {
    console.error(`[Preview] Error generating preview for ${user.name}:`, error);
    res.status(500).json({ error: error.message });
  }
}
