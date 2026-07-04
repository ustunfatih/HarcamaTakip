import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { statementWindow, daysUntilCutoff } from './statementWindow';

describe('statementWindow', () => {
  it('mid-cycle: window closes this month', () => {
    const result = statementWindow(26, new Date(2026, 6, 10)); // July 10, statementDay 26
    expect(result).toEqual({ start: '2026-06-27', end: '2026-07-26' });
  });

  it('day-after-cutoff: window shifts to next month', () => {
    const result = statementWindow(26, new Date(2026, 6, 27)); // July 27
    expect(result).toEqual({ start: '2026-07-27', end: '2026-08-26' });
  });

  it('day-of-cutoff: belongs to the closing cycle', () => {
    const result = statementWindow(26, new Date(2026, 6, 26)); // exactly July 26
    expect(result).toEqual({ start: '2026-06-27', end: '2026-07-26' });
  });

  it('year wrap: early January cutoff pulls window back into December', () => {
    const result = statementWindow(15, new Date(2026, 0, 10)); // Jan 10
    expect(result).toEqual({ start: '2025-12-16', end: '2026-01-15' });
  });

  it('year wrap: cutoff shifts forward from December into January', () => {
    const result = statementWindow(15, new Date(2026, 11, 20)); // Dec 20
    expect(result).toEqual({ start: '2026-12-16', end: '2027-01-15' });
  });
});

describe('daysUntilCutoff', () => {
  it('counts days remaining mid-cycle', () => {
    expect(daysUntilCutoff(26, new Date(2026, 6, 20))).toBe(6);
  });

  it('is 0 on the cutoff day itself', () => {
    expect(daysUntilCutoff(26, new Date(2026, 6, 26))).toBe(0);
  });

  it('counts into next cycle the day after cutoff', () => {
    expect(daysUntilCutoff(26, new Date(2026, 6, 27))).toBe(30);
  });
});
