/**
 * Parses a `YYYY-MM-DD` string as a local calendar date. `new Date('YYYY-MM-DD')`
 * is UTC midnight, which reads back as the previous day for anyone west of UTC.
 */
export const parseLocalDate = (value: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
};
