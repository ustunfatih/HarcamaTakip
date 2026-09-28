import type {
  AccountSnapshot,
  AnomalyTimelineEvent,
  CategoryExplanation,
  ExpandedScheduledTransaction,
  FixedCostDriftInsight,
  FuturePaymentMonth,
  HouseholdMemberComparison,
  MerchantBehaviorInsight,
  MonthlyIntelligence,
  MonthlyNarrativeReport,
  ReportData,
  SpendingDriverInsight,
  SpendingTempoInsight,
  YNABTransaction,
} from '../types';
import {
  classifyTransaction,
  getCategoryComparisonKey,
  normalizeReportTransactions,
  payeeIdentityKey,
} from './transactionSemantics.js';

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
});

const FLAG_LABELS: Record<string, string> = {
  orange: 'Barış',
  purple: 'Şengül',
  fatih: 'Fatih',
};

type GroupScope = 'category' | 'merchant';

type GroupStats = {
  id: string;
  label: string;
  amount: number;
  count: number;
  categories: Set<string>;
  merchants: Set<string>;
};

type BuildInput = {
  reportData: ReportData;
  selectedTransactions: YNABTransaction[];
  previousTransactions: YNABTransaction[];
  historyTransactions: YNABTransaction[];
  scheduledTransactions: ExpandedScheduledTransaction[];
  futurePaymentsByMonth: FuturePaymentMonth[];
  accountSnapshots: AccountSnapshot[];
  selectedFlag?: string;
  previousComparisonAvailable?: boolean;
  previousPeriodDays?: number;
  previousPeriodStartDate?: string;
  referenceDate?: Date;
};

const formatMoney = (amount: number, symbol = '₺') => `${symbol}${moneyFormatter.format(Math.round(amount))}`;

const parseDate = (dateString: string): Date => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

const calendarDay = (value: string | Date): number | null => {
  let year: number;
  let month: number;
  let day: number;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    year = value.getFullYear();
    month = value.getMonth() + 1;
    day = value.getDate();
  } else {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      year = Number(dateOnly[1]);
      month = Number(dateOnly[2]);
      day = Number(dateOnly[3]);
    } else {
      const instant = new Date(value);
      if (Number.isNaN(instant.getTime())) return null;
      year = instant.getFullYear();
      month = instant.getMonth() + 1;
      day = instant.getDate();
    }
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / 86_400_000;
};

const inclusiveDays = (startDate: string, endDate: string): number => {
  const diff = parseDate(endDate).getTime() - parseDate(startDate).getTime();
  return Math.max(1, Math.round(diff / 86_400_000) + 1);
};

const isExpense = (transaction: YNABTransaction) => classifyTransaction(transaction) === 'expense';

const amountOf = (transaction: YNABTransaction) => Math.abs(transaction.amount) / 1000;

const getTransactionFlagKey = (transaction: YNABTransaction) => {
  const flagName = transaction.flag_name?.toLowerCase() || '';
  if (['bonus', 'mastercard', 'amex'].includes(flagName)) return 'fatih';
  return transaction.flag_color || 'unassigned';
};

const groupTransactions = (
  transactions: YNABTransaction[],
  scope: GroupScope,
  merchantIdentity: 'stable' | 'name' = 'stable',
): Map<string, GroupStats> => {
  const groups = new Map<string, GroupStats>();
  transactions.filter(isExpense).forEach((transaction) => {
    const label = scope === 'category'
      ? transaction.category_name || 'Kategorisiz'
      : transaction.payee_name || 'Bilinmeyen Satıcı';
    const identity = scope === 'category'
      ? getCategoryComparisonKey(transaction.category_id, label)
      : merchantIdentity === 'name'
        ? payeeIdentityKey({ ...transaction, payee_id: null })
        : payeeIdentityKey(transaction);
    const id = `${scope}:${identity}`;
    const current = groups.get(id) ?? {
      id,
      label,
      amount: 0,
      count: 0,
      categories: new Set<string>(),
      merchants: new Set<string>(),
    };
    current.amount += amountOf(transaction);
    current.count += 1;
    current.categories.add(transaction.category_name || 'Kategorisiz');
    current.merchants.add(transaction.payee_name || 'Bilinmeyen Satıcı');
    groups.set(id, current);
  });
  return groups;
};

