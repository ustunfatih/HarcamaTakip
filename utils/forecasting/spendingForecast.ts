import { ReportData } from '../../types';

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Convert a date to a day ordinal without treating YYYY-MM-DD as a UTC
 * instant. Date-only values stay on that calendar date; timestamps use the
 * user's local calendar date. Integer UTC ordinals also avoid DST-length days.
 */
const getCalendarDay = (value: string | Date): number | undefined => {
  let year: number;
  let month: number;
  let day: number;

  if (typeof value === 'string') {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (dateOnly) {
      year = Number(dateOnly[1]);
      month = Number(dateOnly[2]);
      day = Number(dateOnly[3]);
    } else {
      const instant = new Date(value);
      if (Number.isNaN(instant.getTime())) return undefined;
      year = instant.getFullYear();
      month = instant.getMonth() + 1;
      day = instant.getDate();
    }
  } else {
    if (Number.isNaN(value.getTime())) return undefined;
    year = value.getFullYear();
    month = value.getMonth() + 1;
    day = value.getDate();
  }

  // setUTCFullYear avoids Date.UTC's special handling of years 0–99, and the
  // round-trip check rejects impossible values such as 2026-02-30.
  const calendarDate = new Date(0);
  calendarDate.setUTCHours(0, 0, 0, 0);
  calendarDate.setUTCFullYear(year, month - 1, day);
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  ) {
    return undefined;
  }

  return calendarDate.getTime() / MILLISECONDS_PER_DAY;
};

const getForecastWindow = (startDate: string, endDate: string, now: number) => {
  const startDay = getCalendarDay(startDate);
  const endDay = getCalendarDay(endDate);
  const today = getCalendarDay(new Date(now));
  const selectedDays = startDay !== undefined && endDay !== undefined && endDay >= startDay
    ? endDay - startDay + 1
    : 0;
  const [startYear, startMonth] = startDateValue(startDate);
  const [endYear, endMonth, endDayOfMonth] = startDateValue(endDate);
  const current = new Date(now);
  const currentYear = current.getFullYear();
  const currentMonth = current.getMonth() + 1;
  const todayKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
  const currentMonthStart = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;
  const isCurrentMonthToDate = startDate === currentMonthStart && endDate === todayKey;
  const isFullCalendarMonth = startDate === `${startYear}-${String(startMonth).padStart(2, '0')}-01`
    && endYear === startYear
    && endMonth === startMonth
    && endDayOfMonth === new Date(startYear, startMonth, 0).getDate();
  const monthHorizon = isCurrentMonthToDate || isFullCalendarMonth
    ? new Date(startYear, startMonth, 0).getDate()
    : selectedDays;
  // Elapsed calendar days are bounded to observed dates, while a month-to-date
  // range projects over the full calendar month. A wholly future range has no
  // elapsed days and does not fabricate a daily rate.
  const daysElapsed = selectedDays > 0 && startDay !== undefined && today !== undefined
    ? Math.max(0, Math.min(today - startDay + 1, selectedDays))
    : 0;

  return {
    startDay,
    selectedDays,
    totalDays: monthHorizon,
    daysElapsed,
    daysRemaining: Math.max(0, monthHorizon - daysElapsed),
    isCurrentMonthToDate,
    isFullCalendarMonth,
  };
};

const startDateValue = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : [0, 0, 0];
};

export interface ForecastData {
  currentSpending: number;
  projectedTotal: number;
  hasObservedDays: boolean;
  hasCompleteDailyData: boolean;
  projectedEndDate: string;
  dailyAverage: number;
  daysElapsed: number;
  daysRemaining: number;
  totalDays: number;
  dataCoverage: ForecastDataCoverage;
  calibration: ForecastCalibration;
  trend: 'increasing' | 'decreasing' | 'stable';
  categoryForecasts: CategoryForecast[];
  budgetComparison?: {
    budget: number;
    projected: number;
    difference: number;
    percentageDifference: number;
    status: 'under' | 'on_track' | 'over' | 'danger';
  };
}

export interface ForecastDataCoverage {
  elapsedDays: number;
  periodDays: number;
  dailyTransactionDetail: 'complete' | 'incomplete' | 'summary_only';
}

/**
 * Backtest summary supplied by the report data layer. A ready estimate is
 * displayed only after multiple completed months and enough rolling windows
 * have been evaluated; an elapsed-day count alone never implies reliability.
 */
export interface ForecastCalibration {
  status: 'ready' | 'insufficient_history' | 'unavailable';
  completedMonthCount: number;
  sampleCount: number;
  medianAbsolutePercentageError: number | null;
  medianAbsoluteError: number | null;
  horizonsDays: number[];
}

const MIN_CALIBRATION_MONTHS = 3;
const MIN_CALIBRATION_SAMPLES = 6;

