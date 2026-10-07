import type { ComparisonDataPoint } from '../types';

/**
 * Picks the chart point used for the headline "same period" difference: the last
 * point where the selected period has data, capped at `limit` so a shorter
 * previous period is never compared against days it does not have.
 */
export const pickComparisonPoint = (
  points: ComparisonDataPoint[] | undefined,
  limit?: number,
): ComparisonDataPoint | undefined => {
  const valid = (points || []).filter((point) =>
    point.current !== null && Number.isFinite(point.current) && Number.isFinite(point.previous) &&
    (limit === undefined || point.index <= limit)
  );
  return valid[valid.length - 1];
};