const buildSpendingDrivers = (
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  symbol: string
): SpendingDriverInsight[] => {
  const makeDrivers = (scope: GroupScope) => {
    const current = groupTransactions(selectedTransactions, scope);
    const previous = groupTransactions(previousTransactions, scope);
    const keys = new Set([...current.keys(), ...previous.keys()]);

    return Array.from(keys).map((key) => {
      const now = current.get(key);
      const before = previous.get(key);
      const currentAmount = now?.amount || 0;
      const previousAmount = before?.amount || 0;
      const deltaAmount = currentAmount - previousAmount;
      if (Math.abs(deltaAmount) < 100) return null;
      const label = now?.label || before?.label || 'Bilinmeyen';
      const deltaPct = previousAmount > 0 ? (deltaAmount / previousAmount) * 100 : null;
      return {
        id: key,
        label,
        scope,
        currentAmount,
        previousAmount,
        deltaAmount,
        deltaPct,
        transactionCount: now?.count || 0,
        explanation: deltaAmount >= 0
          ? `${label} bu dönemde ${formatMoney(Math.abs(deltaAmount), symbol)} daha fazla baskı yarattı.`
          : `${label} tarafında ${formatMoney(Math.abs(deltaAmount), symbol)} gevşeme var.`,
      } satisfies SpendingDriverInsight;
    }).filter((driver): driver is SpendingDriverInsight => Boolean(driver));
  };

  return [...makeDrivers('category'), ...makeDrivers('merchant')]
    .sort((left, right) => Math.abs(right.deltaAmount) - Math.abs(left.deltaAmount))
    .slice(0, 10);
};

const buildMerchantBehavior = (
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  historyTransactions: YNABTransaction[],
  symbol: string
): MerchantBehaviorInsight[] => {
  const current = groupTransactions(selectedTransactions, 'merchant');
  const previous = groupTransactions(previousTransactions, 'merchant');
  const history = groupTransactions(historyTransactions, 'merchant');

  return Array.from(current.values())
    .map((merchant) => {
      const previousAmount = previous.get(merchant.id)?.amount || 0;
      const historicalAmount = history.get(merchant.id)?.amount || 0;
      const deltaAmount = merchant.amount - previousAmount;
      const averageAmount = merchant.count > 0 ? merchant.amount / merchant.count : 0;
      const categories = Array.from(merchant.categories).slice(0, 3);
      const behavior: MerchantBehaviorInsight['behavior'] =
        previousAmount === 0 && historicalAmount === 0
          ? 'new'
          : merchant.count >= 4 && averageAmount < Math.max(450, merchant.amount * 0.4)
            ? 'frequent'
            : merchant.count >= 3 && Math.abs(deltaAmount) < Math.max(100, merchant.amount * 0.15)
              ? 'recurring'
              : deltaAmount >= 0
                ? 'increased'
                : 'decreased';

      const behaviorText = {
        new: 'seçili dönemde ilk kez belirginleşti',
        increased: 'geçen döneme göre büyüdü',
        decreased: 'geçen döneme göre azaldı',
        frequent: `seçili dönemde ${merchant.count} işlemle sık göründü`,
        recurring: 'benzer tutarlarda tekrarlayan işlem örüntüsü gösteriyor; ödeme aralığı doğrulanmadı',
      }[behavior];

      return {
        id: merchant.id,
        merchantName: merchant.label,
        totalAmount: merchant.amount,
        previousAmount,
        deltaAmount,
        transactionCount: merchant.count,
        averageAmount,
        categories,
        behavior,
        explanation: `${merchant.label} ${behaviorText}; toplam etki ${formatMoney(merchant.amount, symbol)}.`,
      } satisfies MerchantBehaviorInsight;
    })
    .filter((merchant) => merchant.totalAmount >= 250 || merchant.transactionCount >= 3)
    .sort((left, right) => {
      const behaviorWeight = (item: MerchantBehaviorInsight) => item.behavior === 'new' ? 2 : item.behavior === 'frequent' ? 1 : 0;
      return behaviorWeight(right) - behaviorWeight(left) || Math.abs(right.deltaAmount) - Math.abs(left.deltaAmount) || right.totalAmount - left.totalAmount;
    })
    .slice(0, 8);
};

