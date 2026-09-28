/**
 * Server-side port of the scheduled-transaction expansion + future-payment
 * bucketing used by the web client (services/ynabService.ts expandScheduled*
 * and utils/futurePayments.ts). Pure functions; `today` is injectable so the
 * logic is unit-testable without a clock.
 */

const TR_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

import { addCalendarDays, advanceScheduledDate, localDateKey, parseCalendarDateKey } from '../../utils/scheduledDate.js';

const occurrences = (dateNext, frequency, today, endDate) => {
  const result = [];
  const dateParts = parseCalendarDateKey(dateNext);
  const todayKey = localDateKey(today);
  const endDateKey = localDateKey(endDate);
  if (!dateParts || !todayKey || !endDateKey) return result;

  let current = dateNext;

  if (frequency === 'never') {
    if (current >= todayKey && current <= endDateKey) result.push(current);
    return result;
  }
  while (current <= endDateKey && result.length < 100) {
    if (current >= todayKey) result.push(current);
    const next = advanceScheduledDate(current, frequency, dateParts.day);
    if (!next || next <= current) break;
    current = next;
  }
  return result;
};

/**
 * Expand YNAB scheduled transactions into individual future occurrences over
 * `monthsAhead` months. Splits are expanded into their subtransactions.
 * Returns flat rows: { id, date, amountValue (currency units, spending>0),
 * payee, categoryId, categoryName, flagColor, isRecurring }.
 */
export const expandScheduledTransactions = (scheduled, today, monthsAhead = 12) => {
  const endDate = new Date(today.getFullYear(), today.getMonth() + monthsAhead, 0);
  const rows = [];

  for (const st of scheduled || []) {
    if (st.deleted) continue;
    const children = Array.isArray(st.subtransactions) && st.subtransactions.length > 0
      ? st.subtransactions.filter((sub) => !sub.deleted && !sub.transfer_account_id)
      : [st];

    for (const item of children) {
      if (item.transfer_account_id) continue;
      const amount = item.amount ?? st.amount;
      if (amount == null) continue;
      for (const date of occurrences(st.date_next, st.frequency, today, endDate)) {
        rows.push({
          id: `${item.id || st.id}-${date}`,
          date,
          amountValue: Math.abs(amount) / 1000,
          isIncome: amount >= 0,
          payee: item.payee_name || st.payee_name || 'Planlı ödeme',
          categoryId: item.category_id || st.category_id || 'uncategorized',
          categoryName: item.category_name || st.category_name || 'Kategorisiz',
          flagColor: st.flag_color || null,
          isRecurring: st.frequency !== 'never',
        });
      }
    }
  }
  return rows;
};

/**
 * Build the mobile `upcoming` payload: per-month expense buckets for the next
 * `monthsAhead` months plus a next-30-days rollup. Income rows excluded.
 */
export const buildUpcomingPayments = (scheduled, today, monthsAhead = 12) => {
  const expanded = expandScheduledTransactions(scheduled, today, monthsAhead)
    .filter((row) => !row.isIncome);

  const buckets = {};
  for (const row of expanded) {
    const [year, month] = row.date.split('-');
    const key = `${year}-${month}`;
    if (!buckets[key]) buckets[key] = { totalValue: 0, items: [] };
    buckets[key].totalValue += row.amountValue;
    buckets[key].items.push({
      date: row.date,
      payee: row.payee,
      amountValue: row.amountValue,
      isRecurring: row.isRecurring,
      categoryName: row.categoryName,
    });
  }

  const months = Object.keys(buckets).sort().map((key) => {
    const [yearStr, monthStr] = key.split('-');
    const label = `${TR_MONTHS[Number(monthStr) - 1]} ${yearStr}`;
    const bucket = buckets[key];
    bucket.items.sort((a, b) => a.date.localeCompare(b.date));
    return { month: key, label, totalValue: bucket.totalValue, items: bucket.items };
  });

  const todayStr = localDateKey(today);
  const in30Str = todayStr ? addCalendarDays(todayStr, 30) : null;
  const next30 = todayStr && in30Str
    ? expanded.filter((row) => row.date >= todayStr && row.date <= in30Str)
    : [];

  return {
    next30DaysTotalValue: next30.reduce((sum, row) => sum + row.amountValue, 0),
    next30DaysCount: next30.length,
    months,
  };
};
