
export interface YNABBudgetSummary {
  id: string;
  name: string;
  last_modified_on: string;
  first_month: string;
  last_month: string;
  currency_format?: {
    iso_code: string;
    currency_symbol: string;
    decimal_digits: number;
    symbol_first: boolean;
  };
}

export interface YNABAccount {
  id: string;
  name: string;
  type: string;
  on_budget: boolean;
  closed: boolean;
  balance: number;
  cleared_balance: number;
  uncleared_balance: number;
}

export interface YNABBudgetCategory {
  id: string;
  name: string;
  category_group_id: string;
  category_group_name: string;
  hidden: boolean;
  deleted: boolean;
  budgeted: number;
  activity: number;
  balance: number;
}

export interface YNABTransaction {
  id: string;
  date: string;
  amount: number;
  memo: string | null;
  cleared: string;
  approved: boolean;
  flag_color: string | null;
  flag_name: string | null; // Added for specific flag label filtering
  account_id: string;
  payee_id: string | null;
  category_id: string | null;
  transfer_account_id: string | null;
  import_id: string | null;
  deleted: boolean;
  account_name: string;
  payee_name: string;
  category_name: string;
  subtransactions?: YNABSubtransaction[];
}

export interface YNABSubtransaction {
  id: string;
  transaction_id: string;
  amount: number;
  memo: string | null;
  payee_id: string | null;
  payee_name: string | null;
  category_id: string | null;
  category_name: string | null;
  transfer_account_id: string | null;
  deleted: boolean;
}

// Internal types for the report
export interface CategorySpending {
  categoryId: string;
  categoryName: string;
  totalAmount: number;
  transactions: YNABTransaction[];
  color: string; // Hex color for UI
  trendPct?: number; // % change vs previous period (positive = more spending, negative = less)
  previousAmount?: number; // Amount spent in previous comparable period
  budgetUsedPct?: number; // % of YNAB budget used (undefined if no budget set)
  budgetedAmount?: number; // YNAB budgeted amount for this category
}

export interface SearchIndexEntry {
  transaction: YNABTransaction;
  categoryName: string;
  categoryId: string;
  // Case- and diacritic-folded via utils/searchKey — never raw `.toLowerCase()`.
  payeeKey: string;
  memoKey: string;
  categoryKey: string;
}

export interface ComparisonDataPoint {
  index: number; // Day (1-31) or Month (0-11)
  label: string; // "1. Gün" or "Ocak"
  current: number | null;
  previous: number;
}

export interface ComparisonConfig {
  type: 'daily' | 'monthly';
  title: string;
  subtitle: string;
  currentLabel: string;
  previousLabel: string;
  /**
   * Last chart index (day of month) that both periods fully cover. Set when the
   * previous month is shorter than the selected period so the headline
   * difference compares equal-length spans.
   */
  comparableThroughIndex?: number;
}

export interface LabSpendComparison {
  current: { start: string; end: string };
  previous: { start: string; end: string };
  /** Gross spending in YNAB milliunits, including categories present in only one period. */
  categories: { id: string; label: string; current: number; previous: number }[];
}

export interface ReportBriefRange {
  startDate: string;
  endDate: string;
  label: string;
  shortLabel: string;
}

export type ReportBriefDirection = 'up' | 'down' | 'flat' | 'new';

export interface ReportBriefTrendPoint {
  label: string;
  value: number;
}

export interface ReportBriefDriver {
  id: string;
  label: string;
  scope: 'category' | 'merchant';
  amountDelta: number;
  currentAmount: number;
  previousAmount: number;
  direction: 'up' | 'down';
  reason: string;
}

export interface ReportBriefComparison {
  id: 'weekly' | 'monthly';
  title: string;
  comparisonLabel: string;
  currentRange: ReportBriefRange;
  previousRange: ReportBriefRange;
  currentTotal: number;
  previousTotal: number;
  deltaAmount: number;
  deltaPct: number | null;
  direction: ReportBriefDirection;
  summaryText: string;
  driverSummary: string;
  actionText: string;
  topDrivers: ReportBriefDriver[];
  /** Largest same-day-window movers in BOTH directions (topDrivers is increases-only). */
  topMovers?: ReportBriefDriver[];
  chart: Array<{
    label: string;
    value: number;
    tone: 'current' | 'previous';
  }>;
}

export interface ReportBriefSelectedRangeSummary {
  title: string;
  periodLabel: string;
  totalSpent: number;
  dailyAverage: number;
  transactionCount: number;
  topCategoryName: string | null;
  topCategoryAmount: number;
  comparisonLabel: string;
  comparisonAmount: number;
  comparisonPct: number | null;
  comparisonDirection: ReportBriefDirection;
  summaryText: string;
  dailyTrend: ReportBriefTrendPoint[];
}