export const hasUsableForecastCalibration = (calibration: ForecastCalibration): boolean =>
  calibration.status === 'ready' &&
  calibration.completedMonthCount >= MIN_CALIBRATION_MONTHS &&
  calibration.sampleCount >= MIN_CALIBRATION_SAMPLES &&
  Number.isFinite(calibration.medianAbsolutePercentageError) &&
  (calibration.medianAbsolutePercentageError ?? -1) >= 0;

export interface DailyProjection {
  actual: { day: number; amount: number }[];
  projected: { day: number; amount: number }[];
}

export interface ForecastViewData {
  forecast: ForecastData;
  dailyProjection: DailyProjection;
}

export interface CategoryForecast {
  categoryId: string;
  categoryName: string;
  currentSpending: number;
  projectedTotal: number;
  color: string;
}

export const calculateForecastViewData = (
  reportData: ReportData,
  monthlyBudget?: number,
  now: number = Date.now()
): ForecastViewData => {
  const { totalSpent, startDate, endDate, categories } = reportData;

  // Date-only report bounds are inclusive local calendar dates, not UTC instants.
  const {
    startDay,
    totalDays,
    selectedDays,
    daysElapsed,
    daysRemaining,
    isCurrentMonthToDate,
    isFullCalendarMonth,
  } = getForecastWindow(startDate, endDate, now);

  const fullPeriodElapsed = selectedDays > 0 && daysElapsed === selectedDays;
  const dailyMap = new Map<number, number>();
  const observedCategorySpending: number[] = [];
  let hasAnyDatedExpense = false;
  let hasCompleteDailyData = categories.length > 0;

  // One pass supplies observed totals, category totals, the trend, and the
  // chart series. Undated summary-share rows can support a completed-period
  // total, but cannot support a partial-period forecast or daily chart.
  categories.forEach((category) => {
    const transactions = category.transactions || [];
    let categoryHasDatedExpense = false;
    let categoryHasUndatedExpense = false;
    let observedAmount = 0;

    transactions.forEach((transaction) => {
      if (!transaction || transaction.deleted || transaction.transfer_account_id || transaction.amount >= 0) return;
      const transactionDay = transaction.date ? getCalendarDay(transaction.date) : undefined;
      if (transactionDay === undefined) {
        categoryHasUndatedExpense = true;
        return;
      }
      categoryHasDatedExpense = true;
      hasAnyDatedExpense = true;
      if (startDay === undefined) return;
      const elapsedDayIndex = transactionDay - startDay;
      if (elapsedDayIndex < 0 || elapsedDayIndex >= totalDays) return;
      const amount = Math.abs(transaction.amount) / 1000;
      const chartDay = elapsedDayIndex + 1;
      dailyMap.set(chartDay, (dailyMap.get(chartDay) || 0) + amount);
      if (elapsedDayIndex < daysElapsed) observedAmount += amount;
    });

    const categoryHasCompleteDates = category.totalAmount <= 0
      || (transactions.length > 0 && categoryHasDatedExpense && !categoryHasUndatedExpense);
    if (!categoryHasCompleteDates) hasCompleteDailyData = false;

    // A completed report range has a trustworthy category total even when a
    // compact share intentionally omits transaction dates. During an open
    // range, never guess which side of today's cutoff an undated row belongs to.
    if (fullPeriodElapsed && (!categoryHasDatedExpense || categoryHasUndatedExpense)) {
      observedAmount = category.totalAmount;
    }
    observedCategorySpending.push(observedAmount);
  });

  hasCompleteDailyData = hasCompleteDailyData && hasAnyDatedExpense;
  const observedSpending = categories.length === 0 && fullPeriodElapsed
    ? totalSpent
    : observedCategorySpending.reduce((sum, amount) => sum + amount, 0);
  const hasObservedDays = daysElapsed > 0 && (hasCompleteDailyData || fullPeriodElapsed);
  const dailyAverage = hasObservedDays ? observedSpending / daysElapsed : 0;
  const projectedTotal = hasObservedDays ? dailyAverage * totalDays : 0;

  const trend = calculateTrendFromDailyMap(dailyMap, daysElapsed, hasCompleteDailyData);

  // Calculate category forecasts
  const categoryForecasts: CategoryForecast[] = categories.map((cat, index) => {
    const observedAmount = observedCategorySpending[index] || 0;
    const catDailyAvg = hasObservedDays ? observedAmount / daysElapsed : 0;
    const catProjected = catDailyAvg * totalDays;

    return {
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      currentSpending: observedAmount,
      projectedTotal: catProjected,
      color: cat.color
    };
  });

  // Calculate budget comparison if budget provided
  let budgetComparison;
  if (hasObservedDays && monthlyBudget && monthlyBudget > 0 && (isCurrentMonthToDate || isFullCalendarMonth)) {
    const difference = projectedTotal - monthlyBudget;
    const percentageDifference = (difference / monthlyBudget) * 100;

    let status: 'under' | 'on_track' | 'over' | 'danger' = 'on_track';
    if (percentageDifference > 20) status = 'danger';
    else if (percentageDifference > 5) status = 'over';
    else if (percentageDifference < -10) status = 'under';

    budgetComparison = {
      budget: monthlyBudget,
      projected: projectedTotal,
      difference,
      percentageDifference,
      status
    };
  }

  const reportWithCalibration = reportData as ReportData & { forecastCalibration?: ForecastCalibration };
  const suppliedCalibration = reportWithCalibration.forecastCalibration;
  const calibration: ForecastCalibration = suppliedCalibration
    ? {
        ...suppliedCalibration,
        completedMonthCount: Number.isFinite(suppliedCalibration.completedMonthCount)
          ? Math.max(0, Math.floor(suppliedCalibration.completedMonthCount))
          : 0,
        sampleCount: Number.isFinite(suppliedCalibration.sampleCount)
          ? Math.max(0, Math.floor(suppliedCalibration.sampleCount))
          : 0,
        horizonsDays: Array.isArray(suppliedCalibration.horizonsDays)
          ? suppliedCalibration.horizonsDays.filter((day) => Number.isFinite(day) && day > 0)
          : [],
      }
    : {
        status: 'unavailable',
        completedMonthCount: 0,
        sampleCount: 0,
        medianAbsolutePercentageError: null,
        medianAbsoluteError: null,
        horizonsDays: [],
      };

  const hasTransactionDetails = categories.some((category) => (category.transactions?.length || 0) > 0);
  const forecast: ForecastData = {
    currentSpending: hasObservedDays ? observedSpending : 0,
    projectedTotal,
    hasObservedDays,
    hasCompleteDailyData,
    projectedEndDate: endDate,
    dailyAverage,
    daysElapsed,
    daysRemaining,
    totalDays,
    dataCoverage: {
      elapsedDays: daysElapsed,
      periodDays: totalDays,
      dailyTransactionDetail: hasCompleteDailyData
        ? 'complete'
        : hasTransactionDetails
          ? 'incomplete'
          : 'summary_only',
    },
    calibration,
    trend,
    categoryForecasts: categoryForecasts.sort((a, b) => b.projectedTotal - a.projectedTotal).slice(0, 5),
    budgetComparison,
  };

  const actual: DailyProjection['actual'] = [];
  const projected: DailyProjection['projected'] = [];
  if (hasCompleteDailyData) {
    let cumulative = 0;
    for (let day = 1; day <= daysElapsed; day++) {
      cumulative += dailyMap.get(day) || 0;
      actual.push({ day, amount: cumulative });
    }
    if (daysElapsed > 0 && daysElapsed < totalDays) {
      const datedDailyAverage = cumulative / daysElapsed;
      projected.push({ day: daysElapsed, amount: cumulative });
      for (let day = daysElapsed + 1; day <= totalDays; day++) {
        projected.push({ day, amount: cumulative + datedDailyAverage * (day - daysElapsed) });
      }
    }
  }

  return { forecast, dailyProjection: { actual, projected } };
};