const buildFixedCostDrift = (
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  scheduledTransactions: ExpandedScheduledTransaction[],
  symbol: string
): FixedCostDriftInsight[] => {
  // Expanded scheduled rows do not retain YNAB's payee_id yet, so this one
  // cross-source join must use the same normalized name fallback on both sides.
  const current = groupTransactions(selectedTransactions, 'merchant', 'name');
  const previous = groupTransactions(previousTransactions, 'merchant', 'name');
  const scheduledByMerchant = new Map<string, ExpandedScheduledTransaction[]>();

  scheduledTransactions
    .filter((transaction) => transaction.amount < 0)
    .forEach((transaction) => {
      const merchant = transaction.payee_name || 'Bilinmeyen Satıcı';
      const key = `merchant:${payeeIdentityKey({ payee_id: null, payee_name: merchant })}`;
      scheduledByMerchant.set(key, [...(scheduledByMerchant.get(key) || []), transaction]);
    });

  return Array.from(new Set([...current.keys(), ...scheduledByMerchant.keys()]))
    .map((key): FixedCostDriftInsight | null => {
      const now = current.get(key);
      const before = previous.get(key);
      const scheduled = scheduledByMerchant.get(key) || [];
      const currentAmount = now?.amount || scheduled.reduce((sum, item) => sum + Math.abs(item.amount) / 1000, 0);
      const previousAmount = before?.amount || 0;
      const deltaAmount = currentAmount - previousAmount;
      const firstScheduled = scheduled.sort((a, b) => a.date.localeCompare(b.date))[0];
      const merchantName = now?.label || firstScheduled?.payee_name || key.replace('merchant:', '') || 'Bilinmeyen Satıcı';
      const categoryName = firstScheduled?.category_name || Array.from(now?.categories || [])[0] || 'Kategorisiz';
      const cadence = firstScheduled?.frequency && firstScheduled.frequency !== 'never'
        ? 'zamanlanmış / tekrar eden'
        : now && now.count >= 2
          ? 'tekrar eden işlem davranışı'
          : 'sabit gider adayı';

      if (currentAmount < 300 && scheduled.length === 0) return null;
      if (scheduled.length === 0 && now && now.count < 2 && Math.abs(deltaAmount) < 150) return null;

      return {
        id: `fixed:${key}`,
        merchantName,
        categoryName,
        currentAmount,
        previousAmount,
        deltaAmount,
        cadence,
        nextDate: firstScheduled?.date,
        explanation: `${merchantName} ${cadence}; bu dönem etkisi ${formatMoney(currentAmount, symbol)}${deltaAmount ? `, fark ${formatMoney(Math.abs(deltaAmount), symbol)}` : ''}.`,
      } satisfies FixedCostDriftInsight;
    })
    .filter((item): item is FixedCostDriftInsight => Boolean(item))
    .sort((left, right) => Math.abs(right.deltaAmount) - Math.abs(left.deltaAmount) || right.currentAmount - left.currentAmount)
    .slice(0, 8);
};

