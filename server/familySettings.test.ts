import { describe, it, expect } from '../scripts/vitest-lite.cjs';

const loadModule = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/familySettings.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

describe('validateStatementDays', () => {
  it('accepts valid days for known flags', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays({ orange: 26, purple: 2, fatih: 15 })).toEqual({
      orange: 26,
      purple: 2,
      fatih: 15,
    });
  });

  it('accepts the boundary values 1 and 28', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays({ orange: 1, purple: 28 })).toEqual({ orange: 1, purple: 28 });
  });

  it('rejects days above 28 to avoid short-month edge cases', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays({ orange: 29 })).toBe(null);
    expect(validateStatementDays({ orange: 31 })).toBe(null);
  });

  it('rejects zero or negative days', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays({ orange: 0 })).toBe(null);
    expect(validateStatementDays({ orange: -5 })).toBe(null);
  });

  it('rejects non-integer days', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays({ orange: 15.5 })).toBe(null);
  });

  it('rejects unknown flags', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays({ green: 10 })).toBe(null);
  });

  it('rejects non-object input', async () => {
    const { validateStatementDays } = await loadModule();
    expect(validateStatementDays(null)).toBe(null);
    expect(validateStatementDays([1, 2, 3])).toBe(null);
    expect(validateStatementDays('orange')).toBe(null);
  });
});