export interface ReportBriefSmallLeak {
  id: string;
  merchantName: string;
  categoryName: string;
  occurrenceCount: number;
  averageAmount: number;
  totalAmount: number;
  monthlyImpact: number;
  frequencyLabel: string;
  actionText: string;
}

export interface ReportBriefBudgetRiskCategory {
  id: string;
  categoryName: string;
  budgetedAmount: number;
  spentAmount: number;
  currentUsagePct: number;
  projectedAmount: number;
  projectedUsagePct: number;
  riskLevel: 'safe' | 'watch' | 'high';
  actionText: string;
}

export interface ReportBriefHighlight {
  id: string;
  tone: 'success' | 'info';
  title: string;
  description: string;
  amount?: number;
}

export interface ReportBriefPdfSection {
  id: string;
  title: string;
  eyebrow: string;
  summary: string;
  bullets: string[];
}

export interface ReportBrief {
  generatedAt: string;
  cacheKey: string;
  currencySymbol: string;
  selectedRangeSummary: ReportBriefSelectedRangeSummary;
  monthlyNarrative?: MonthlyNarrativeReport;
  fixedWeeklyComparison: ReportBriefComparison;
  fixedMonthlyComparison: ReportBriefComparison;
  growthDrivers: ReportBriefDriver[];
  smallLeaks: ReportBriefSmallLeak[];
  budgetRiskCategories: ReportBriefBudgetRiskCategory[];
  positiveHighlights: ReportBriefHighlight[];
  aiSummary: {
    cacheKey: string;
    fallbackText: string;
  };
  pdfSections: ReportBriefPdfSection[];
}

export interface ReportData {
  totalSpent: number;
  startDate: string;
  endDate: string;
  categories: CategorySpending[];
  searchIndex?: SearchIndexEntry[];
  sharedMode?: 'full' | 'summary';
  /** Active transaction flag filter; empty means household-wide. */
  selectedFlag?: string;
  comparisonData?: ComparisonDataPoint[];
  comparisonConfig?: ComparisonConfig; // Replaces simple comparisonType
  comparisonType?: 'daily' | 'monthly'; // Kept for backward compatibility but deprecated
  labSpendComparison?: LabSpendComparison;
  dayOfWeekStats?: number[]; // Added for shared report support
  dayOfWeekCounts?: number[];
  currencySymbol?: string;
  currencyCode?: string;
  totalIncome?: number;
  totalExpense?: number;
  /** Legacy alias for categorized positive inflows; this does not prove they are refunds. */
  totalRefund?: number;
  /** Positive transactions assigned to an ordinary category; the source does not prove they are refunds. */
  categorizedInflow?: number;
  /** Positive transactions whose meaning is not explicit in YNAB data. */
  unclassifiedInflow?: number;
  /** Positive transactions excluded from spending, so the UI can ask what they are. */
  inflows?: InflowItem[];
  /** Household expense totals by person key (see utils/people.ts), also in a single person's view. */
  spendByPerson?: Record<string, number>;
  /** Gross expenses when no unverified positive inflows could change refund-adjusted net spend. */
  netSpending?: number;
  /** Internal consistency diagnostics for the selected report range. */
  dataQuality?: ReportDataQuality;
  /** Backtest of pace projections against fully observed recent months. */
  forecastCalibration?: {
    status: 'ready' | 'insufficient_history' | 'unavailable';
    completedMonthCount: number;
    /** Eligible forecast windows with a non-zero actual denominator. */
    sampleCount: number;
    medianAbsolutePercentageError: number | null;
    medianAbsoluteError: number | null;
    horizonsDays: number[];
  };
  historicalMonthlyAverage?: number;
  cashFlowStats?: {
    income: number;
    expense: number;
    net: number;
    /** Null when positive inflows make an income-based savings rate uncertain. */
    savingsRate: number | null;
    categorizedInflow?: number;
    /** @deprecated Legacy alias for categorizedInflow. */
    refund?: number;
    unclassifiedInflow?: number;
  };
  cashFlowForecast?: CashFlowForecast;
  categoryTrends?: Record<string, {
    previousAmount: number;
    changePercentage: number | null;
  }>;
  recurringItems?: Array<{
    payee: string;
    averageAmount: number;
    count: number;
    lastDate: string;
  }>;
  potentialDuplicates?: Array<{
    payee: string;
    amount: number;
    date: string;
  }>;
  budgetOverview?: BudgetOverview;
  netWorth?: NetWorthSnapshot;
  upcomingScheduled?: ExpandedScheduledTransaction[];
  futurePaymentsByMonth?: FuturePaymentMonth[];
  monthlyIntelligence?: MonthlyIntelligence;
  ytdContext?: YtdComparisonContext;
  syncMetadata?: YNABSyncMetadata;
}