const buildSpendingTempo = (
  reportData: ReportData,
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  symbol: string,
  referenceDate: Date,
  previousComparisonAvailable: boolean,
  comparablePreviousPeriodDays?: number,
): SpendingTempoInsight => {
  const start = parseDate(reportData.startDate);
  const startDay = calendarDay(reportData.startDate);
  const endDay = calendarDay(reportData.endDate);
  const todayDay = calendarDay(referenceDate);
  const totalDays = startDay !== null && endDay !== null && endDay >= startDay
    ? endDay - startDay + 1
    : inclusiveDays(reportData.startDate, reportData.endDate);
  const effectiveEndDay = endDay !== null && todayDay !== null ? Math.min(endDay, todayDay) : null;
  const elapsedDays = startDay !== null && effectiveEndDay !== null && effectiveEndDay >= startDay
    ? effectiveEndDay - startDay + 1
    : 0;
  // A future-dated row belongs to the selected calendar range, but it is not
  // observed spending yet and must not inflate the daily pace or its forecast.
  const observedExpenses = selectedTransactions.flatMap((transaction) => {
    if (!isExpense(transaction)) return [];
    const day = calendarDay(transaction.date);
    if (day === null || startDay === null || effectiveEndDay === null || day < startDay || day > effectiveEndDay) return [];
    return [{ transaction, day, amount: amountOf(transaction) }];
  });
  const selectedTotal = observedExpenses.reduce((sum, row) => sum + row.amount, 0);
  const previousTotal = previousTransactions.filter(isExpense).reduce((sum, transaction) => sum + amountOf(transaction), 0);
  const dailyAverage = elapsedDays > 0 ? selectedTotal / elapsedDays : 0;
  const comparisonType = reportData.comparisonConfig?.type || reportData.comparisonType;
  let previousPeriodDays = previousComparisonAvailable && Number.isFinite(comparablePreviousPeriodDays)
    ? Math.max(0, Math.floor(comparablePreviousPeriodDays || 0))
    : 0;
  if (previousPeriodDays === 0 && previousComparisonAvailable && comparisonType === 'daily') {
    const previousStart = new Date(start.getFullYear(), start.getMonth() - 1, 1);
    const previousEnd = new Date(start.getFullYear(), start.getMonth(), 0);
    previousPeriodDays = Math.round((previousEnd.getTime() - previousStart.getTime()) / 86_400_000) + 1;
  } else if (previousPeriodDays === 0 && previousComparisonAvailable && comparisonType === 'monthly') {
    const previousYear = start.getFullYear() - 1;
    previousPeriodDays = Math.round(
      (new Date(previousYear + 1, 0, 1).getTime() - new Date(previousYear, 0, 1).getTime()) / 86_400_000,
    );
  }
  const previousDailyAverage = previousPeriodDays > 0 ? previousTotal / previousPeriodDays : null;
  const projectedTotal = elapsedDays > 0 ? dailyAverage * totalDays : 0;
  const tempoPct = elapsedDays > 0 && previousDailyAverage !== null && previousDailyAverage > 0
    ? ((dailyAverage - previousDailyAverage) / previousDailyAverage) * 100
    : null;
  const dailyTotals = new Map<string, number>();
  let weekendTotal = 0;

  observedExpenses.forEach(({ transaction, day, amount }) => {
    const dateKey = new Date(day * 86_400_000).toISOString().slice(0, 10);
    dailyTotals.set(dateKey, (dailyTotals.get(dateKey) || 0) + amount);
    const weekday = new Date(day * 86_400_000).getUTCDay();
    if (weekday === 0 || weekday === 6) weekendTotal += amount;
  });

  const highestDayEntry = Array.from(dailyTotals.entries()).sort((a, b) => b[1] - a[1])[0];
  const weekendSharePct = selectedTotal > 0 ? (weekendTotal / selectedTotal) * 100 : 0;
  const status: SpendingTempoInsight['status'] = tempoPct !== null && tempoPct > 20 ? 'fast' : tempoPct !== null && tempoPct < -10 ? 'calm' : 'steady';

  return {
    elapsedDays,
    totalDays,
    dailyAverage,
    projectedTotal,
    previousDailyAverage,
    tempoPct,
    weekendSharePct,
    highestDay: highestDayEntry ? { date: highestDayEntry[0], amount: highestDayEntry[1] } : undefined,
    status,
    explanation: status === 'fast'
      ? `Seçili dönemdeki günlük hız 30,4375 günlük aya uyarlandığında yaklaşık ${formatMoney(dailyAverage * 30.4375, symbol)} / ay karşılığı veriyor. Bu dönem hızı karşılaştırmasıdır; ay sonu tahmini değildir.`
      : status === 'calm'
        ? `Seçili dönemin günlük harcama ortalaması önceki karşılaştırma döneminden düşük. Bu değişim tek başına tasarrufun nedenini göstermez.`
        : elapsedDays === 0
          ? 'Seçili aralık için henüz geçmiş takvim günü yok; harcama hızı hesaplanmadı.'
          : previousDailyAverage === null
            ? `Seçili dönemdeki günlük harcama ortalaması ${formatMoney(dailyAverage, symbol)}; bu aralık için önceki karşılaştırma oluşturulmadı.`
            : previousDailyAverage === 0
              ? `Seçili dönemde günlük ortalama ${formatMoney(dailyAverage, symbol)}; karşılaştırma döneminde gider işlemi olmadığı için değişim oranı hesaplanamadı.`
              : `Seçili dönemdeki günlük harcama ortalaması ${formatMoney(dailyAverage, symbol)}; karşılaştırma döneminin günlük ortalaması ${formatMoney(previousDailyAverage, symbol)}.`,
  };
};

