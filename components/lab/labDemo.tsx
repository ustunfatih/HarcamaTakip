import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import type { CategorySpending, EffectiveBudget, ReportData, YNABTransaction } from '../../types';
import { applyTheme, PALETTE_IDS, STYLE_IDS, type PaletteId, type StyleId } from '../../utils/themes';
import { ChartLab } from './ChartLab';
import '../report/v2/web-v2.css';
import '../report/v2/styles-v3.css';

/* Dev-only harness that renders the chart lab with seeded sample data. */

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const PAYEES: Record<string, string[]> = {
  Market: ['Migros', 'A101', 'Şok', 'CarrefourSA'],
  Restoran: ['Kahve Dünyası', 'Nusr-Et', 'Köfteci Yusuf', 'Getir Yemek'],
  'Ulaşım': ['Opet', 'BiTaksi', 'İstanbulkart'],
  Faturalar: ['Turkcell', 'İGDAŞ', 'Enerjisa'],
  Giyim: ['Zara', 'LC Waikiki', 'Mavi'],
  'Sağlık': ['Eczane', 'Acıbadem'],
};
const ACCOUNTS = ['Garanti Bonus', 'Yapı Kredi World', 'Akbank Axess', 'Nakit'];

const CATEGORIES = [
  { name: 'Market', color: '#2E7D5B', base: 900, target: 60000 },
  { name: 'Restoran', color: '#E0603A', base: 600, target: 21000 },
  { name: 'Ulaşım', color: '#3A6FE0', base: 300, target: 12000 },
  { name: 'Faturalar', color: '#8E4FD6', base: 450, target: 9000 },
  { name: 'Giyim', color: '#D6A21E', base: 350, target: 5500 },
  { name: 'Sağlık', color: '#1EA7B8', base: 200, target: 6000 },
];

const iso = (date: Date) => date.toISOString().slice(0, 10);

const buildReport = (): { report: ReportData; budget: EffectiveBudget } => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1, 12);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0, 12);
  const categories: CategorySpending[] = CATEGORIES.map((category, c) => {
    const transactions: YNABTransaction[] = [];
    for (let day = new Date(start); day <= today; day.setDate(day.getDate() + 1)) {
      const weekend = day.getDay() === 0 || day.getDay() === 6;
      if (random() < (weekend ? 0.75 : 0.45)) {
        const amount = category.base * (0.4 + random() * (weekend ? 2.4 : 1.4));
        transactions.push({
          id: `${c}-${iso(day)}`,
          date: iso(day),
          amount: -Math.round(amount * 1000),
          memo: null,
          cleared: 'cleared',
          approved: true,
          flag_color: ['orange', 'purple', null][Math.floor(random() * 3)],
          flag_name: random() < 0.3 ? 'Bonus' : null,
          account_id: 'demo',
          payee_id: null,
          category_id: `cat-${c}`,
          transfer_account_id: null,
          import_id: null,
          deleted: false,
          account_name: ACCOUNTS[Math.floor(random() * random() * ACCOUNTS.length)],
          payee_name: PAYEES[category.name][Math.floor(random() * PAYEES[category.name].length)],
          category_name: category.name,
        } as YNABTransaction);
      }
    }
    return {
      categoryId: `cat-${c}`,
      categoryName: category.name,
      color: category.color,
      totalAmount: transactions.reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0),
      previousAmount: transactions.reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0) * (0.6 + random() * 0.8),
      transactions,
    };
  });
  const comparisonData = Array.from({ length: end.getDate() }, (_, i) => ({
    index: i + 1,
    label: `${i + 1}. Gün`,
    current: i < today.getDate() ? 800 + random() * 4200 : null,
    previous: 700 + random() * 4000,
  }));
  return {
    report: {
      totalSpent: categories.reduce((sum, item) => sum + item.totalAmount, 0),
      startDate: iso(start),
      endDate: iso(end),
      categories,
      comparisonData,
      totalIncome: 145000,
      currencySymbol: '₺',
    },
    budget: {
      hasData: true,
      monthlyTotal: 60000,
      categoryTargets: Object.fromEntries(CATEGORIES.map((category, c) => [`cat-${c}`, category.target])),
      source: 'all',
    },
  };
};

const { report, budget } = buildReport();

const Demo = () => {
  const params = new URLSearchParams(window.location.search);
  const [style, setStyle] = useState<StyleId>((params.get('style') as StyleId) || 'defter');
  const [palette, setPalette] = useState<PaletteId>((params.get('palette') as PaletteId) || 'kobalt');
  useEffect(() => applyTheme(style, palette), [style, palette]);
  return (
    <div className='ht2-app mobile-ledger-root'>
      <main className='ht2-content'>
        <div style={{ display: 'flex', gap: 8, padding: '12px 0' }}>
          <select value={style} onChange={(event) => setStyle(event.target.value as StyleId)}>
            {STYLE_IDS.map((id) => <option key={id}>{id}</option>)}
          </select>
          <select value={palette} onChange={(event) => setPalette(event.target.value as PaletteId)}>
            {PALETTE_IDS.map((id) => <option key={id}>{id}</option>)}
          </select>
        </div>
        <ChartLab reportData={report} effectiveBudget={budget} />
      </main>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Demo />);
