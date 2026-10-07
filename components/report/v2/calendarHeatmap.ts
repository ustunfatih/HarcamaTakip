import type { CSSProperties } from 'react';

export const getCalendarHeatRange = (totals: number[]) => {
  const positive = totals.filter((total) => total > 0);
  return positive.length
    ? { min: Math.min(...positive), max: Math.max(...positive) }
    : { min: 0, max: 0 };
};

export const getCalendarHeatStyle = (
  total: number,
  range: ReturnType<typeof getCalendarHeatRange>,
): CSSProperties | undefined => {
  if (total <= 0 || range.max <= 0) return undefined;
  const intensity = range.max === range.min
    ? 1
    : Math.max(0, Math.min(1, (total - range.min) / (range.max - range.min)));
  return { '--ht2-calendar-heat': `${12 + intensity * 53}%` } as CSSProperties;
};
