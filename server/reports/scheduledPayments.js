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

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const advance = (date, frequency) => {
  const next = new Date(date);
  switch (frequency) {
    case 'daily': next.setDate(next.getDate() + 1); break;
    case 'weekly': next.setDate(next.getDate() + 7); break;
    case 'everyOtherWeek': next.setDate(next.getDate() + 14); break;
    case 'twiceAMonth': next.setDate(next.getDate() + 15); break;
    case 'every4Weeks': next.setDate(next.getDate() + 28); break;
    case 'monthly': next.setMonth(next.getMonth() + 1); break;
    case 'everyOtherMonth': next.setMonth(next.getMonth() + 2); break;
    case 'every3Months': next.setMonth(next.getMonth() + 3); break;
    case 'every4Months': next.setMonth(next.getMonth() + 4); break;
    case 'twiceAYear': next.setMonth(next.getMonth() + 6); break;
    case 'yearly': next.setFullYear(next.getFullYear() + 1); break;
    case 'everyOtherYear': next.setFullYear(next.getFullYear() + 2); break;
    default: next.setMonth(next.getMonth() + 1);
  }
  return next;
};

const occurrences = (dateNext, frequency, today, endDate) => {
  const result = [];
  let current = new Date(dateNext);
  if (Number.isNaN(current.getTime())) return result;

  if (frequency === 'never') {
    if (current >= today && current <= endDate) result.push(formatDate(current));
    return result;
  }
  while (current <= endDate && result.length < 100) {
    if (current >= today) result.push(formatDate(current));
    current = advance(current, frequency);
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

  const in30 = new Date(today);
  in30.setDate(in30.getDate() + 30);
  const todayStr = formatDate(today);
  const in30Str = formatDate(in30);
  const next30 = expanded.filter((row) => row.date >= todayStr && row.date <= in30Str);

  return {
    next30DaysTotalValue: next30.reduce((sum, row) => sum + row.amountValue, 0),
    next30DaysCount: next30.length,
    months,
  };
};
