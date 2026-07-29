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
  referenceDate?: Date;
};

const formatMoney = (amount: number, symbol = '₺') => `${symbol}${moneyFormatter.format(Math.round(amount))}`;

const parseDate = (dateString: string): Date => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

const inclusiveDays = (startDate: string, endDate: string): number => {
  const diff = parseDate(endDate).getTime() - parseDate(startDate).getTime();
  return Math.max(1, Math.round(diff / 86_400_000) + 1);
};

const isExpense = (transaction: YNABTransaction) =>
  transaction.amount < 0 && !transaction.transfer_account_id && !transaction.deleted;

const amountOf = (transaction: YNABTransaction) => Math.abs(transaction.amount) / 1000;

const getTransactionFlagKey = (transaction: YNABTransaction) => {
  const flagName = transaction.flag_name?.toLowerCase() || '';
  if (['bonus', 'mastercard', 'amex'].includes(flagName)) return 'fatih';
  return transaction.flag_color || 'unassigned';
};

const groupTransactions = (transactions: YNABTransaction[], scope: GroupScope): Map<string, GroupStats> => {
  const groups = new Map<string, GroupStats>();
  transactions.filter(isExpense).forEach((transaction) => {
    const label = scope === 'category'
      ? transaction.category_name || 'Kategorisiz'
      : transaction.payee_name || 'Bilinmeyen Satıcı';
    const id = `${scope}:${label.toLowerCase()}`;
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
        new: 'bu ay ilk kez belirginleşti',
        increased: 'geçen döneme göre büyüdü',
        decreased: 'geçen döneme göre azaldı',
        frequent: 'sık küçük harcama davranışı gösteriyor',
        recurring: 'düzenli bir alışkanlık gibi görünüyor',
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
  const current = groupTransactions(selectedTransactions, 'merchant');
  const previous = groupTransactions(previousTransactions, 'merchant');
  const scheduledByMerchant = new Map<string, ExpandedScheduledTransaction[]>();

  scheduledTransactions
    .filter((transaction) => transaction.amount < 0)
    .forEach((transaction) => {
      const merchant = transaction.payee_name || 'Bilinmeyen Satıcı';
      const key = `merchant:${merchant.toLowerCase()}`;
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
  referenceDate: Date
): SpendingTempoInsight => {
  const totalDays = inclusiveDays(reportData.startDate, reportData.endDate);
  const today = referenceDate;
  const end = parseDate(reportData.endDate);
  const effectiveEnd = today < end ? today : end;
  const elapsedDays = Math.min(totalDays, Math.max(1, Math.round((effectiveEnd.getTime() - parseDate(reportData.startDate).getTime()) / 86_400_000) + 1));
  const selectedTotal = selectedTransactions.filter(isExpense).reduce((sum, transaction) => sum + amountOf(transaction), 0);
  const previousTotal = previousTransactions.filter(isExpense).reduce((sum, transaction) => sum + amountOf(transaction), 0);
  const dailyAverage = selectedTotal / elapsedDays;
  const previousDailyAverage = previousTotal / totalDays;
  const projectedTotal = dailyAverage * totalDays;
  const tempoPct = previousDailyAverage > 0 ? ((dailyAverage - previousDailyAverage) / previousDailyAverage) * 100 : null;
  const dailyTotals = new Map<string, number>();
  let weekendTotal = 0;

  selectedTransactions.filter(isExpense).forEach((transaction) => {
    const amount = amountOf(transaction);
    dailyTotals.set(transaction.date, (dailyTotals.get(transaction.date) || 0) + amount);
    const day = parseDate(transaction.date).getDay();
    if (day === 0 || day === 6) weekendTotal += amount;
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
      ? `Harcama temposu hızlanmış görünüyor; mevcut hız ay sonunu yaklaşık ${formatMoney(projectedTotal, symbol)} seviyesine taşır.`
      : status === 'calm'
        ? `Bu dönem tempo daha sakin; mevcut hız korunursa ay sonu baskısı azalır.`
        : `Harcama temposu geçen dönemle benzer; günlük ortalama ${formatMoney(dailyAverage, symbol)} seviyesinde.`,
  };
};

const buildAnomalyTimeline = (
  selectedTransactions: YNABTransaction[],
  drivers: SpendingDriverInsight[],
  tempo: SpendingTempoInsight,
  fixedCostDrift: FixedCostDriftInsight[],
  reportData: ReportData,
  symbol: string
): AnomalyTimelineEvent[] => {
  const selectedExpenses = selectedTransactions.filter(isExpense);
  const dailyAverage = tempo.dailyAverage || (reportData.totalSpent / Math.max(1, tempo.elapsedDays));
  const events: AnomalyTimelineEvent[] = [];

  selectedExpenses
    .filter((transaction) => amountOf(transaction) > Math.max(1_000, dailyAverage * 1.8))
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

  drivers
    .filter((driver) => driver.scope === 'category' && driver.deltaAmount > Math.max(500, reportData.totalSpent * 0.08))
    .slice(0, 3)
    .forEach((driver) => {
      events.push({
        id: `driver:${driver.id}`,
        date: reportData.endDate,
        type: 'category_spike',
        title: `${driver.label} kategorisi sıçradı`,
        description: driver.explanation,
        amount: driver.deltaAmount,
        severity: driver.deltaAmount > reportData.totalSpent * 0.18 ? 'high' : 'watch',
      });
    });

  if (tempo.highestDay) {
    events.push({
      id: `tempo:${tempo.highestDay.date}`,
      date: tempo.highestDay.date,
      type: 'tempo_spike',
      title: 'Ayın en yoğun harcama günü',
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
    categories: Map<string, number>;
    merchants: Map<string, number>;
  }>();

  selectedTransactions.filter(isExpense).forEach((transaction) => {
    const key = getTransactionFlagKey(transaction);
    const current = groups.get(key) ?? { total: 0, count: 0, categories: new Map(), merchants: new Map() };
    const amount = amountOf(transaction);
    current.total += amount;
    current.count += 1;
    const category = transaction.category_name || 'Kategorisiz';
    const merchant = transaction.payee_name || 'Bilinmeyen Satıcı';
    current.categories.set(category, (current.categories.get(category) || 0) + amount);
    current.merchants.set(merchant, (current.merchants.get(merchant) || 0) + amount);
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
      topCategoryName: Array.from(group.categories.entries()).sort((a, b) => b[1] - a[1])[0]?.[0],
      topMerchantName: Array.from(group.merchants.entries()).sort((a, b) => b[1] - a[1])[0]?.[0],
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
    const topMerchants = new Map<string, { amount: number; count: number }>();
    category.transactions.forEach((transaction) => {
      const merchant = transaction.payee_name || 'Bilinmeyen Satıcı';
      const current = topMerchants.get(merchant) || { amount: 0, count: 0 };
      current.amount += amountOf(transaction);
      current.count += 1;
      topMerchants.set(merchant, current);
    });
    const previous = previousByCategory.get(`category:${category.categoryName.toLowerCase()}`)?.amount || 0;
    const deltaAmount = category.totalAmount - previous;
    const averageTransaction = category.transactions.length > 0 ? category.totalAmount / category.transactions.length : 0;
    const merchantRows = Array.from(topMerchants.entries())
      .map(([merchantName, value]) => ({ merchantName, ...value }))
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
  const topDriver = drivers.find((driver) => driver.deltaAmount > 0);
  const topMerchant = merchants[0];
  const fixedTotal = fixedCostDrift.reduce((sum, item) => sum + item.currentAmount, 0);
  const executiveSummary = `${periodLabel} döneminde toplam ${formatMoney(reportData.totalSpent, symbol)} harcandı. ${tempo.explanation}`;
  const keyTakeaway = topDriver
    ? `Ayın ana hikayesi ${topDriver.label}: ${topDriver.explanation}`
    : 'Ayın ana hikayesi dengeli seyir; tek bir kalem toplamı aşırı sürüklemiyor.';
  const spendingStory = topMerchant
    ? `${topMerchant.merchantName} satıcı davranışı öne çıkıyor: ${topMerchant.explanation}`
    : 'Satıcı tarafında tek başına tabloyu domine eden belirgin bir davranış görünmüyor.';
  const actionFocus = fixedTotal > 0
    ? `Sabit ve tekrar eden giderlerde görünen ${formatMoney(fixedTotal, symbol)} etkiyi gelecek ayın başında kontrol etmek en faydalı takip olur.`
    : topDriver
      ? `${topDriver.label} detayını kategori ekranında açıp en büyük satıcıları kontrol etmek en hızlı içgörü sağlar.`
      : 'Bu ay için en faydalı takip, harcama temposunu ve yeni satıcıları izlemek olur.';

  return {
    title: 'Aylık Anlatı Raporu',
    periodLabel,
    executiveSummary,
    keyTakeaway,
    spendingStory,
    actionFocus,
    bulletHighlights: [
      `Toplam harcama ${formatMoney(reportData.totalSpent, symbol)}.`,
      topDriver ? `En büyük değişim ${topDriver.label} tarafında.` : 'Büyük değişim sürücüsü sınırlı.',
      topMerchant ? `Satıcı tarafında ${topMerchant.merchantName} öne çıkıyor.` : 'Satıcı dağılımı dengeli.',
      `Ay sonu temposu ${formatMoney(tempo.projectedTotal, symbol)} seviyesine işaret ediyor.`,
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
  referenceDate,
}: BuildInput): MonthlyIntelligence => {
  const now = referenceDate ?? new Date();
  const symbol = reportData.currencySymbol || '₺';
  const spendingDrivers = buildSpendingDrivers(selectedTransactions, previousTransactions, symbol);
  const merchantBehavior = buildMerchantBehavior(selectedTransactions, previousTransactions, historyTransactions, symbol);
  const fixedCostDrift = buildFixedCostDrift(selectedTransactions, previousTransactions, scheduledTransactions, symbol);
  const spendingTempo = buildSpendingTempo(reportData, selectedTransactions, previousTransactions, symbol, now);
  const anomalyTimeline = buildAnomalyTimeline(selectedTransactions, spendingDrivers, spendingTempo, fixedCostDrift, reportData, symbol);
  const householdComparison = buildHouseholdComparison(selectedTransactions);
  const categoryExplanations = buildCategoryExplanations(reportData, previousTransactions, symbol);
  const narrative = buildNarrative(reportData, spendingDrivers, merchantBehavior, spendingTempo, fixedCostDrift, symbol);
  const in30Days = new Date(now);
  in30Days.setDate(now.getDate() + 30);
  const upcoming30 = scheduledTransactions.filter((transaction) => {
    const date = parseDate(transaction.date);
    return transaction.amount < 0 && date >= now && date <= in30Days;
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
    householdComparison,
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
