import { useMemo } from 'react';
import { ExpandedScheduledTransaction, ReportData } from '../../../types';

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
  const items = (scheduled ?? [])
    .map((item) => ({
      ...item,
      daysUntil: Math.floor((new Date(item.date).getTime() - now) / 86_400_000),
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
