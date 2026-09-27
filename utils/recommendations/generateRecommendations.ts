import { ReportData, YNABTransaction } from '../../types';
import { formatCurrency } from '../../utils';

export type RecommendationType =
  | 'category_reduction'
  | 'subscription_optimization'
  | 'spending_cap'
  | 'budget_allocation'
  | 'savings_target';

export interface RecommendationScenario {
  amount: number;
  cadence: 'monthly';
  assumption: string;
  formula: string;
}

export interface Recommendation {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  evidence?: string;
  scenario?: RecommendationScenario;
  actionSteps: string[];
  category?: string;
}

const DAYS_PER_MONTH = 30.4375;
const ILLUSTRATIVE_REDUCTION = 0.1;

const parseCalendarDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) return null;
  return date;
};

const getPeriodDayCounts = (startDate: string, endDate: string) => {
  const start = parseCalendarDate(startDate);
  const end = parseCalendarDate(endDate);
  if (!start || !end || end.getTime() < start.getTime()) return null;

  const result = {
    total: 0,
    weekdays: 0,
    weekends: 0,
    startTimestamp: start.getTime(),
    endTimestamp: end.getTime(),
  };
  for (let timestamp = start.getTime(); timestamp <= end.getTime(); timestamp += 86_400_000) {
    const day = new Date(timestamp).getUTCDay();
    result.total += 1;
    if (day === 0 || day === 6) result.weekends += 1;
    else result.weekdays += 1;
  }
  return result;
};

const isEligibleExpense = (transaction: YNABTransaction) =>
  transaction.amount < 0 && !transaction.transfer_account_id && !transaction.deleted;

const transactionExpense = (transaction: YNABTransaction) => Math.abs(transaction.amount) / 1000;

const getTransactions = (reportData: ReportData) =>
  reportData.categories.flatMap((category) => category.transactions || []);

const getMonthlyEquivalent = (amount: number, periodDays: number) =>
  periodDays > 0 ? (amount / periodDays) * DAYS_PER_MONTH : 0;

const makeScenario = (monthlyBaseline: number, basis: string): RecommendationScenario => ({
  amount: monthlyBaseline * ILLUSTRATIVE_REDUCTION,
  cadence: 'monthly',
  assumption: `Örnek varsayım: bu harcama temposunda %${ILLUSTRATIVE_REDUCTION * 100} azalma. Bu bir tahmin veya gerçekleşmiş tasarruf değildir.`,
  formula: `${formatCurrency(monthlyBaseline)} aylıklaştırılmış baz × %${ILLUSTRATIVE_REDUCTION * 100} (${basis})`,
});

/**
 * Generates evidence-led review prompts. Any currency scenario is an explicitly
 * illustrative monthly calculation, not a forecast or a promised saving.
 */