const buildAnomalyTimeline = (
  selectedTransactions: YNABTransaction[],
  previousTransactions: YNABTransaction[],
  tempo: SpendingTempoInsight,
  fixedCostDrift: FixedCostDriftInsight[],
  reportData: ReportData,
  symbol: string,
  referenceDate: Date,
  previousPeriodStartDate?: string,
): AnomalyTimelineEvent[] => {
  const startDay = calendarDay(reportData.startDate);
  const endDay = calendarDay(reportData.endDate);
  const todayDay = calendarDay(referenceDate);
  const observedEndDay = endDay !== null && todayDay !== null ? Math.min(endDay, todayDay) : null;
  const selectedExpenses = selectedTransactions.filter((transaction) => {
    if (!isExpense(transaction) || startDay === null || observedEndDay === null) return false;
    const day = calendarDay(transaction.date);
    return day !== null && day >= startDay && day <= observedEndDay;
  });
  const previousStartDay = previousPeriodStartDate ? calendarDay(previousPeriodStartDate) : null;
  const matchedPreviousTransactions = previousStartDay === null
    ? []
    : previousTransactions.filter((transaction) => {
      if (!isExpense(transaction)) return false;
      const day = calendarDay(transaction.date);
      return day !== null && day >= previousStartDay && day < previousStartDay + tempo.elapsedDays;
    });
  const observedDrivers = tempo.elapsedDays > 0 && previousStartDay !== null
    ? buildSpendingDrivers(selectedExpenses, matchedPreviousTransactions, symbol)
    : [];
  const dailyAverage = tempo.dailyAverage;
  const observedTotal = dailyAverage * tempo.elapsedDays;
  const observedThroughDate = observedEndDay === null
    ? reportData.endDate
    : new Date(observedEndDay * 86_400_000).toISOString().slice(0, 10);
  const events: AnomalyTimelineEvent[] = [];

  selectedExpenses
    .filter((transaction) => tempo.elapsedDays > 0 && dailyAverage > 0 && amountOf(transaction) > Math.max(1_000, dailyAverage * 1.8))
    .sort((left, right) => amountOf(right) - amountOf(left))
    .slice(0, 4)
    .forEach((transaction) => {
      const amount = amountOf(transaction);
      events.push({
        id: `large:${transaction.id}`,
        date: transaction.date,
        type: 'large_transaction',
        title: `${transaction.payee_name || 'Büyük işlem'} dikkat çekiyor`,
        description: `${formatMoney(amount, symbol)} tutarındaki işlem günlük ortalamanın belirgin üzerinde.`,
        amount,
        severity: amount > dailyAverage * 3 ? 'high' : 'watch',
      });
    });

  observedDrivers
    .filter((driver) => driver.scope === 'category' && driver.previousAmount > 0 && driver.deltaAmount > Math.max(500, observedTotal * 0.08))
    .slice(0, 3)
    .forEach((driver) => {
      events.push({
        id: `driver:${driver.id}`,
        date: observedThroughDate,
        type: 'category_spike',
        title: `${driver.label} kategorisi sıçradı`,
        description: driver.explanation,
        amount: driver.deltaAmount,
        severity: driver.deltaAmount > observedTotal * 0.18 ? 'high' : 'watch',
      });
    });

  if (tempo.highestDay) {
    events.push({
      id: `tempo:${tempo.highestDay.date}`,
      date: tempo.highestDay.date,
      type: 'tempo_spike',
      title: 'Seçili dönemin en yoğun harcama günü',
      description: `${dateFormatter.format(parseDate(tempo.highestDay.date))} günü toplam ${formatMoney(tempo.highestDay.amount, symbol)} harcandı.`,
      amount: tempo.highestDay.amount,
      severity: tempo.highestDay.amount > dailyAverage * 2 ? 'watch' : 'info',
    });
  }

  fixedCostDrift
    .filter((item) => item.nextDate)
    .slice(0, 2)
    .forEach((item) => {
      events.push({
        id: `scheduled:${item.id}`,
        date: item.nextDate!,
        type: 'scheduled_pressure',
        title: `${item.merchantName} yaklaşan sabit gider`,
        description: item.explanation,
        amount: item.currentAmount,
        severity: item.currentAmount > 1_500 ? 'watch' : 'info',
      });
    });

  return events.sort((left, right) => left.date.localeCompare(right.date)).slice(0, 10);
};