export interface InflowItem {
  id: string;
  date: string;
  payee: string;
  category: string;
  amount: number;
  kind: 'categorized' | 'unclassified';
  refundEvidence?: 'memo' | 'category';
}

export interface ReportDataQuality {
  /** Internal reconciliation between expense rows and the displayed categories. */
  categoryExpenseDifference: number;
  duplicateTransactionIds: number;
  uncategorizedExpenseCount: number;
  undatedExpenseCount: number;
  categorizedInflowCount: number;
  unclassifiedInflowCount: number;
  /** True when internal amount reconciliation and ID checks pass. */
  internallyConsistent: boolean;
}

/**
 * Per-month spend for the year-over-year chart. Both arrays are 12 long and
 * indexed by calendar month (0 = Ocak); months with no data are 0. The current
 * year is truncated at `elapsedMonths` so the chart does not draw empty bars
 * for months that have not happened yet.
 */
export interface YtdMonthlySeries {
  current: number[];
  previous: number[];
  elapsedMonths: number;
  currentYear: number;
  previousYear: number;
}

export interface YtdComparisonContext {
  status: 'loading' | 'ready' | 'error';
  monthlySeries?: YtdMonthlySeries;
  currentStartDate?: string;
  currentEndDate?: string;
  previousStartDate?: string;
  previousEndDate?: string;
  currentTotal?: number;
  previousTotal?: number;
  deltaAmount?: number;
  deltaPct?: number | null;
  topDriver?: {
    label: string;
    amountDelta: number;
    currentAmount: number;
    previousAmount: number;
  };
  errorMessage?: string;
}

export interface BudgetCategorySummary {
  id: string;
  name: string;
  groupName: string;
  budgeted: number;
  activity: number;
  balance: number;
}

export interface BudgetOverview {
  month: string;
  totalBudgeted: number;
  totalActivity: number;
  totalBalance: number;
  categories: BudgetCategorySummary[];
}

export interface AccountSnapshot {
  id: string;
  name: string;
  type: string;
  balance: number;
  clearedBalance: number;
  unclearedBalance: number;
  onBudget: boolean;
}

export interface NetWorthSnapshot {
  total: number;
  cash: number;
  debt: number;
  accounts: AccountSnapshot[];
}

export interface YNABSyncMetadata {
  mode: 'full' | 'incremental' | 'snapshot';
  /** Time the report was assembled, distinct from the upstream data timestamp. */
  syncedAt: string;
  /** Most conservative upstream fetch timestamp across the report's YNAB requests. */
  sourceDataFetchedAt?: string | null;
  sourceDataAgeMs?: number | null;
  sourceIsStale?: boolean;
  cacheKey: string;
  serverKnowledge?: number;
  reusedTransactionCache: boolean;
  transactionCount: number;
  scheduledCount: number;
  notes: string[];
}

export interface CashFlowPoint {
  date: string;
  balance: number;
  inflow: number;
  outflow: number;
}

export interface CashFlowForecast {
  horizonDays: number;
  startingBalance: number;
  endingBalance: number;
  minimumBalance: number;
  upcomingInflows: number;
  upcomingOutflows: number;
  safeToSpend: number;
  safeToSpendPerDay: number;
  points: CashFlowPoint[];
}

// Scheduled Transactions for Future Payments (Gelecek Tab)
export interface YNABScheduledTransaction {
  id: string;
  date_first: string;
  date_next: string;
  frequency: string; // 'never', 'daily', 'weekly', 'everyOtherWeek', 'twiceAMonth', 'every4Weeks', 'monthly', 'everyOtherMonth', 'every3Months', 'every4Months', 'twiceAYear', 'yearly', 'everyOtherYear'
  amount: number;
  memo: string | null;
  flag_color: string | null;
  flag_name: string | null;
  account_id: string;
  account_name: string;
  payee_id: string | null;
  payee_name: string | null;
  category_id: string | null;
  category_name: string | null;
  transfer_account_id: string | null;
  deleted: boolean;
  subtransactions: YNABScheduledSubtransaction[];
}

export interface YNABScheduledSubtransaction {
  id: string;
  scheduled_transaction_id: string;
  amount: number;
  memo: string | null;
  payee_id: string | null;
  payee_name: string | null;
  category_id: string | null;
  category_name: string | null;
  transfer_account_id: string | null;
  deleted: boolean;
}

export interface FuturePaymentMonth {
  month: string; // YYYY-MM format
  label: string; // Display label like "Ocak 2024"
  total: number;
  categories: FutureCategoryBreakdown[];
}

