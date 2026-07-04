import { describe, it, expect } from '../../scripts/vitest-lite.cjs';

const loadModule = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/reports/statementWindow.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

describe('statementWindow (server mirror)', () => {
  it('matches the client util for a mid-cycle date', async () => {
    const { statementWindow } = await loadModule();
    expect(statementWindow(26, new Date(2026, 6, 10))).toEqual({ start: '2026-06-27', end: '2026-07-26' });
  });
});

describe('previousStatementCycleToDate', () => {
  it('truncates the previous cycle to the same elapsed-day count', async () => {
    const { previousStatementCycleToDate } = await loadModule();
    // Current cycle 2026-06-27..2026-07-26, today = 2026-07-05 → 9 days elapsed.
    const result = previousStatementCycleToDate(26, new Date(2026, 6, 5));
    expect(result).toEqual({ start: '2026-05-27', end: '2026-06-04' });
  });

  it('handles a full-cycle comparison (today = cycle end)', async () => {
    const { previousStatementCycleToDate } = await loadModule();
    // Current cycle is 30 days (Jun27-Jul26); previous cycle (May27-Jun26) is 31 days,
    // so a 30-day elapsed count truncates 1 day short of the previous cycle's own end.
    const result = previousStatementCycleToDate(26, new Date(2026, 6, 26));
    expect(result).toEqual({ start: '2026-05-27', end: '2026-06-25' });
  });
});