const buildHouseholdComparison = (selectedTransactions: YNABTransaction[]): HouseholdMemberComparison[] => {
  const groups = new Map<string, {
    total: number;
    count: number;
    categories: Map<string, { name: string; amount: number }>;
    merchants: Map<string, { name: string; amount: number }>;
  }>();

  selectedTransactions.filter(isExpense).forEach((transaction) => {
    const key = getTransactionFlagKey(transaction);
    const current = groups.get(key) ?? { total: 0, count: 0, categories: new Map(), merchants: new Map() };
    const amount = amountOf(transaction);
    current.total += amount;
    current.count += 1;
    const category = transaction.category_name || 'Kategorisiz';
    const merchant = transaction.payee_name || 'Bilinmeyen Satıcı';
    const categoryKey = getCategoryComparisonKey(transaction.category_id, category);
    const categoryTotal = current.categories.get(categoryKey) || { name: category, amount: 0 };
    categoryTotal.amount += amount;
    current.categories.set(categoryKey, categoryTotal);
    const merchantKey = payeeIdentityKey(transaction);
    const merchantTotal = current.merchants.get(merchantKey) || { name: merchant, amount: 0 };
    merchantTotal.amount += amount;
    current.merchants.set(merchantKey, merchantTotal);
    groups.set(key, current);
  });

  const total = Array.from(groups.values()).reduce((sum, group) => sum + group.total, 0);
  return Array.from(groups.entries())
    .map(([id, group]) => ({
      id,
      label: FLAG_LABELS[id] || (id === 'unassigned' ? 'Etiketsiz' : id),
      totalAmount: group.total,
      transactionCount: group.count,
      sharePct: total > 0 ? (group.total / total) * 100 : 0,
      topCategoryName: Array.from(group.categories.values()).sort((a, b) => b.amount - a.amount)[0]?.name,
      topMerchantName: Array.from(group.merchants.values()).sort((a, b) => b.amount - a.amount)[0]?.name,
    }))
    .sort((left, right) => right.totalAmount - left.totalAmount);
};

const buildCategoryExplanations = (
  reportData: ReportData,
  previousTransactions: YNABTransaction[],
  symbol: string
): CategoryExplanation[] => {
  const previousByCategory = groupTransactions(previousTransactions, 'category');

  return reportData.categories.slice(0, 12).map((category) => {
    const topMerchants = new Map<string, { amount: number; count: number; name: string }>();
    category.transactions.forEach((transaction) => {
      const merchant = transaction.payee_name || 'Bilinmeyen Satıcı';
      const merchantKey = payeeIdentityKey(transaction);
      const current = topMerchants.get(merchantKey) || { amount: 0, count: 0, name: merchant };
      current.amount += amountOf(transaction);
      current.count += 1;
      topMerchants.set(merchantKey, current);
    });
    const categoryId = category.categoryId === category.categoryName ? null : category.categoryId;
    const categoryKey = getCategoryComparisonKey(categoryId, category.categoryName);
    const previous = previousByCategory.get(`category:${categoryKey}`)?.amount || 0;
    const deltaAmount = category.totalAmount - previous;
    const averageTransaction = category.transactions.length > 0 ? category.totalAmount / category.transactions.length : 0;
    const merchantRows = Array.from(topMerchants.entries())
      .map(([, value]) => ({ merchantName: value.name, amount: value.amount, count: value.count }))
      .sort((left, right) => right.amount - left.amount)
      .slice(0, 4);
    const primaryMerchant = merchantRows[0];

    return {
      categoryId: category.categoryId,
      categoryName: category.categoryName,
      totalAmount: category.totalAmount,
      previousAmount: previous,
      deltaAmount,
      transactionCount: category.transactions.length,
      averageTransaction,
      topMerchants: merchantRows,
      explanation: previous > 0
        ? `${category.categoryName} ${deltaAmount >= 0 ? formatMoney(Math.abs(deltaAmount), symbol) + ' arttı' : formatMoney(Math.abs(deltaAmount), symbol) + ' azaldı'}; ana satıcı ${primaryMerchant?.merchantName || 'belirgin değil'}.`
        : `${category.categoryName} bu dönemde ${formatMoney(category.totalAmount, symbol)} ile görünür hale geldi; ana satıcı ${primaryMerchant?.merchantName || 'belirgin değil'}.`,
    };
  });
};

