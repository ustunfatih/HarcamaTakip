import { describe, it, expect } from '../scripts/vitest-lite.cjs';
import { parseLocalDate } from './dates';

describe('parseLocalDate', () => {
  it('keeps the calendar day regardless of timezone', () => {
    const date = parseLocalDate('2026-03-01');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(1);
  });

  it('ignores a time suffix', () => {
    expect(parseLocalDate('2026-12-31T23:59:00').getDate()).toBe(31);
  });
});
