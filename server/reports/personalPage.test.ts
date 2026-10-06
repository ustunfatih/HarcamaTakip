import { describe, it, expect } from '../../scripts/vitest-lite.cjs';

const loadModule = async () => {
  const cwd = (globalThis as any).process.cwd();
  const fileUrl = `file://${encodeURI(`${cwd}/server/reports/personalPage.js`)}`;
  return (0, eval)(`import(${JSON.stringify(fileUrl)})`);
};

const baseArgs = {
  user: { name: 'Barış', flag: 'orange' },
  token: 'abc-123',
  periodLabel: '27 Haziran – 26 Temmuz ekstre dönemi',
  totalSpent: 5000,
  currencySymbol: '₺',
  previousTotal: 4000,
  countdown: 6,
  categories: [{ categoryName: 'Market', totalAmount: 2000 }],
  transactions: [{ id: 'tx1', date: '2026-07-01', payee_name: 'Migros', amount: -100000, account_name: 'Bonus' }],
  missingPayeeTransactions: [],
};

describe('generatePersonalPageHTML', () => {
  it('greets the person by name and shows the hero total', async () => {
    const { generatePersonalPageHTML } = await loadModule();
    const html = generatePersonalPageHTML(baseArgs);
    expect(html.includes('Merhaba Barış')).toBe(true);
    expect(html.includes('₺5.000')).toBe(true);
    expect(html.includes('noindex')).toBe(true);
  });

  it('shows a red "up" delta when spending more than last period', async () => {
    const { generatePersonalPageHTML } = await loadModule();
    const html = generatePersonalPageHTML(baseArgs);
    expect(html.includes('delta-up')).toBe(true);
    expect(html.includes('daha fazla')).toBe(true);
  });

  it('shows a green "down" delta when spending less than last period', async () => {
    const { generatePersonalPageHTML } = await loadModule();
    const html = generatePersonalPageHTML({ ...baseArgs, totalSpent: 3000, previousTotal: 4000 });
    expect(html.includes('delta-down')).toBe(true);
    expect(html.includes('daha az')).toBe(true);
  });

  it('omits the delta chip when there is no previous-period data', async () => {
    const { generatePersonalPageHTML } = await loadModule();
    const html = generatePersonalPageHTML({ ...baseArgs, previousTotal: 0 });
    expect(html.includes('Geçen döneme göre')).toBe(false);
  });

  it('renders a missing-payee form per transaction, posting to /kisi/<token>', async () => {
    const { generatePersonalPageHTML } = await loadModule();
    const html = generatePersonalPageHTML({
      ...baseArgs,
      missingPayeeTransactions: [{ id: 'tx-missing', date: '2026-07-02', amount: -50000 }],
    });
    expect(html.includes('Bunlar neydi?')).toBe(true);
    expect(html.includes('action="/kisi/abc-123"')).toBe(true);
    expect(html.includes('value="tx-missing"')).toBe(true);
  });

  it('omits the missing-payee section entirely when there is nothing to fix', async () => {
    const { generatePersonalPageHTML } = await loadModule();
    const html = generatePersonalPageHTML(baseArgs);
    expect(html.includes('Bunlar neydi?')).toBe(false);
  });
});
