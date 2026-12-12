import type { FuturePaymentMonth } from '../types';
import { parseLocalDate } from './dates';

export const PREVIEW_DAYS = 14;
export const PREVIEW_LIMIT = 3;

// The source is the same schedule as Taksitler. It is budget-wide, not
// a claim that every payment belongs to the currently selected person.
export function selectUpcomingPaymentPreview(months: FuturePaymentMonth[] | undefined, now: Date) {
  if (months === undefined) return undefined;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + PREVIEW_DAYS);
  return months.flatMap((month) => month.categories.flatMap((category) => category.transactions))
    .flatMap((payment) => {
      const day = parseLocalDate(payment.date);
      return Number.isFinite(payment.amount) && payment.amount < 0 && day >= start && day < end
        ? [{ payment, day }] : [];
    })
    .sort((a, b) => a.day.getTime() - b.day.getTime())
    .slice(0, PREVIEW_LIMIT);
}
