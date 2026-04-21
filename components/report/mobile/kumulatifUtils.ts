export const CHART_W = 320;
export const CHART_H = 180;
export const CHART_PAD = { l: 30, r: 12, t: 10, b: 30 } as const;
export const CHART_TOTAL_DAYS = 31;
export const CHART_X_LABEL_DAYS = [1, 5, 10, 15, 20, 25, 30] as const;

/** SVG x coordinate for a given day (1-31) on the fixed 31-day scale. */
export const xCoord = (dayNum: number): number =>
  CHART_PAD.l + ((dayNum - 1) / (CHART_TOTAL_DAYS - 1)) * (CHART_W - CHART_PAD.l - CHART_PAD.r);

/** SVG y coordinate for a value given the chart's maximum y value. */
export const yCoord = (value: number, maxY: number): number =>
  CHART_H - CHART_PAD.b - (value / maxY) * (CHART_H - CHART_PAD.t - CHART_PAD.b);

/** Maps an SVG x pixel back to the nearest day number (clamped to 1-31). */
export const getDayFromSvgX = (svgX: number): number => {
  const day = Math.round(
    1 + ((svgX - CHART_PAD.l) * (CHART_TOTAL_DAYS - 1)) / (CHART_W - CHART_PAD.l - CHART_PAD.r),
  );
  return Math.max(1, Math.min(CHART_TOTAL_DAYS, day));
};

const toDateStr = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * How many days of the current-period line to draw.
 * For an in-progress period (today falls within [useStart, useEnd]) returns today's day-of-month.
 * For a completed or future period returns 31 (draw all available data).
 */
export const getCapDay = (useStart: string, useEnd: string, today = new Date()): number => {
  const todayStr = toDateStr(today);
  return todayStr >= useStart && todayStr <= useEnd ? today.getDate() : 31;
};
