export interface StatementWindowRange {
  start: string;
  end: string;
}

const pad = (n: number): string => String(n).padStart(2, '0');

const toISO = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/**
 * Statement (ekstre) window = [statementDay+1 of previous month, statementDay of current month].
 * If today is past the cut-off day, the window shifts forward one month (next cycle).
 * Today exactly on the cut-off day belongs to the closing cycle. JS Date arithmetic
 * handles month/year rollovers (e.g. Dec → Jan) natively.
 */
export function statementWindow(statementDay: number, today: Date = new Date()): StatementWindowRange {
  const closeMonthOffset = today.getDate() > statementDay ? 1 : 0;
  const closeDate = new Date(today.getFullYear(), today.getMonth() + closeMonthOffset, statementDay);
  const openDate = new Date(closeDate.getFullYear(), closeDate.getMonth() - 1, statementDay + 1);

  return { start: toISO(openDate), end: toISO(closeDate) };
}

export function daysUntilCutoff(statementDay: number, today: Date = new Date()): number {
  const { end } = statementWindow(statementDay, today);
  const [y, m, d] = end.split('-').map(Number);
  const cutoff = new Date(y, m - 1, d);
  const diffMs = cutoff.getTime() - startOfDay(today).getTime();
  return Math.max(0, Math.round(diffMs / 86_400_000));
}