const buildNarrative = (
  reportData: ReportData,
  drivers: SpendingDriverInsight[],
  merchants: MerchantBehaviorInsight[],
  tempo: SpendingTempoInsight,
  fixedCostDrift: FixedCostDriftInsight[],
  symbol: string
): MonthlyNarrativeReport => {
  const periodLabel = `${dateFormatter.format(parseDate(reportData.startDate))} - ${dateFormatter.format(parseDate(reportData.endDate))}`;
  const observedTotal = tempo.dailyAverage * tempo.elapsedDays;
  const periodSpendSummary = tempo.elapsedDays === tempo.totalDays && tempo.elapsedDays > 0
    ? `${periodLabel} döneminde toplam ${formatMoney(reportData.totalSpent, symbol)} harcandı.`
    : tempo.elapsedDays > 0
      ? `${periodLabel} aralığında bugüne kadar ${formatMoney(observedTotal, symbol)} gözlenen gider kaydedildi.`
      : `${periodLabel} aralığında henüz geçmiş takvim günü bulunmadığından harcama toplamı raporlanmadı.`;
  const tempoForecastText = tempo.elapsedDays > 0
    ? `Seçili dönem sonunda temponun karşılığı ${formatMoney(tempo.projectedTotal, symbol)}. Bu ay sonu tahmini değildir.`
    : 'Henüz geçmiş takvim günü olmadığından harcama temposu tahmini oluşturulmadı.';
  const topDriver = drivers.find((driver) => driver.deltaAmount > 0);
  const topMerchant = merchants[0];
  const fixedTotal = fixedCostDrift.reduce((sum, item) => sum + item.currentAmount, 0);
  const executiveSummary = `${periodSpendSummary} ${tempo.explanation}`;
  const keyTakeaway = topDriver
    ? `Dönemin ana hikayesi ${topDriver.label}: ${topDriver.explanation}`
    : 'Dönemde tek bir harcama kaleminin toplamı belirgin biçimde sürüklediği görülmüyor.';
  const spendingStory = topMerchant
    ? `${topMerchant.merchantName} satıcı davranışı öne çıkıyor: ${topMerchant.explanation}`
    : 'Satıcı tarafında tek başına tabloyu domine eden belirgin bir davranış görünmüyor.';
  const actionFocus = fixedTotal > 0
    ? `Sabit ve tekrar eden giderlerde görünen ${formatMoney(fixedTotal, symbol)} etkiyi sonraki dönemin başında kontrol etmek faydalı olabilir.`
    : topDriver
      ? `${topDriver.label} detayını kategori ekranında açıp en büyük satıcıları kontrol etmek en hızlı içgörü sağlar.`
      : 'Bu dönem için harcama temposunu ve yeni satıcıları izlemek faydalı olabilir.';

  return {
    title: 'Dönem Anlatı Raporu',
    periodLabel,
    executiveSummary,
    keyTakeaway,
    spendingStory,
    actionFocus,
    bulletHighlights: [
      periodSpendSummary,
      topDriver ? `En büyük değişim ${topDriver.label} tarafında.` : 'Büyük değişim sürücüsü sınırlı.',
      topMerchant ? `Satıcı tarafında ${topMerchant.merchantName} öne çıkıyor.` : 'Satıcı tarafında belirgin bir örüntü bulunamadı.',
      tempoForecastText,
    ],
  };
};

