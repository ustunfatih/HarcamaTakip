export type MobileUserRole = 'owner' | 'viewer';

export type MobileSession = {
  userId: string;
  displayName: string;
  tenantKey: string;
  flag?: string;
  defaultBudgetId?: string;
  roles: MobileUserRole[];
};

export type ReportMetric = {
  label: string;
  value: string;
  numericValue?: number;
  unit?: 'currency' | 'count';
  detail: string;
  tone: 'blue' | 'green' | 'amber';
};

export type ReportFocusArea = {
  title: string;
  body: string;
};

export type ReportPayeeBreakdown = {
  name: string;
  amount: string;
  amountValue?: number;
};

export type ReportCategoryBreakdown = {
  id: string;
  name: string;
  amount: string;
  amountValue?: number;
  transactionCount: number;
  shareLabel: string;
  payees: ReportPayeeBreakdown[];
};

export type ReportComparisonPoint = {
  index: number;
  label: string;
  current: number | null;
  previous: number;
};

export type ReportComparisonChart = {
  title: string;
  subtitle: string;
  currentLabel: string;
  previousLabel: string;
  currentTotal: string;
  currentTotalValue?: number;
  previousTotal: string;
  previousTotalValue?: number;
  deltaAmount?: number;
  deltaLabel: string;
  deltaTone: 'good' | 'bad' | 'neutral';
  points: ReportComparisonPoint[];
};

export type ReportWeekdayPoint = {
  index: number;
  shortLabel: string;
  fullLabel: string;
  amount: string;
  amountValue: number;
  transactionCount: number;
  share: number;
};

export type ReportWeekdayRhythm = {
  title: string;
  subtitle: string;
  averageLabel: string;
  busiestDayLabel: string;
  points: ReportWeekdayPoint[];
};

export type MobileReportBootstrap = {
  session: MobileSession;
  periodLabel: string;
  lastSyncedAtLabel: string;
  metrics: ReportMetric[];
  comparison: ReportComparisonChart | null;
  weekdayRhythm: ReportWeekdayRhythm | null;
  categories: ReportCategoryBreakdown[];
  focusAreas: ReportFocusArea[];
};
