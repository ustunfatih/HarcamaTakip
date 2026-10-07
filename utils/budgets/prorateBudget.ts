import { parseLocalDate } from '../dates';

/**
 * Scale a monthly target to the selected date range.
 *
 * Divides by the number of days in the calendar month that contains startDate
 * (the most natural anchor for a monthly cap). Works for any range length,
 * including ranges that span multiple months — the monthly anchor is fixed to
 * avoid jumps when the user pans forward/back.
 */
export function prorateMonthlyTarget(
  monthlyTarget: number,
  startDate: string,
  endDate: string,
): number {
  if (monthlyTarget <= 0) return 0;
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  // +1 because both bounds are inclusive (e.g. Apr 1 → Apr 30 = 30 days, not 29)
  const daysInPeriod = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / 86400000) + 1,
  );
  // Last day of startDate's month → gives calendar days in that month
  const lastOfMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  const daysInMonth = lastOfMonth.getDate();
  return monthlyTarget * (daysInPeriod / daysInMonth);
}
