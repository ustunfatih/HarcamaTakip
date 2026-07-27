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

/** Shared "Gelecek" model: the next 30 days of scheduled payments and its totals. */
export const useUpcomingPayments = (reportData: ReportData): UpcomingPaymentsModel => {
  const scheduled = reportData.upcomingScheduled;
  const historicalAverage = reportData.historicalMonthlyAverage;

  return useMemo(() => {
    const now = Date.now();
    const items = (scheduled ?? [])
      .map((item) => ({
        ...item,
        daysUntil: Math.floor((new Date(item.date).getTime() - now) / 86_400_000),
      }))
      .filter((item) => item.daysUntil >= 0 && item.daysUntil <= 30)
      .sort((a, b) => a.daysUntil - b.daysUntil);

    const amountOf = (item: UpcomingPayment) => Math.abs(item.amount) / 1000;
    const total30 = items.reduce((sum, item) => sum + amountOf(item), 0);
    const within14 = items.filter((item) => item.daysUntil <= 14);
    const total14 = within14.reduce((sum, item) => sum + amountOf(item), 0);
    const fixed = items.filter((item) => item.isRecurring).reduce((sum, item) => sum + amountOf(item), 0);

    return {
      isLoading: !scheduled,
      items,
      total30,
      total14,
      count14: within14.length,
      fixed,
      variable: total30 - fixed,
      forecast: historicalAverage || total30,
    };
  }, [scheduled, historicalAverage]);
};
