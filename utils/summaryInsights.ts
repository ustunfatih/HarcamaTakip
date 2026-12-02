import { EffectiveBudget, ReportBrief, ReportData, YtdComparisonContext, YtdMonthlySeries } from '../types';
import { percentPossessive } from './percentText';

export type NarrativeTone = 'muted' | 'strong' | 'pos' | 'neg';

export interface NarrativeSegment {
  text: string;
  tone: NarrativeTone;
}

export interface OzetChip {
  id: 'daily' | 'budget' | 'days';
  text: string;
}

export interface OzetMover {
  categoryId: string;
  label: string;
  pctText: string | null;
  amountText: string;
  direction: 'up' | 'down';
}

export interface OzetYtd {
  status: 'loading' | 'ready' | 'error';
  totalText?: string;
  deltaText?: string;
  direction?: 'up' | 'down';
  errorText?: string;
  /** Per-month spend for both years, for the year-over-year bar chart. */
  monthly?: YtdMonthlySeries;
}

export interface OzetBudgetPace {
  spent: number;
  budgetTotal: number;
  /** Share of the budget already spent, 0-based percentage (can exceed 100). */
  usedPct: number;
  /** Share of the period already elapsed, the "expected" level. */
  pacePct: number;
  /** True when spending has outrun the elapsed share of the period. */
  isAhead: boolean;
  daysLeft: number;
  /** What is left to spend per remaining day; 0 once the budget is exhausted. */
  dailyAllowance: number;
  remaining: number;
  spentText: string;
  budgetTotalText: string;
  dailyAllowanceText: string;
  remainingText: string;
  stateText: string;
}

export interface OzetNarrativeModel {
  monthShort: string;
  dateTop: string;
  dateBottom: string;
  narrative: NarrativeSegment[];
  chips: OzetChip[];
  ytd: OzetYtd;
  movers: OzetMover[];
  upcoming: { countText: string; totalText: string } | null;
  budgetRisk: { label: string; pctText: string; level: 'high' | 'watch' | 'low' } | null;
  /** Null when no budget has been set for the active person/period. */
  budgetPace: OzetBudgetPace | null;
  projectedTotalText: string | null;
  projectedTotal: number | null;
  /** Scheduled payments/installments still due this month, already included in projectedTotal. */
  scheduledRemaining: number;
  dailyAverageText: string;
  dailyAverage: number;
  daysLeft: number;
}

const moneyFormatter = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const pctFormatter = new Intl.NumberFormat('tr-TR', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
});

const formatMoney = (value: number, symbol = '₺') =>
  `${symbol}${moneyFormatter.format(Math.round(value))}`;

const formatPct = (value: number) => `%${pctFormatter.format(Math.abs(value))}`;

const pad2 = (value: number) => String(value).padStart(2, '0');

/**
 * Sum of scheduled outflows (installments, planned payments) dated from today
 * through the end of the current month. YNAB's scheduled `date_next` is the next
 * unposted occurrence, so anything dated today has not hit the ledger yet.
 * `futurePaymentsByMonth` is already filtered to the selected account/flag.
 */
export const sumScheduledRemainingThisMonth = (
  months: ReportData['futurePaymentsByMonth'],
  now: Date,
): number => {
  if (!months?.length) return 0;
  const monthKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  const todayKey = `${monthKey}-${pad2(now.getDate())}`;
  const bucket = months.find((item) => item.month === monthKey);
  if (!bucket) return 0;
  return bucket.categories
    .flatMap((category) => category.transactions)
    .filter((tx) => tx.amount < 0 && tx.date >= todayKey && tx.date.startsWith(monthKey))
    .reduce((sum, tx) => sum + Math.abs(tx.amount) / 1000, 0);
};

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

const inclusiveDays = (startDate: string, endDate: string) => {
  const diff = parseDate(endDate).getTime() - parseDate(startDate).getTime();
  return Math.max(1, Math.round(diff / 86_400_000) + 1);
};

