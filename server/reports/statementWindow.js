/**
 * Server-side mirror of utils/statementWindow.ts (kept as a plain JS copy since
 * Vercel functions under api/ don't run through the TS build — see
 * docs/family-features-plan.md Phase 1/2 notes).
 */
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function statementWindow(statementDay, today = new Date()) {
  const closeMonthOffset = today.getDate() > statementDay ? 1 : 0;
  const closeDate = new Date(today.getFullYear(), today.getMonth() + closeMonthOffset, statementDay);
  const openDate = new Date(closeDate.getFullYear(), closeDate.getMonth() - 1, statementDay + 1);
  return { start: toISO(openDate), end: toISO(closeDate) };
}

export function daysUntilCutoff(statementDay, today = new Date()) {
  const { end } = statementWindow(statementDay, today);
  const diffMs = parseISO(end).getTime() - startOfDay(today).getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}

/**
 * The previous full statement cycle, truncated to the same number of elapsed
 * days as `today` is into the current cycle — for a same-point-in-cycle comparison.
 */
export function previousStatementCycleToDate(statementDay, today = new Date()) {
  const current = statementWindow(statementDay, today);
  const currentStart = parseISO(current.start);
  const currentEnd = parseISO(current.end);
  const cappedToday = startOfDay(today) > currentEnd ? currentEnd : startOfDay(today);
  const daysElapsed = Math.round((cappedToday.getTime() - currentStart.getTime()) / 86_400_000) + 1;

  const dayBeforeCurrentStart = new Date(currentStart);
  dayBeforeCurrentStart.setDate(dayBeforeCurrentStart.getDate() - 1);
  const previous = statementWindow(statementDay, dayBeforeCurrentStart);
  const previousStart = parseISO(previous.start);
  const previousEnd = parseISO(previous.end);

  const truncatedEnd = new Date(previousStart);
  truncatedEnd.setDate(previousStart.getDate() + daysElapsed - 1);
  const cappedEnd = truncatedEnd > previousEnd ? previousEnd : truncatedEnd;

  return { start: previous.start, end: toISO(cappedEnd) };
}
