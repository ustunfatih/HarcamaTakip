import type { ExpandedScheduledTransaction, LabSpendComparison } from '../../types';
import { advanceScheduledDate, parseCalendarDateKey } from '../../utils/scheduledDate.js';
import { searchKey } from '../../utils/searchKey';

export function spendBridge(comparison: LabSpendComparison) {
  const previous = comparison.categories.reduce((total, row) => total + row.previous, 0);
  const current = comparison.categories.reduce((total, row) => total + row.current, 0);
  const movers = comparison.categories
    .filter((row) => row.current !== row.previous)
    .sort((left, right) => Math.abs(right.current - right.previous) - Math.abs(left.current - left.previous));
  const named = movers.slice(0, 3);
  const remainder = movers.slice(named.length);

  if (remainder.length) {
    named.push({
      id: 'other',
      label: 'Diğer değişimler',
      previous: remainder.reduce((total, row) => total + row.previous, 0),
      current: remainder.reduce((total, row) => total + row.current, 0),
    });
  }

  let level = previous;
  const movements = named.map((row) => {
    const delta = row.current - row.previous;
    const from = level;
    level += delta;
    return { ...row, delta, from, to: level };
  });
  return { current, previous, delta: current - previous, movements };
}

interface InstallmentPlan {
  id: string;
  label: string;
  months: Record<string, number>;
  endDate: string | null;
}

const installmentNumber = /\btaksit\s*[:#-]?\s*(\d+)\s*\/\s*(\d+)\b|\b(\d+)\s*\/\s*(\d+)\.?\s*taksit\b/;
const installmentLabel = /\b(?:son\s+)?taksit(?:i|ler|leri)?\b/;

function readInstallment(memo: string | null) {
  const folded = searchKey(memo);
  if (!installmentLabel.test(folded)) return null;
  const count = installmentNumber.exec(folded);
  const part = count ? Number(count[1] ?? count[3]) : 0;
  const total = count ? Number(count[2] ?? count[4]) : 0;
  const label = folded.replace(installmentNumber, '').replace(installmentLabel, '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  return {
    key: label.replace(/\s+/g, ' '),
    final: /\bson taksit\b/.test(folded) || (total > 1 && part === total),
  };
}

/** A recurring template extends through the horizon. Only a dated one-off can supply a final marker. */
export function installmentFinishMap(rows: ExpandedScheduledTransaction[], today: string) {
  if (!parseCalendarDateKey(today)) return { months: [], plans: [], totals: {} };
  const first = today.slice(0, 7) + '-01';
  const months = [first];
  for (let i = 1; i < 6; i++) {
    months.push(advanceScheduledDate(months[i - 1], 'monthly', 1) || months[i - 1]);
  }
  const monthKeys = months.map((month) => month.slice(0, 7));
  const grouped = new Map<string, { plan: InstallmentPlan; closing: Set<string>; latest: string }>();
  const seen = new Set<string>();

  for (const row of rows) {
    if (seen.has(row.id) || row.amount >= 0 || !Number.isFinite(row.amount) ||
        row.date < today || !parseCalendarDateKey(row.date)) continue;
    seen.add(row.id);
    const terms = readInstallment(row.memo);
    if (!terms) continue;
    const month = row.date.slice(0, 7);
    const label = row.payee_name || row.category_name || 'Taksit';
    const suffix = '-' + row.date;
    const scheduleId = row.id.endsWith(suffix) ? row.id.slice(0, -suffix.length) : row.id;
    const id = !row.isRecurring && row.account_id && row.payee_name && terms.key
      ? JSON.stringify(['card', row.account_id, searchKey(row.payee_name), row.category_id, row.amount, terms.key])
      : 'schedule:' + scheduleId;
    const group = grouped.get(id) ?? {
      plan: { id, label, months: {}, endDate: null },
      closing: new Set<string>(),
      latest: row.date,
    };
    if (!row.isRecurring && terms.final) group.closing.add(row.date);
    if (row.date > group.latest) group.latest = row.date;
    group.plan.months[month] = (group.plan.months[month] ?? 0) - row.amount;
    grouped.set(id, group);
  }

  const plans = [...grouped.values()].flatMap(({ plan, closing, latest }) => {
    if (!monthKeys.some((month) => plan.months[month])) return [];
    return [{ ...plan, endDate: closing.size === 1 && closing.has(latest) ? latest : null }];
  }).sort((left, right) =>
    (left.endDate ?? '9999').localeCompare(right.endDate ?? '9999') || left.label.localeCompare(right.label, 'tr')
  );
  const totals = Object.fromEntries(monthKeys.map((month) => [
    month, plans.reduce((total, plan) => total + (plan.months[month] ?? 0), 0),
  ]));
  return { months: monthKeys, plans, totals };
}

type PriceExpense = {
  date: string;
  amount: number;
  payee: string;
  account: string;
  categoryId: string;
  accountId?: string;
  payeeKey?: string;
};

export function recurringPriceSeries(expenses: PriceExpense[], through: string) {
  const grouped = new Map<string, PriceExpense[]>();
  for (const row of expenses) {
    if (!row.accountId || !row.payeeKey || row.date > through ||
        !parseCalendarDateKey(row.date) || !Number.isFinite(row.amount) || row.amount <= 0) continue;
    const key = JSON.stringify([row.accountId, row.payeeKey, row.categoryId]);
    const charges = grouped.get(key) ?? [];
    charges.push(row);
    grouped.set(key, charges);
  }

  const monthIndex = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
  const currentMonth = monthIndex(through);
  const series = [...grouped].flatMap(([id, charges]) => {
    const byMonth = new Map<number, PriceExpense[]>();
    for (const charge of charges) {
      const month = monthIndex(charge.date);
      const items = byMonth.get(month) ?? [];
      items.push(charge);
      byMonth.set(month, items);
    }
    const latest = Math.max(...byMonth.keys());
    if (currentMonth - latest > 1) return [];

    const payments: PriceExpense[] = [];
    for (let month = latest; month > latest - 6; month--) {
      const items = byMonth.get(month);
      if (items?.length !== 1) break;
      const charge = items[0];
      const last = payments[payments.length - 1];
      if (last && Math.abs(Number(last.date.slice(8)) - Number(charge.date.slice(8))) > 5) break;
      payments.push(charge);
    }
    if (payments.length < 3) return [];

    const [last, previous] = payments;
    return [{
      id, payee: last.payee, account: last.account, payments: payments.reverse(),
      delta: Math.round((last.amount - previous.amount) * 1000) / 1000,
    }];
  });
  return series.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.payee.localeCompare(b.payee, 'tr'));
}
