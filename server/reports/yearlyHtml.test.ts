import { describe, it, expect } from '../../scripts/vitest-lite.cjs';

const loadYearlyHtml = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/reports/yearlyHtml.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

const loadYearlyStats = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/reports/yearlyStats.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

const tx = (date: string, payee_name: string, amountTRY: number, category_name: string) => ({
  date,
  payee_name,
  amount: -amountTRY * 1000,
  category_name,
});

const users = [
  { flag: 'orange', name: 'Barış' },
  { flag: 'purple', name: 'Şengül' },
];

const transactionsByFlag = {
  orange: [tx('2026-01-05', 'Migros', 200, 'Market'), tx('2026-03-10', 'Kırtasiye', 50, 'Eğitim')],
  purple: [tx('2026-01-10', 'Migros', 50, 'Market'), tx('2026-02-01', 'Eczane', 30, 'Sağlık')],
};

describe('generateYearlyReportHTML', () => {
  it('renders the year, family total, both names, and an AI blurb when provided', async () => {
    const { buildYearlyStats } = await loadYearlyStats();
    const { generateYearlyReportHTML } = await loadYearlyHtml();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });

    const html = generateYearlyReportHTML({
      stats,
      users,
      aiBlurbs: { orange: 'Barış bu yıl markete adeta taşındı!' },
    });

    expect(html.includes('2026 Aile Raporu')).toBe(true);
    expect(html.includes('Barış')).toBe(true);
    expect(html.includes('Şengül')).toBe(true);
    expect(html.includes('Barış bu yıl markete adeta taşındı!')).toBe(true);
  });

  it('renders without a blurb when aiBlurbs is omitted', async () => {
    const { buildYearlyStats } = await loadYearlyStats();
    const { generateYearlyReportHTML } = await loadYearlyHtml();
    const stats = buildYearlyStats({ transactionsByFlag, users, year: 2026 });

    const html = generateYearlyReportHTML({ stats, users });
    expect(html.includes('<html')).toBe(true);
    expect(html.includes('class="blurb"')).toBe(false);
  });
});
