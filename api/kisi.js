/**
 * Personal page endpoint — GET renders a live single-person view from a
 * secret token (/kisi/:token, rewritten to /api/kisi?token=:token). POST
 * handles the missing-payee "Bunlar neydi?" form submissions from that page.
 */
import { loadFamilySettings } from '../server/familySettings.js';
import { getUserByFlag, getReportSettings } from '../server/reports/config.js';
import {
  fetchTransactions,
  fetchBudgets,
  getBudgetCurrency,
  fetchTransactionById,
  updateTransactionPayee,
  matchesTransactionFlag,
  aggregateByCategory,
} from '../server/reports/reportData.js';
import { statementWindow, daysUntilCutoff, previousStatementCycleToDate } from '../server/reports/statementWindow.js';
import { filterMissingPayee } from '../server/reports/missingPayee.js';
import { generatePersonalPageHTML } from '../server/reports/personalPage.js';

export const config = {
  maxDuration: 60,
};

const MAX_BODY_BYTES = 8 * 1024;
const MONTH_NAMES_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const formatDayMonth = (isoDate) => {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${d} ${MONTH_NAMES_TR[m - 1]}`;
};

const monthToDateRange = (today) => ({
  start: toISO(new Date(today.getFullYear(), today.getMonth(), 1)),
  end: toISO(today),
});

const previousMonthToDate = (today) => {
  const daysInPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
  const day = Math.min(today.getDate(), daysInPrevMonth);
  return {
    start: toISO(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
    end: toISO(new Date(today.getFullYear(), today.getMonth() - 1, day)),
  };
};

const findFlagForToken = (personalTokens, token) => {
  for (const [flag, value] of Object.entries(personalTokens || {})) {
    if (value === token) return flag;
  }
  return null;
};

const sendNotFound = (res) => {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('Not found');
};

const resolveBudget = async () => {
  const reportSettings = getReportSettings();
  const budgets = await fetchBudgets();
  return reportSettings.budgetId
    ? budgets.find((budget) => budget.id === reportSettings.budgetId) || null
    : budgets?.[0] || null;
};

const readRawBody = async (req) => {
  if (typeof req.body === 'string') return req.body;
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return await new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
};

const handleGet = async (req, res, token) => {
  const settings = await loadFamilySettings();
  const flag = token ? findFlagForToken(settings.personalTokens, token) : null;
  const user = flag ? getUserByFlag(flag) : null;
  if (!user) {
    sendNotFound(res);
    return;
  }

  const today = new Date();
  const statementDay = settings.statementDays?.[flag];
  const range = statementDay ? statementWindow(statementDay, today) : monthToDateRange(today);
  const prevRange = statementDay ? previousStatementCycleToDate(statementDay, today) : previousMonthToDate(today);
  const countdown = statementDay ? daysUntilCutoff(statementDay, today) : null;

  const budget = await resolveBudget();
  if (!budget) {
    res.statusCode = 500;
    res.end('YNAB budget not found');
    return;
  }
  const budgetId = budget.id;
  const currency = getBudgetCurrency(budget);

  const supersetStart = range.start < prevRange.start ? range.start : prevRange.start;
  const supersetEnd = range.end > prevRange.end ? range.end : prevRange.end;
  const allTx = await fetchTransactions(budgetId, supersetStart, supersetEnd, flag);
  const currentTx = allTx.filter((t) => t.date >= range.start && t.date <= range.end);
  const prevTx = allTx.filter((t) => t.date >= prevRange.start && t.date <= prevRange.end);

  const sumExpense = (transactions) => transactions
    .filter((t) => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount) / 1000, 0);

  const periodLabel = statementDay
    ? `${formatDayMonth(range.start)} – ${formatDayMonth(range.end)} ekstre dönemi`
    : `${MONTH_NAMES_TR[today.getMonth()]} ayı`;

  const html = generatePersonalPageHTML({
    user,
    token,
    periodLabel,
    totalSpent: sumExpense(currentTx),
    previousTotal: sumExpense(prevTx),
    countdown,
    categories: aggregateByCategory(currentTx).slice(0, 4),
    transactions: [...currentTx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10),
    missingPayeeTransactions: filterMissingPayee(currentTx),
    currencySymbol: currency.currencySymbol,
  });

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(html);
};

const handlePost = async (req, res, token) => {
  const settings = await loadFamilySettings();
  const flag = token ? findFlagForToken(settings.personalTokens, token) : null;
  const user = flag ? getUserByFlag(flag) : null;
  if (!user) {
    sendNotFound(res);
    return;
  }

  let body;
  try {
    const raw = await readRawBody(req);
    body = Object.fromEntries(new URLSearchParams(raw).entries());
  } catch (error) {
    res.statusCode = 400;
    res.end('Bad request');
    return;
  }

  const transactionId = body.transactionId;
  const payeeName = (body.payeeName || '').trim();
  if (!transactionId || !payeeName) {
    res.statusCode = 400;
    res.end('Missing fields');
    return;
  }

  const budget = await resolveBudget();
  if (!budget) {
    res.statusCode = 500;
    res.end('YNAB budget not found');
    return;
  }
  const budgetId = budget.id;

  // Never trust the transaction ID alone — verify it actually belongs to this person's flag.
  const transaction = await fetchTransactionById(budgetId, transactionId);
  if (!transaction || !matchesTransactionFlag(transaction, flag)) {
    sendNotFound(res);
    return;
  }

  await updateTransactionPayee(budgetId, transactionId, payeeName);

  res.statusCode = 303;
  res.setHeader('Location', `/kisi/${encodeURIComponent(token)}`);
  res.end();
};

export default async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');

  try {
    if (req.method === 'GET') {
      await handleGet(req, res, token);
      return;
    }
    if (req.method === 'POST') {
      await handlePost(req, res, token);
      return;
    }
    res.statusCode = 405;
    res.setHeader('Allow', 'GET,POST');
    res.end('Method not allowed');
  } catch (error) {
    console.error('[kisi] Error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Internal server error' }));
  }
}