export const buildMonthlyIntelligence = ({
  reportData,
  selectedTransactions,
  previousTransactions,
  historyTransactions,
  scheduledTransactions,
  futurePaymentsByMonth,
  accountSnapshots,
  selectedFlag,
  previousComparisonAvailable = false,
  previousPeriodDays,
  previousPeriodStartDate,
  referenceDate,
}: BuildInput): MonthlyIntelligence => {
  const now = referenceDate ?? new Date();
  const symbol = reportData.currencySymbol || '₺';
  const normalizedSelectedTransactions = normalizeReportTransactions(selectedTransactions);
  const normalizedPreviousTransactions = normalizeReportTransactions(previousTransactions);
  const normalizedHistoryTransactions = normalizeReportTransactions(historyTransactions);
  const spendingDrivers = buildSpendingDrivers(normalizedSelectedTransactions, normalizedPreviousTransactions, symbol);
  const merchantBehavior = buildMerchantBehavior(normalizedSelectedTransactions, normalizedPreviousTransactions, normalizedHistoryTransactions, symbol);
  const fixedCostDrift = buildFixedCostDrift(normalizedSelectedTransactions, normalizedPreviousTransactions, scheduledTransactions, symbol);
  const spendingTempo = buildSpendingTempo(
    reportData,
    normalizedSelectedTransactions,
    normalizedPreviousTransactions,
    symbol,
    now,
    previousComparisonAvailable,
    previousPeriodDays,
  );
  const anomalyTimeline = buildAnomalyTimeline(
    normalizedSelectedTransactions,
    normalizedPreviousTransactions,
    spendingTempo,
    fixedCostDrift,
    reportData,
    symbol,
    now,
    previousPeriodStartDate,
  );
  const householdComparison = buildHouseholdComparison(normalizedSelectedTransactions);
  const categoryExplanations = buildCategoryExplanations(reportData, normalizedPreviousTransactions, symbol);
  const narrative = buildNarrative(reportData, spendingDrivers, merchantBehavior, spendingTempo, fixedCostDrift, symbol);
  const startDay = calendarDay(now);
  const in30Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
  const endDay = calendarDay(in30Days);
  const upcoming30 = scheduledTransactions.filter((transaction) => {
    const dateDay = calendarDay(transaction.date);
    return transaction.amount < 0
      && startDay !== null
      && endDay !== null
      && dateDay !== null
      && dateDay >= startDay
      && dateDay <= endDay;
  });
  const next30DaysTotal = upcoming30.reduce((sum, transaction) => sum + Math.abs(transaction.amount) / 1000, 0);
  const heaviestMonth = [...futurePaymentsByMonth].sort((left, right) => right.total - left.total)[0];
  const totalBalance = accountSnapshots.reduce((sum, account) => sum + account.balance, 0);
  const cashBalance = accountSnapshots.filter((account) => account.balance > 0).reduce((sum, account) => sum + account.balance, 0);
  const debtBalance = Math.abs(accountSnapshots.filter((account) => account.balance < 0).reduce((sum, account) => sum + account.balance, 0));
  const unclearedTotal = accountSnapshots.reduce((sum, account) => sum + Math.abs(account.unclearedBalance), 0);
  const warningCount = accountSnapshots.filter((account) => account.balance < 0 || Math.abs(account.unclearedBalance) > 500).length;

  return {
    generatedAt: now.toISOString(),
    narrative,
    spendingDrivers,
    merchantBehavior,
    fixedCostDrift,
    anomalyTimeline,
    spendingTempo,
    // The selected transactions are already flag-filtered. A household share
    // from that subset would misleadingly assign the selected person 100%.
    householdComparison: selectedFlag ? [] : householdComparison,
    categoryExplanations,
    scheduledCommand: {
      next30DaysTotal,
      upcomingCount: upcoming30.length,
      recurringCount: scheduledTransactions.filter((transaction) => transaction.amount < 0 && transaction.isRecurring).length,
      heaviestMonth,
      pressureText: heaviestMonth
        ? `${heaviestMonth.label} zamanlanmış giderlerde ${formatMoney(heaviestMonth.total, symbol)} ile en yoğun ay görünüyor.`
        : 'Zamanlanmış gider baskısı için yeterli veri yok.',
    },
    accountHealth: {
      totalBalance,
      cashBalance,
      debtBalance,
      unclearedTotal,
      accountCount: accountSnapshots.length,
      warningCount,
      summary: `${accountSnapshots.length} hesapta toplam bakiye ${formatMoney(totalBalance, symbol)}. Temizlenmemiş hareket etkisi ${formatMoney(unclearedTotal, symbol)} seviyesinde.`,
    },
  };
};
