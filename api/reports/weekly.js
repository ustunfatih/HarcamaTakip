/**
 * Vercel Cron endpoint for weekly report generation.
 *
 * Triggered every Monday at 8:00 AM UTC (11:00 AM Turkey time).
 * Generates PDF reports for each user and delivers via iMessage/email.
 *
 * Manual trigger (for testing):
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/reports/weekly
 */

import { getEnabledUsers, getReportSettings } from '../../server/reports/config.js';
import { buildUserReport, getWeekDateRange, getComparisonRanges, fetchTransactions, aggregateByCategory, fetchBudgets } from '../../server/reports/reportData.js';
import { compareCategories, generateRuleBasedInsights, generateGeminiSummary } from '../../server/reports/analyzer.js';
import { generateReportHTML } from '../../server/reports/htmlReportGenerator.js';
import { deliverReport } from '../../server/reports/deliveryService.js';

export const config = {
  maxDuration: 60, // Maximum allowed on Vercel free tier
};

export default async function handler(req, res) {
  // Verify cron secret (Vercel sends this header for cron jobs)
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;

  if (cronSecret) {
    const isVercelCron = req.headers['x-vercel-cron'] === '1';
    const isManualTrigger = authHeader === `Bearer ${cronSecret}`;

    if (!isVercelCron && !isManualTrigger) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
  }

  const startTime = Date.now();
  const results = [];

  try {
    const users = getEnabledUsers();
    const settings = getReportSettings();

    let budgetId = settings.budgetId;
    if (!budgetId) {
      const budgets = await fetchBudgets();
      if (!budgets?.length) {
        res.status(500).json({ error: 'No YNAB budgets found. Ensure YNAB_ACCESS_TOKEN is set.' });
        return;
      }
      budgetId = budgets[0].id;
    }

    // Compute date ranges
    const { weekStart, weekEnd } = getWeekDateRange();
    const comparisons = getComparisonRanges(weekStart, weekEnd);

    console.log(`[Reports] Generating weekly reports for ${weekStart} — ${weekEnd}`);
    console.log(`[Reports] ${users.length} users to process`);

    // Fetch all transactions once for the superset date range (optimization)
    // We need: current week, previous week, month-to-date, prev month-to-date, YTD, prev YTD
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

    // Process each user sequentially (to stay within timeout)
    for (const user of users) {
      try {
        console.log(`[Reports] Processing ${user.name} (flag: ${user.flag})...`);

        // Fetch all transactions for this user's flag across the superset range
        const allTx = await fetchTransactions(budgetId, supersetStart, supersetEnd, user.flag);

        // Filter into specific periods
        const filterByRange = (tx, start, end) => tx.filter(t => t.date >= start && t.date <= end);

        const currentWeekTx = filterByRange(allTx, weekStart, weekEnd);
        const prevWeekTx = filterByRange(allTx, comparisons.prevWeek.start, comparisons.prevWeek.end);
        const monthToDateTx = filterByRange(allTx, comparisons.monthToDate.start, comparisons.monthToDate.end);
        const prevMonthTx = filterByRange(allTx, comparisons.prevMonthToDate.start, comparisons.prevMonthToDate.end);
        const ytdTx = filterByRange(allTx, comparisons.ytd.start, comparisons.ytd.end);
        const prevYtdTx = filterByRange(allTx, comparisons.prevYtd.start, comparisons.prevYtd.end);

        // Aggregate categories for each period
        const currentCats = aggregateByCategory(currentWeekTx);
        const prevWeekCats = aggregateByCategory(prevWeekTx);
        const monthCats = aggregateByCategory(monthToDateTx);
        const prevMonthCats = aggregateByCategory(prevMonthTx);
        const ytdCats = aggregateByCategory(ytdTx);
        const prevYtdCats = aggregateByCategory(prevYtdTx);

        // Build report data
        const totalSpent = currentCats.reduce((s, c) => s + c.totalAmount, 0);
        const reportData = {
          totalSpent,
          startDate: weekStart,
          endDate: weekEnd,
          categories: currentCats,
          transactions: currentWeekTx,
          currencySymbol: '₺',
          currencyCode: 'TRY',
        };

        // Compute comparisons
        const weekComparison = compareCategories(currentCats, prevWeekCats);
        const monthComparison = compareCategories(monthCats, prevMonthCats);
        const ytdComparison = compareCategories(ytdCats, prevYtdCats);

        // Generate insights
        const insights = generateRuleBasedInsights(reportData, weekComparison, monthComparison, ytdComparison);

        // Gemini AI summary (best-effort, non-blocking timeout)
        const geminiSummary = await generateGeminiSummary(reportData, insights);

        // Generate HTML report
        const htmlString = generateReportHTML({
          reportData,
          userName: user.name,
          weekComparison,
          monthComparison,
          ytdComparison,
          insights,
          geminiSummary,
        });

        console.log(`[Reports] HTML report generated for ${user.name}: ${htmlString.length} chars`);

        // Deliver
        const deliveryResult = await deliverReport(user, htmlString, reportData);
        results.push(deliveryResult);
      } catch (error) {
        console.error(`[Reports] Failed to process ${user.name}:`, error);
        results.push({
          user: user.name,
          method: null,
          success: false,
          error: error.message,
        });
      }
    }

    const duration = Date.now() - startTime;
    const summary = {
      status: 'completed',
      weekRange: `${weekStart} — ${weekEnd}`,
      usersProcessed: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      durationMs: duration,
      results,
    };

    console.log(`[Reports] Weekly report generation complete:`, JSON.stringify(summary, null, 2));
    res.status(200).json(summary);
  } catch (error) {
    console.error('[Reports] Fatal error in weekly report generation:', error);
    res.status(500).json({
      status: 'error',
      error: error.message,
      results,
      durationMs: Date.now() - startTime,
    });
  }
}
