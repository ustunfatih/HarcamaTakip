/**
 * Vercel Cron endpoint for the yearly family report (Phase 4).
 *
 * Triggered Jan 1 at 09:00 UTC (12:00 Turkey time). Generates one shared
 * HTML page covering the previous year and delivers the link to every
 * enabled user via the existing iMessage/email pipeline.
 *
 * Manual trigger (for testing):
 *   curl -H "Authorization: Bearer $CRON_SECRET" ".../api/reports/yearly?year=2026&preview=1"
 *   curl -H "Authorization: Bearer $CRON_SECRET" ".../api/reports/yearly?year=2026&preview=1&ai=1"
 */
import { getEnabledUsers, getReportSettings } from '../../server/reports/config.js';
import { fetchTransactions, fetchBudgets, getBudgetCurrency } from '../../server/reports/reportData.js';
import { buildYearlyStats } from '../../server/reports/yearlyStats.js';
import { generateYearlyReportHTML } from '../../server/reports/yearlyHtml.js';
import { generateYearlyPersonBlurb } from '../../server/reports/analyzer.js';
import { deliverReport } from '../../server/reports/deliveryService.js';

export const config = {
  maxDuration: 60,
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

  const url = new URL(req.url, `http://${req.headers.host}`);
  const now = new Date();
  const year = Number(url.searchParams.get('year')) || now.getFullYear() - 1;
  const preview = url.searchParams.get('preview') === '1';
  const withAi = url.searchParams.get('ai') === '1';

  try {
    const users = getEnabledUsers();
    const settings = getReportSettings();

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

    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    // ponytail: one fetch per flag (mirrors weekly.js's per-user pattern) — a full
    // year in a single since_date fetch. Switch to quarterly fetches if this ever
    // times out or the payload gets too large (see plan's "open items" note).
    const transactionsByFlag = {};
    for (const user of users) {
      transactionsByFlag[user.flag] = await fetchTransactions(budgetId, startDate, endDate, user.flag);
    }

    const stats = buildYearlyStats({ transactionsByFlag, users, year });

    const aiBlurbs = {};
    if (withAi) {
      for (const user of users) {
        aiBlurbs[user.flag] = await generateYearlyPersonBlurb(user.name, stats.perPerson[user.flag], {
          timeoutMs: 8000,
          currencySymbol: currency.currencySymbol,
        });
      }
    }

    const htmlString = generateYearlyReportHTML({ stats, users, aiBlurbs, currencySymbol: currency.currencySymbol });

    if (preview) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(200).send(htmlString);
      return;
    }

    // Shared surrogate reportData just for deliverReport's summary text — this is
    // one page for the whole family, not a per-person report.
    const reportDataSurrogate = {
      startDate,
      endDate,
      totalSpent: stats.family.totalSpent,
      categories: [],
      currencySymbol: currency.currencySymbol,
      currencyCode: currency.currencyCode,
    };

    const results = [];
    for (const user of users) {
      results.push(await deliverReport(user, htmlString, reportDataSurrogate));
    }

    res.status(200).json({
      status: 'completed',
      year,
      usersProcessed: results.length,
      successful: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
      results,
    });
  } catch (error) {
    console.error('[Reports] Fatal error in yearly report generation:', error);
    res.status(500).json({ status: 'error', error: error.message });
  }
}
