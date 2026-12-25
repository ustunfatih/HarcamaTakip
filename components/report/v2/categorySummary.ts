import type { CategorySpending } from '../../../types';

const rowLimit = 6;

export function categorySummary(items: CategorySpending[], totalSpent: number) {
  const categories = items.filter(item => item.totalAmount > 0)
    .sort((a, b) => b.totalAmount - a.totalAmount);
  const categoryTotal = categories.reduce((sum, item) => sum + item.totalAmount, 0);
  const chartTotal = Math.max(categoryTotal, totalSpent, 0);
  const difference = chartTotal - categoryTotal;
  const unallocatedAmount = difference < 0.005 ? 0 : difference;
  const limit = categories.length > rowLimit || unallocatedAmount > 0 ? rowLimit - 1 : rowLimit;
  const otherCategories = categories.slice(limit);
  const otherAmount = otherCategories.reduce((sum, item) => sum + item.totalAmount, unallocatedAmount);
  const details = categories.map(item => ({
    id: item.categoryId, name: item.categoryName, amount: item.totalAmount, isOther: false,
  }));
  const summary = details.slice(0, limit);
  if (otherAmount > 0) {
    summary.push({ id: 'other', name: 'Diğer', amount: otherAmount, isOther: true });
    summary.sort((a, b) => b.amount - a.amount);
  }
  return { categories, categoryTotal, chartTotal, unallocatedAmount, otherCategories, otherAmount, details, summary };
}
