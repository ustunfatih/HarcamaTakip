/**
 * Vercel Cron endpoint for weekly report generation.
 *
 * Triggered every Monday at 8:00 AM UTC (11:00 AM Turkey time).
 * Generates HTML reports for each user and delivers via iMessage/email.
 *
 * Manual trigger (for testing):
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/reports/weekly
 */

import { getEnabledUsers, getReportSettings } from '../../server/reports/config.js';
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
import { deliverReport } from '../../server/reports/deliveryService.js';

export const config = {
  maxDuration: 60,
};

const buildReportData = (transactions, startDate, endDate) => {
  const categories = aggregateByCategory(transactions);
  const totalSpent = categories.reduce((sum, category) => sum + category.totalAmount, 0);

  return {
    totalSpent,
    startDate,
    endDate,
    categories,
    transactions,
    currencySymbol: '₺',
    currencyCode: 'TRY',
  };
};

export default async function handler(req, res) {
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

    const selectedRange = getWeekDateRange();
    const rangePlan = getReportRangePlan(selectedRange.weekStart, selectedRange.weekEnd);
    const monthKey = rangePlan.selected.end.slice(0, 7) + '-01';
    const budgetMonthCategories = await fetchBudgetCategories(budgetId, monthKey);

    console.log(`[Reports] Generating weekly reports for ${selectedRange.weekStart} — ${selectedRange.weekEnd}`);
    console.log(`[Reports] ${users.length} users to process`);

    for (const user of users) {
      try {
        console.log(`[Reports] Processing ${user.name} (flag: ${user.flag})...`);

        const allTx = await fetchTransactions(budgetId, rangePlan.superset.start, rangePlan.superset.end, user.flag);
        const currentTx = allTx.filter(t => t.date >= rangePlan.selected.start && t.date <= rangePlan.selected.end);
        const reportData = buildReportData(currentTx, rangePlan.selected.start, rangePlan.selected.end);

        const brief = buildReportBrief({
          reportData,
          allTransactions: allTx,
          rangePlan,
          budgetMonthCategories,
        });

        const geminiSummary = await generateGeminiSummary(reportData, brief, { timeoutMs: 4000 });
        brief.aiSummary = {
          status: geminiSummary ? 'ready' : 'pending',
          text: geminiSummary || 'Yorum hazırlanıyor.',
        };

        const htmlString = generateReportHTML({
          reportData,
          userName: user.name,
          brief,
        });

        console.log(`[Reports] HTML report generated for ${user.name}: ${htmlString.length} chars`);

        const deliveryResult = await deliverReport(user, htmlString, reportData, brief);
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
      weekRange: `${selectedRange.weekStart} — ${selectedRange.weekEnd}`,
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

