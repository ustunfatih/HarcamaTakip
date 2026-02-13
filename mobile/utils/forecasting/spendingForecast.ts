/**
 * Spending forecast and projection utilities
 * Ported from /utils/forecasting/spendingForecast.ts
 */

import { ReportData, CategorySpending } from '../../types/ynab';

export interface ForecastData {
  currentSpending: number;
  projectedTotal: number;
  projectedEndDate: string;
  dailyAverage: number;
  daysElapsed: number;
  daysRemaining: number;
  totalDays: number;
  confidence: 'low' | 'medium' | 'high';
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

export interface CategoryForecast {
  categoryId: string;
  categoryName: string;
  currentSpending: number;
  projectedTotal: number;
  color: string;
}

export const calculateSpendingForecast = (
  reportData: ReportData,
  monthlyBudget?: number
): ForecastData => {
  const { totalSpent, startDate, endDate, categories } = reportData;

  // Calculate time periods
  const start = new Date(startDate);
  const end = new Date(endDate);
  const now = new Date();

  const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysElapsed = Math.min(
    Math.ceil((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
    totalDays
  );
  const daysRemaining = Math.max(totalDays - daysElapsed, 0);

  // Calculate daily average and projected total
  const dailyAverage = totalSpent / daysElapsed;
  const projectedTotal = dailyAverage * totalDays;

  // Determine confidence level based on data available
  let confidence: 'low' | 'medium' | 'high' = 'low';
  if (daysElapsed >= 20) confidence = 'high';
  else if (daysElapsed >= 10) confidence = 'medium';

  // Calculate trend (simple moving average comparison)
  const trend = calculateTrend(categories, startDate, daysElapsed);

  // Calculate category forecasts
  const categoryForecasts: CategoryForecast[] = categories.map(cat => {
    const catDailyAvg = cat.totalAmount / daysElapsed;
    const catProjected = catDailyAvg * totalDays;

    return {
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      currentSpending: cat.totalAmount,
      projectedTotal: catProjected,
      color: cat.color
    };
  });

  // Calculate budget comparison if budget provided
  let budgetComparison;
  if (monthlyBudget && monthlyBudget > 0) {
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

  return {
    currentSpending: totalSpent,
    projectedTotal,
    projectedEndDate: endDate,
    dailyAverage,
    daysElapsed,
    daysRemaining,
    totalDays,
    confidence,
    trend,
    categoryForecasts: categoryForecasts.sort((a, b) => b.projectedTotal - a.projectedTotal).slice(0, 5),
    budgetComparison
  };
};

const calculateTrend = (
  categories: CategorySpending[],
  startDate: string,
  daysElapsed: number
): 'increasing' | 'decreasing' | 'stable' => {
  if (daysElapsed < 6) return 'stable'; // Not enough data

  // Split the period into two halves
  const midpoint = Math.floor(daysElapsed / 2);
  const start = new Date(startDate);

  let firstHalfSpending = 0;
  let secondHalfSpending = 0;

  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      if (!tx.date) return;

      const txDate = new Date(tx.date);
      const daysSinceStart = Math.ceil((txDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

      const amt = Math.abs(-tx.amount / 1000);

      if (daysSinceStart <= midpoint) {
        firstHalfSpending += amt;
      } else {
        secondHalfSpending += amt;
      }
    });
  });

  // Normalize to daily averages
  const firstHalfDaily = firstHalfSpending / midpoint;
  const secondHalfDaily = secondHalfSpending / (daysElapsed - midpoint);

  const percentageChange = ((secondHalfDaily - firstHalfDaily) / firstHalfDaily) * 100;

  if (percentageChange > 15) return 'increasing';
  if (percentageChange < -15) return 'decreasing';
  return 'stable';
};

// Generate daily projection data for charts
export const generateDailyProjection = (reportData: ReportData): {
  actual: { day: number; amount: number }[];
  projected: { day: number; amount: number }[];
} => {
  const { totalSpent, startDate, endDate, categories } = reportData;

  const start = new Date(startDate);
  const end = new Date(endDate);
  const now = new Date();

  const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysElapsed = Math.min(
    Math.ceil((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
    totalDays
  );

  // Build daily spending map
  const dailyMap: Record<number, number> = {};

  categories.forEach(cat => {
    cat.transactions?.forEach(tx => {
      if (!tx.date) return;

      const txDate = new Date(tx.date);
      const daysSinceStart = Math.ceil((txDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      if (daysSinceStart >= 1 && daysSinceStart <= totalDays) {
        dailyMap[daysSinceStart] = (dailyMap[daysSinceStart] || 0) + Math.abs(-tx.amount / 1000);
      }
    });
  });

  // Build cumulative actual data
  const actual: { day: number; amount: number }[] = [];
  let cumulative = 0;

  for (let day = 1; day <= daysElapsed; day++) {
    cumulative += dailyMap[day] || 0;
    actual.push({ day, amount: cumulative });
  }

  // Build projected data (linear projection)
  const dailyAverage = totalSpent / daysElapsed;
  const projected: { day: number; amount: number }[] = [];

  for (let day = 1; day <= totalDays; day++) {
    projected.push({ day, amount: dailyAverage * day });
  }

  return { actual, projected };
};
