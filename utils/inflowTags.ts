import type { InflowItem } from '../types';

export type InflowTag = 'refund' | 'income';

/** Inflow categories are income; any other positive transaction is a refund. */
export const inflowTagOf = (item: InflowItem): InflowTag =>
  /^inflow(?:\b|:)/i.test(item.category.trim()) ? 'income' : 'refund';

/** Sum of positive transactions classified as refunds; these reduce net spending. */
export const sumRefunds = (inflows: InflowItem[] | undefined): number =>
  Math.round(
    (inflows || []).reduce((sum, item) => sum + (inflowTagOf(item) === 'refund' ? item.amount : 0), 0) * 100,
  ) / 100;
