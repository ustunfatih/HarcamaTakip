import type { CategorySpending, EffectiveBudget, ExpandedScheduledTransaction, ReportData, YNABTransaction } from '../../types';
import { buildFuturePaymentMonths } from '../../utils/futurePayments';
import { buildPreviousEqualRange } from '../../utils/reportBrief';
import type { Expense } from './ChartLab';

/* Seeded sample report shared by the dev-only demo harnesses (labDemo, desktopDemo). */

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
  const prior = buildPreviousEqualRange(iso(start), iso(today));
  const planned: ExpandedScheduledTransaction[] = [
    { payee: 'Telefon', amount: 2400, count: 3 },
    { payee: 'Mobilya', amount: 1600, count: 5 },
    { payee: 'Kulaklık', amount: 850, count: 1 },
  ].flatMap(({ payee, amount, count }) => Array.from({ length: count }, (_, index) => {
    const date = iso(new Date(today.getFullYear(), today.getMonth() + index + 1, 12, 12));
    return {
      id: payee + '-' + date, date, amount: -amount * 1000, account_id: 'demo', payee_name: payee,
      category_name: 'Alışveriş', category_id: 'taksitler', flag_color: null, flag_name: null,
      memo: (count === 1 ? 'Son taksit ' : 'Taksit ' + (index + 1) + '/' + count + ' ') + payee,
      frequency: 'never', isRecurring: false,
    };
  }));
  return {
    report: {
      totalSpent: categories.reduce((sum, item) => sum + item.totalAmount, 0),
      startDate: iso(start),
      endDate: iso(end),
      categories,
      comparisonData,
      labSpendComparison: {
        current: { start: iso(start), end: iso(today) },
        previous: { start: prior.startDate, end: prior.endDate },
        categories: categories.map((category) => ({
          id: category.categoryId, label: category.categoryName,
          current: Math.round(category.totalAmount * 1000), previous: Math.round((category.previousAmount ?? 0) * 1000),
        })),
      },
      futurePaymentsByMonth: buildFuturePaymentMonths(planned),
      inflows: [
        { id: 'refund', date: iso(today), payee: 'Kitapçı', category: 'İadeler', amount: 129.9, kind: 'categorized', refundEvidence: 'category' },
        { id: 'review', date: iso(today), payee: 'Kart alacağı', category: '', amount: 750, kind: 'unclassified' },
      ],
      dataQuality: {
        categoryExpenseDifference: 0, duplicateTransactionIds: 0, uncategorizedExpenseCount: 0,
        undatedExpenseCount: 0, categorizedInflowCount: 1, unclassifiedInflowCount: 1, internallyConsistent: true,
      },
      syncMetadata: {
        mode: 'full', syncedAt: today.toISOString(), sourceDataFetchedAt: today.toISOString(), sourceIsStale: false,
        cacheKey: 'demo', transactionCount: categories.reduce((sum, category) => sum + category.transactions.length, 0),
        scheduledCount: planned.length, reusedTransactionCache: false, notes: [],
      },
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

export const { report, budget } = buildReport();

export const demoPriceHistory: Expense[] = ['Spotify', 'Netflix'].flatMap((payee, service) => {
  const today = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = iso(new Date(today.getFullYear(), today.getMonth() - 6 + index, 8 + service, 12));
    return {
      date, payee, payeeKey: payee, account: 'Garanti Bonus', accountId: 'demo', person: 'fatih',
      categoryId: 'demo-abonelik', categoryName: 'Abonelikler', color: '#2E7D5B',
      amount: (service === 0 ? 89 : 229) + (index === 5 ? (service === 0 ? 20 : 50) : 0),
    };
  });
});