export interface FutureCategoryBreakdown {
  categoryId: string;
  categoryName: string;
  amount: number;
  color: string;
  transactions: ExpandedScheduledTransaction[];
}

/** User-defined monthly budget target for a single person (Barış / Şengül / Fatih). */
export interface UserBudget {
  id: string;                              // stable: 'baris' | 'sengul' | 'fatih'
  flagValue: string;                       // matches FLAGS[].value — 'orange' | 'purple' | 'fatih'
  label: string;                           // 'Barış' etc., mirrors FLAGS[].label
  monthlyTotal: number;                    // e.g. 25000 (whole ₺, no /1000 scaling)
  categories: Record<string, number>;      // categoryId -> monthly target for this user
  updatedAt: string;                       // ISO timestamp
}

/** Effective (already aggregated for current flag) budget view consumed by the UI. */
export interface EffectiveBudget {
  hasData: boolean;                        // false when no UserBudget matches the active flag
  monthlyTotal: number;                    // sum when flag is 'all', single user total otherwise
  categoryTargets: Record<string, number>; // categoryId -> target (summed for 'all')
  source: 'user' | 'all' | 'none';
  userLabel?: string;                      // e.g. 'Barış bütçesi' or 'Tüm kullanıcılar'
}

export interface ExpandedScheduledTransaction {
  id: string;
  date: string;
  amount: number;
  account_id?: string;
  payee_name: string | null;
  category_name: string | null;
  category_id: string | null;
  memo: string | null;
  flag_color: string | null;
  flag_name: string | null;
  frequency: string;
  isRecurring: boolean;
}

export interface MonthlyNarrativeReport {
  title: string;
  periodLabel: string;
  executiveSummary: string;
  keyTakeaway: string;
  spendingStory: string;
  actionFocus: string;
  bulletHighlights: string[];
}

export interface SpendingDriverInsight {
  id: string;
  label: string;
  scope: 'category' | 'merchant';
  currentAmount: number;
  previousAmount: number;
  deltaAmount: number;
  deltaPct: number | null;
  transactionCount: number;
  explanation: string;
}

export interface MerchantBehaviorInsight {
  id: string;
  merchantName: string;
  totalAmount: number;
  previousAmount: number;
  deltaAmount: number;
  transactionCount: number;
  averageAmount: number;
  categories: string[];
  behavior: 'new' | 'increased' | 'decreased' | 'frequent' | 'recurring';
  explanation: string;
}

export interface FixedCostDriftInsight {
  id: string;
  merchantName: string;
  categoryName: string;
  currentAmount: number;
  previousAmount: number;
  deltaAmount: number;
  cadence: string;
  nextDate?: string;
  explanation: string;
}

export interface AnomalyTimelineEvent {
  id: string;
  date: string;
  type: 'large_transaction' | 'category_spike' | 'duplicate' | 'tempo_spike' | 'scheduled_pressure' | 'account_health';
  title: string;
  description: string;
  amount?: number;
  severity: 'info' | 'watch' | 'high';
}

export interface SpendingTempoInsight {
  elapsedDays: number;
  totalDays: number;
  dailyAverage: number;
  projectedTotal: number;
  previousDailyAverage: number | null;
  tempoPct: number | null;
  weekendSharePct: number;
  highestDay?: {
    date: string;
    amount: number;
  };
  status: 'calm' | 'steady' | 'fast';
  explanation: string;
}

export interface HouseholdMemberComparison {
  id: string;
  label: string;
  totalAmount: number;
  transactionCount: number;
  sharePct: number;
  topCategoryName?: string;
  topMerchantName?: string;
}

export interface CategoryExplanation {
  categoryId: string;
  categoryName: string;
  totalAmount: number;
  previousAmount: number;
  deltaAmount: number;
  transactionCount: number;
  averageTransaction: number;
  topMerchants: Array<{ merchantName: string; amount: number; count: number }>;
  explanation: string;
}

export interface MonthlyIntelligence {
  generatedAt: string;
  narrative: MonthlyNarrativeReport;
  spendingDrivers: SpendingDriverInsight[];
  merchantBehavior: MerchantBehaviorInsight[];
  fixedCostDrift: FixedCostDriftInsight[];
  anomalyTimeline: AnomalyTimelineEvent[];
  spendingTempo: SpendingTempoInsight;
  householdComparison: HouseholdMemberComparison[];
  categoryExplanations: CategoryExplanation[];
  scheduledCommand: {
    next30DaysTotal: number;
    upcomingCount: number;
    recurringCount: number;
    heaviestMonth?: FuturePaymentMonth;
    pressureText: string;
  };
  accountHealth: {
    totalBalance: number;
    cashBalance: number;
    debtBalance: number;
    unclearedTotal: number;
    accountCount: number;
    warningCount: number;
    summary: string;
  };
}
