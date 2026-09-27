import { useMemo } from 'react';
import { ExpandedScheduledTransaction, ReportData } from '../../../types';

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Map a calendar date to an integer day ordinal. Date-only YNAB values are
 * calendar dates, not UTC instants; timestamp values are first converted to
 * the user's local calendar date.
 */
const getCalendarDay = (value: string | Date): number | undefined => {
  let year: number;
  let month: number;
  let day: number;

  if (typeof value === 'string') {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      year = Number(dateOnly[1]);
      month = Number(dateOnly[2]);
      day = Number(dateOnly[3]);
    } else {
      const instant = new Date(value);
      if (Number.isNaN(instant.getTime())) return undefined;
      year = instant.getFullYear();
      month = instant.getMonth() + 1;
      day = instant.getDate();
    }
  } else {
    if (Number.isNaN(value.getTime())) return undefined;
    year = value.getFullYear();
    month = value.getMonth() + 1;
    day = value.getDate();
  }

  // setUTCFullYear avoids Date.UTC's special handling of years 0–99, and the
  // round-trip check rejects impossible values such as 2026-02-30.
  const calendarDate = new Date(0);
  calendarDate.setUTCHours(0, 0, 0, 0);
  calendarDate.setUTCFullYear(year, month - 1, day);
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  ) {
    return undefined;
  }

  return calendarDate.getTime() / MILLISECONDS_PER_DAY;
};

export interface UpcomingPayment extends ExpandedScheduledTransaction {
  daysUntil: number;
}

export interface UpcomingPaymentsModel {
  /** Undefined while the scheduled transactions are still loading. */
  isLoading: boolean;
  items: UpcomingPayment[];
  total30: number;
  total14: number;
  count14: number;
  /**
   * Recurring share *within the 14-day window*. The narrative lead describes
   * that window, so it must not quote the 30-day `fixed` — with few recurring
   * payments in the first fortnight and many in days 15–30 that would claim a
   * fixed portion larger than the total it is a portion of.
   */
  fixed14: number;
  /** Recurring share of the whole 30-day window — used by the tiles. */
  fixed: number;
  variable: number;
  forecast: number;
}

export const paymentGroup = (daysUntil: number): string =>
  daysUntil <= 7 ? 'Bu hafta' : daysUntil <= 14 ? 'Bu ayın devamı' : 'Daha sonra';

export const paymentStatus = (item: UpcomingPayment): { text: string; color: string } => {
  if (item.isRecurring) return { text: 'Hazır', color: 'var(--ledger-pos)' };
  if (item.daysUntil <= 7) return { text: 'Bakiyeyi kontrol et', color: 'var(--ledger-warn)' };
  return { text: 'Planlanmadı', color: 'var(--ledger-ink-3)' };
};

/**
 * Pure core of {@link useUpcomingPayments}, exported so the windowing maths can
 * be tested without a React renderer.
 */
export const computeUpcomingPayments = (
  scheduled: ExpandedScheduledTransaction[] | undefined,
  historicalAverage: number | undefined,
  now: number = Date.now()
): UpcomingPaymentsModel => {
  const today = getCalendarDay(new Date(now));
  const items = (scheduled ?? [])
    .map((item) => ({
      ...item,
      daysUntil: (getCalendarDay(item.date) ?? Number.NaN) - (today ?? Number.NaN),
    }))
    .filter((item) => item.daysUntil >= 0 && item.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  const amountOf = (item: UpcomingPayment) => Math.abs(item.amount) / 1000;
  const sum = (list: UpcomingPayment[]) => list.reduce((total, item) => total + amountOf(item), 0);
  const total30 = sum(items);
  const within14 = items.filter((item) => item.daysUntil <= 14);
  const total14 = sum(within14);
  const fixed = sum(items.filter((item) => item.isRecurring));

  return {
    isLoading: !scheduled,
    items,
    total30,
    total14,
    count14: within14.length,
    fixed14: sum(within14.filter((item) => item.isRecurring)),
    fixed,
    variable: total30 - fixed,
    forecast: historicalAverage || total30,
  };
};

/** Shared "Gelecek" model: the next 30 days of scheduled payments and its totals. */
export const useUpcomingPayments = (reportData: ReportData): UpcomingPaymentsModel => {
  const scheduled = reportData.upcomingScheduled;
  const historicalAverage = reportData.historicalMonthlyAverage;

  return useMemo(
    () => computeUpcomingPayments(scheduled, historicalAverage),
    [scheduled, historicalAverage]
  );
};