const getElapsedDays = (startDate: string, endDate: string, now: Date) => {
  const rangeStart = parseDate(startDate);
  const rangeEnd = parseDate(endDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const effectiveEnd = today < rangeEnd ? today : rangeEnd;
  if (effectiveEnd < rangeStart) return 0;
  const diff = effectiveEnd.getTime() - rangeStart.getTime();
  return Math.max(0, Math.round(diff / 86_400_000) + 1);
};

const greetingFor = (now: Date) => {
  const hour = now.getHours();
  if (hour < 6) return 'İyi geceler';
  if (hour < 12) return 'Günaydın';
  if (hour < 18) return 'İyi günler';
  return 'İyi akşamlar';
};

export const isCurrentMonthPeriod = (startDate: string, endDate: string, now: Date) => {
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  return (
    start.getFullYear() === now.getFullYear() &&
    start.getMonth() === now.getMonth() &&
    start.getDate() === 1 &&
    end.getMonth() === now.getMonth() &&
    end.getFullYear() === now.getFullYear() &&
    end.getDate() === now.getDate()
  );
};

const buildYtd = (ytd: YtdComparisonContext | undefined, symbol: string): OzetYtd => {
  if (!ytd || ytd.status === 'loading') return { status: 'loading' };
  if (ytd.status === 'error') {
    return { status: 'error', errorText: 'Şu an hesaplanamadı' };
  }
  const delta = ytd.deltaAmount ?? 0;
  const pct = ytd.deltaPct;
  const direction: 'up' | 'down' = delta > 0 ? 'up' : 'down';
  const pctPart = pct !== null && pct !== undefined && Number.isFinite(pct)
    ? formatPct(pct)
    : formatMoney(Math.abs(delta), symbol);
  return {
    status: 'ready',
    totalText: formatMoney(ytd.currentTotal ?? 0, symbol),
    deltaText: `geçen yıla göre ${delta > 0 ? '+' : '−'}${pctPart}`,
    direction,
    monthly: ytd.monthlySeries,
  };
};

// Preferred source: same-day-window movers from the report brief (fair mid-month comparison).
export const selectBriefMovers = (
  comparison: ReportBrief['fixedMonthlyComparison'] | undefined,
  symbol: string,
  limit = 3,
  minAmount = 250
): OzetMover[] => {
  if (!comparison?.topMovers?.length) return [];
  return comparison.topMovers
    .filter((driver) => Math.abs(driver.amountDelta) >= minAmount)
    .slice(0, limit)
    .map((driver) => {
      const pct = driver.previousAmount > 0
        ? (driver.amountDelta / driver.previousAmount) * 100
        : null;
      return {
        categoryId: driver.id,
        label: driver.label,
        // Suppress absurd percentages from near-zero baselines; the ₺ amount carries the row
        pctText: pct !== null && Math.abs(pct) <= 300
          ? `${driver.amountDelta > 0 ? '+' : '−'}${formatPct(pct)}`
          : null,
        amountText: formatMoney(Math.abs(driver.amountDelta), symbol),
        direction: driver.amountDelta > 0 ? 'up' : 'down' as const,
      };
    });
};

// Fallback: largest absolute ₺ movers vs previous equal period (full-period comparison,
// biased mid-month — only used when the brief is unavailable, e.g. shared views).
export const selectMovers = (
  categories: ReportData['categories'],
  symbol: string,
  limit = 3,
  minAmount = 250,
  minPct = 10
): OzetMover[] => {
  return categories
    .filter((cat) => typeof cat.previousAmount === 'number')
    .map((cat) => {
      const delta = cat.totalAmount - (cat.previousAmount as number);
      return { cat, delta };
    })
    .filter(({ cat, delta }) => {
      const pct = cat.trendPct;
      return Math.abs(delta) >= minAmount || (typeof pct === 'number' && Math.abs(pct) >= minPct && Math.abs(delta) >= minAmount / 2);
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, limit)
    .map(({ cat, delta }) => ({
      categoryId: cat.categoryId,
      label: cat.categoryName,
      pctText: typeof cat.trendPct === 'number' && Number.isFinite(cat.trendPct)
        ? `${delta > 0 ? '+' : '−'}${formatPct(cat.trendPct)}`
        : null,
      amountText: formatMoney(Math.abs(delta), symbol),
      direction: delta > 0 ? 'up' : 'down',
    }));
};

export const buildOzetNarrative = ({
  reportData,
  reportBrief,
  effectiveBudget,
  now = new Date(),
}: {
  reportData: ReportData;
  reportBrief: ReportBrief | null;
  effectiveBudget?: EffectiveBudget;
  now?: Date;
}): OzetNarrativeModel => {
  const symbol = reportData.currencySymbol || '₺';
  const periodStart = parseDate(reportData.startDate);
  const periodDays = inclusiveDays(reportData.startDate, reportData.endDate);
  const elapsedDays = getElapsedDays(reportData.startDate, reportData.endDate, now);
  const currentMonth = isCurrentMonthPeriod(reportData.startDate, reportData.endDate, now);
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = currentMonth ? Math.max(0, monthDays - elapsedDays) : Math.max(0, periodDays - elapsedDays);
  const tempo = reportData.monthlyIntelligence?.spendingTempo;
  const dailyAverage = elapsedDays > 0 && typeof tempo?.dailyAverage === 'number' && Number.isFinite(tempo.dailyAverage)
    ? tempo.dailyAverage
    : elapsedDays > 0 ? reportData.totalSpent / elapsedDays : 0;
  // Known future outflows for the rest of this month (installments etc.) are
  // certain, so they are added on top of the observed-pace projection.
  const scheduledRemaining = currentMonth ? sumScheduledRemainingThisMonth(reportData.futurePaymentsByMonth, now) : 0;
  const projectedTotal = currentMonth
    ? dailyAverage * monthDays + scheduledRemaining
    : typeof tempo?.projectedTotal === 'number' && Number.isFinite(tempo.projectedTotal)
      ? tempo.projectedTotal
      : dailyAverage * periodDays;

  // Narrative sentence
  const narrative: NarrativeSegment[] = [
    { text: `${greetingFor(now)}. `, tone: 'muted' },
    { text: currentMonth ? 'Bu ay ' : 'Bu dönemde ', tone: 'muted' },
    { text: formatMoney(reportData.totalSpent, symbol), tone: 'strong' },
    { text: ' harcadın', tone: 'muted' },
  ];

  const comparisonDelta = currentMonth
    ? reportBrief?.fixedMonthlyComparison?.deltaAmount
    : reportBrief?.selectedRangeSummary?.comparisonAmount;
  const comparisonPct = currentMonth
    ? reportBrief?.fixedMonthlyComparison?.deltaPct
    : reportBrief?.selectedRangeSummary?.comparisonPct;
  const comparisonAvailable = currentMonth
    ? Boolean(reportBrief?.fixedMonthlyComparison && comparisonPct !== null && comparisonPct !== undefined && Number.isFinite(comparisonPct) && reportBrief.fixedMonthlyComparison.previousTotal > 0)
    : Boolean(reportBrief?.selectedRangeSummary && comparisonPct !== null && comparisonPct !== undefined && Number.isFinite(comparisonPct));
  const moverComparison = currentMonth ? reportBrief?.fixedMonthlyComparison : undefined;
  if (comparisonAvailable && comparisonDelta !== undefined && comparisonPct !== null && comparisonPct !== undefined) {
    const lower = comparisonDelta <= 0;
    narrative.push({ text: currentMonth ? ' — geçen ayın aynı günlerine göre ' : ' — önceki eş uzunluktaki döneme göre ', tone: 'muted' });
    narrative.push({
      text: `${formatPct(comparisonPct)} daha ${lower ? 'az' : 'fazla'}`,
      tone: lower ? 'muted' : 'neg',
    });
  }
  narrative.push({ text: '.', tone: 'muted' });

  if (currentMonth && daysLeft > 0 && elapsedDays > 0) {
    narrative.push({
      text: scheduledRemaining > 0 ? ' Bu tempo ve kalan taksitlerle ay sonu ' : ' Bu tempoyla ay sonu ',
      tone: 'muted',
    });
    narrative.push({ text: `≈ ${formatMoney(projectedTotal, symbol)}`, tone: 'strong' });
    narrative.push({ text: '.', tone: 'muted' });
  }

  // Stat chips
  const chips: OzetChip[] = [
    { id: 'daily', text: `${formatMoney(dailyAverage, symbol)}/gün` },
  ];
  if (currentMonth && effectiveBudget?.hasData && effectiveBudget.monthlyTotal > 0) {
    const usedPct = Math.round((reportData.totalSpent / effectiveBudget.monthlyTotal) * 100);
    chips.push({ id: 'budget', text: `bütçenin ${percentPossessive(usedPct)}` });
  }
  chips.push({
    id: 'days',
    text: daysLeft > 0 ? `${daysLeft} gün kaldı` : `${elapsedDays}/${currentMonth ? monthDays : periodDays} gün`,
  });

  // Ledger sheet content
  const upcomingTotal = reportData.monthlyIntelligence?.scheduledCommand.next30DaysTotal ?? 0;
  const upcomingCount = reportData.monthlyIntelligence?.scheduledCommand.upcomingCount ?? 0;
  const risk = currentMonth ? reportBrief?.budgetRiskCategories?.[0] : undefined;

  // Budget pace — spend-so-far against how much of the period has elapsed.
  const budgetTotal = effectiveBudget?.hasData ? effectiveBudget.monthlyTotal : 0;
  let budgetPace: OzetBudgetPace | null = null;
  if (currentMonth && elapsedDays > 0 && budgetTotal > 0) {
    const usedPct = (reportData.totalSpent / budgetTotal) * 100;
    const pacePct = Math.min(100, (elapsedDays / monthDays) * 100);
    const isAhead = usedPct > pacePct;
    const remaining = Math.max(0, budgetTotal - reportData.totalSpent);
    const dailyAllowance = remaining / Math.max(1, daysLeft);
    budgetPace = {
      spent: reportData.totalSpent,
      budgetTotal,
      usedPct,
      pacePct,
      isAhead,
      daysLeft,
      dailyAllowance,
      remaining,
      spentText: formatMoney(reportData.totalSpent, symbol),
      budgetTotalText: formatMoney(budgetTotal, symbol),
      dailyAllowanceText: formatMoney(dailyAllowance, symbol),
      remainingText: formatMoney(remaining, symbol),
      stateText: isAhead
        ? `Beklenen temponun %${Math.round(usedPct - pacePct)} üzerinde`
        : 'Beklenen temponun altında veya aynı tempoda',
    };
  }

  return {
    monthShort: new Intl.DateTimeFormat('tr-TR', { month: 'short' }).format(currentMonth ? now : periodStart),
    dateTop: `${new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(now)}, ${new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(now)}`,
    dateBottom: String(now.getFullYear()),
    narrative,
    chips,
    ytd: buildYtd(reportData.ytdContext, symbol),
    movers: moverComparison?.topMovers?.length
      ? selectBriefMovers(moverComparison, symbol)
      : selectMovers(reportData.categories, symbol),
    upcoming: upcomingCount > 0
      ? { countText: `${upcomingCount} ödeme`, totalText: formatMoney(upcomingTotal, symbol) }
      : null,
    budgetRisk: risk
      ? {
          label: risk.categoryName,
          pctText: `%${Math.round(risk.projectedUsagePct)}`,
          level: risk.riskLevel === 'high' ? 'high' : risk.riskLevel === 'watch' ? 'watch' : 'low',
        }
      : null,
    budgetPace,
    projectedTotalText: currentMonth && daysLeft > 0 && elapsedDays > 0 ? formatMoney(projectedTotal, symbol) : null,
    projectedTotal: currentMonth && daysLeft > 0 && elapsedDays > 0 ? projectedTotal : null,
    scheduledRemaining,
    dailyAverageText: formatMoney(dailyAverage, symbol),
    dailyAverage,
    daysLeft,
  };
};