const calculateTrendFromDailyMap = (
  dailyMap: Map<number, number>,
  daysElapsed: number,
  hasCompleteDailyData: boolean,
): 'increasing' | 'decreasing' | 'stable' => {
  if (!hasCompleteDailyData || daysElapsed < 6) return 'stable';
  const firstHalfDays = Math.floor(daysElapsed / 2);
  let firstHalfSpending = 0;
  let secondHalfSpending = 0;
  for (let day = 1; day <= daysElapsed; day++) {
    if (day <= firstHalfDays) firstHalfSpending += dailyMap.get(day) || 0;
    else secondHalfSpending += dailyMap.get(day) || 0;
  }

  // Normalize to daily averages
  const secondHalfDays = daysElapsed - firstHalfDays;
  const firstHalfDaily = firstHalfSpending / firstHalfDays;
  const secondHalfDaily = secondHalfSpending / secondHalfDays;
  if (firstHalfDaily === 0) return secondHalfDaily > 0 ? 'increasing' : 'stable';

  const percentageChange = ((secondHalfDaily - firstHalfDaily) / firstHalfDaily) * 100;

  if (percentageChange > 15) return 'increasing';
  if (percentageChange < -15) return 'decreasing';
  return 'stable';
};

export const calculateSpendingForecast = (
  reportData: ReportData,
  monthlyBudget?: number,
  now: number = Date.now(),
): ForecastData => calculateForecastViewData(reportData, monthlyBudget, now).forecast;

// Generate daily projection data for charts
export const generateDailyProjection = (reportData: ReportData, now: number = Date.now()): DailyProjection =>
  calculateForecastViewData(reportData, undefined, now).dailyProjection;