export const generateRecommendations = (reportData: ReportData): Recommendation[] => {
  if (!reportData?.categories?.length || reportData.totalSpent <= 0) return [];

  const period = getPeriodDayCounts(reportData.startDate, reportData.endDate);
  if (!period || period.total === 0) return [];

  const recommendations: Recommendation[] = [];
  const positiveCategories = reportData.categories
    .filter((category) => Number.isFinite(category.totalAmount) && category.totalAmount > 0)
    .sort((a, b) => b.totalAmount - a.totalAmount);
  const categoryTotal = positiveCategories.reduce((sum, category) => sum + category.totalAmount, 0);
  const transactions = getTransactions(reportData).filter(isEligibleExpense);
  const periodTransactions = transactions.filter((transaction) => {
    const date = parseCalendarDate(transaction.date);
    return date && date.getTime() >= period.startTimestamp && date.getTime() <= period.endTimestamp;
  });
  const hasTransactionDates = !reportData.sharedMode && transactions.length > 0 && periodTransactions.length === transactions.length;

  // Category concentration is based on category totals in the selected range.
  if (positiveCategories.length > 0 && categoryTotal > 0) {
    const topCategory = positiveCategories[0];
    const categoryShare = (topCategory.totalAmount / categoryTotal) * 100;

    if (categoryShare >= 30) {
      const monthlyBaseline = getMonthlyEquivalent(topCategory.totalAmount, period.total);
      recommendations.push({
        id: 'review_top_category',
        type: 'category_reduction',
        title: `${topCategory.categoryName} harcamasını gözden geçirin`,
        description: `Bu kategori, seçili dönemdeki kategori toplamının %${categoryShare.toFixed(0)}'ini oluşturuyor. Bu tek başına aşırı harcama anlamına gelmez; işlem ve bütçe bağlamını inceleyin.`,
        evidence: `Seçili dönem: ${formatCurrency(topCategory.totalAmount)} · kategori toplamının %${categoryShare.toFixed(1)}'i`,
        scenario: period.total >= 14
          ? makeScenario(monthlyBaseline, `seçili dönem toplamı / ${period.total} gün × 30,4375 gün/ay`)
          : undefined,
        actionSteps: [
          `${topCategory.categoryName} içindeki işlemleri ve satıcıları gözden geçirin`,
          'Tek seferlik veya zorunlu harcamaları düzenli harcamalardan ayırın',
          'Bir değişiklik planlıyorsanız hedef tutarı kendi koşullarınıza göre belirleyin',
        ],
        category: topCategory.categoryName,
      });
    }
  }

  // Recurring detection does not provide a reliable billing cadence, so avoid
  // adding inferred charges together or annualizing them.
  if (reportData.recurringItems && reportData.recurringItems.length > 0) {
    recommendations.push({
      id: 'review_recurring_payments',
      type: 'subscription_optimization',
      title: 'Düzenli ödeme örüntülerini doğrulayın',
      description: `${reportData.recurringItems.length} düzenli işlem örüntüsü bulundu. Bunlar doğrulanmış abonelik olmayabilir; ödeme aralığı net olmadığı için toplamı aylık veya yıllık tasarruf tutarına çevirmiyoruz.`,
      evidence: `${reportData.recurringItems.length} olası düzenli ödeme · dönem bilgisi doğrulanmadı`,
      actionSteps: [
        'Her satıcı için son işlem tarihlerini ve aralıklarını kontrol edin',
        'Gerçekten abonelik olanları ve kullanmaya devam ettiklerinizi işaretleyin',
        'İptal veya daha uygun plana geçiş kararını işlem bazında verin',
      ],
    });
  }

  // A relative threshold avoids assuming that a nominal amount is “small” for
  // every currency. The threshold and calculation are disclosed in the card.
  if (hasTransactionDates && periodTransactions.length >= 3) {
    const amounts = periodTransactions.map(transactionExpense).sort((a, b) => a - b);
    const middleIndex = Math.floor(amounts.length / 2);
    const median = amounts.length % 2 === 0
      ? (amounts[middleIndex - 1] + amounts[middleIndex]) / 2
      : amounts[middleIndex];
    const cutoff = median * 0.25;
    const smallTransactions = periodTransactions.filter((transaction) => transactionExpense(transaction) <= cutoff);
    const observedTotal = smallTransactions.reduce((sum, transaction) => sum + transactionExpense(transaction), 0);

    if (period.total >= 14 && smallTransactions.length >= 3 && observedTotal > 0) {
      const monthlyBaseline = getMonthlyEquivalent(observedTotal, period.total);
      recommendations.push({
        id: 'review_low_value_transactions',
        type: 'spending_cap',
        title: 'Düşük tutarlı işlemleri inceleyin',
        description: `${smallTransactions.length} işlem, bu dönemdeki ortanca harcama tutarının dörtte biri veya altında. Bu etiket yalnızca işlem boyutuna dayanır; gereksiz oldukları anlamına gelmez.`,
        evidence: `Seçili dönemde toplam ${formatCurrency(observedTotal)} · eşik: ${formatCurrency(cutoff)} / işlem`,
        scenario: makeScenario(monthlyBaseline, 'bu işlem grubunun seçili dönem toplamı / dönem günü × 30,4375 gün/ay'),
        actionSteps: [
          'İşlemleri zorunlu ve isteğe bağlı olarak ayırın',
          'Tekrarlayan küçük harcamalar içinden değiştirmek istediklerinizi seçin',
          'İsterseniz seçtiğiniz kalemler için kendi aylık limitinizi belirleyin',
        ],
      });
    }
  }

  // Compare weekend and weekday daily averages, never raw totals. The explicit
  // occurrence counts keep partial weeks visible and make sparse periods clear.
  if (hasTransactionDates && period.weekends >= 2 && period.weekdays >= 5) {
    let weekendSpend = 0;
    let weekdaySpend = 0;
    periodTransactions.forEach((transaction) => {
      const date = parseCalendarDate(transaction.date);
      if (!date) return;
      const amount = transactionExpense(transaction);
      const day = date.getUTCDay();
      if (day === 0 || day === 6) weekendSpend += amount;
      else weekdaySpend += amount;
    });

    const weekendAverage = weekendSpend / period.weekends;
    const weekdayAverage = weekdaySpend / period.weekdays;
    if (period.total >= 14 && weekdayAverage > 0 && weekendAverage > weekdayAverage * 1.25) {
      const monthlyWeekendBaseline = weekendAverage * (DAYS_PER_MONTH * 2 / 7);
      recommendations.push({
        id: 'review_weekend_pace',
        type: 'spending_cap',
        title: 'Hafta sonu günlük harcama hızını karşılaştırın',
        description: `Seçili dönemde hafta sonu günlük ortalaması ${formatCurrency(weekendAverage)}, hafta içi günlük ortalaması ${formatCurrency(weekdayAverage)}. Karşılaştırma işlem tarihli harcamalara dayanır ve tek başına bir sorun göstermez.`,
        evidence: `${period.weekends} hafta sonu günü · ${period.weekdays} hafta içi günü · günlük ortalamalar`,
        scenario: makeScenario(monthlyWeekendBaseline, 'hafta sonu günlük ortalaması × ayda ortalama 2/7 gün × 30,4375 gün/ay'),
        actionSteps: [
          'Hafta sonu harcamalarını zorunlu ve isteğe bağlı olarak ayırın',
          'Değiştirmek istediğiniz kalemleri seçin; tüm hafta sonu harcamalarını aynı kabul etmeyin',
          'Bir limit belirleyecekseniz kendi planınıza göre ayarlayın',
        ],
      });
    }
  }

  // Normalize the selected range to a common monthly basis before comparing it
  // with the historical monthly average. This is a pace comparison, not a forecast.
  if (period.total >= 14 && reportData.historicalMonthlyAverage && reportData.historicalMonthlyAverage > 0) {
    const monthlyPace = getMonthlyEquivalent(reportData.totalSpent, period.total);
    const difference = monthlyPace - reportData.historicalMonthlyAverage;
    const relativeDifference = difference / reportData.historicalMonthlyAverage;

    if (Math.abs(relativeDifference) >= 0.1) {
      recommendations.push({
        id: 'compare_historical_monthly_pace',
        type: 'budget_allocation',
        title: difference > 0 ? 'Aylık harcama hızını geçmiş ortalamayla karşılaştırın' : 'Daha düşük harcama hızının nedenini inceleyin',
        description: `Seçili dönemin günlük harcama hızı 30,4375 güne uyarlanarak ${formatCurrency(monthlyPace)} / ay karşılığı verdi. Raporlanan tarihsel aylık ortalama ${formatCurrency(reportData.historicalMonthlyAverage)}. Bu yalnızca dönem hızı karşılaştırmasıdır; ay sonu tahmini değildir.`,
        evidence: `Aylıklaştırılmış dönem hızı ile tarihsel ortalama arasındaki fark: ${formatCurrency(Math.abs(difference))} (${Math.abs(relativeDifference * 100).toFixed(0)}%)`,
        actionSteps: [
          'Seçili tarih aralığını ve tarihsel karşılaştırmanın kapsadığı ayları kontrol edin',
          'Büyük veya tek seferlik işlemleri günlük harcama hızından ayrı değerlendirin',
          'Bir değişiklik gerekiyorsa bütçeyi kendi gelir ve yükümlülüklerinize göre düzenleyin',
        ],
      });
    }
  }

  // Avoid adding overlapping “top three” reduction estimates. A review prompt
  // without an invented currency outcome is more actionable and less misleading.
  if (positiveCategories.length >= 3 && !recommendations.some((item) => item.id === 'review_top_category')) {
    const topThree = positiveCategories.slice(0, 3);
    const topThreeAmount = topThree.reduce((sum, category) => sum + category.totalAmount, 0);
    recommendations.push({
      id: 'review_largest_categories',
      type: 'category_reduction',
      title: 'En yüksek üç kategoriyi birlikte inceleyin',
      description: `Bu kategoriler seçili dönemde toplam ${formatCurrency(topThreeAmount)} harcama içeriyor. Kategoriler arasında ortak bir bütçe planı kurmadan önce dönem ve zorunlu gider etkisini gözden geçirin.`,
      evidence: topThree.map((category) => `${category.categoryName}: ${formatCurrency(category.totalAmount)}`).join(' · '),
      actionSteps: [
        'Her kategorinin seçili dönem tutarını ve varsa bütçesini karşılaştırın',
        'Tek seferlik ve düzenli giderleri ayırın',
        'Bir limit belirlemeden önce zorunlu giderleri koruyun',
      ],
    });
  }

  // Keep generation order as rule priority. Illustrative amounts are not used to
  // imply that one recommendation is more valuable or more likely than another.
  return recommendations.slice(0, 5);
};
