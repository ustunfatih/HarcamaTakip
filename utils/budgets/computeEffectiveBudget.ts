import { UserBudget, EffectiveBudget } from '../../types';

/**
 * Given the active flag filter and all stored user budgets, returns the
 * aggregated/selected budget view consumed by the UI.
 *
 * selectedFlag === '' (Tümü) → sum all users with monthlyTotal > 0.
 * selectedFlag === 'orange'|'purple'|'fatih' → return that user's budget.
 * If the matched user has monthlyTotal === 0 and no category targets → hasData: false.
 */
export function computeEffectiveBudget(
  budgets: UserBudget[],
  selectedFlag: string,
): EffectiveBudget {
  if (selectedFlag === '') {
    // Tümü: aggregate all users that have any data
    const active = budgets.filter(
      (b) => b.monthlyTotal > 0 || Object.keys(b.categories).length > 0,
    );
    if (active.length === 0) {
      return { hasData: false, monthlyTotal: 0, categoryTargets: {}, source: 'none' };
    }
    const categoryTargets: Record<string, number> = {};
    let monthlyTotal = 0;
    for (const b of active) {
      monthlyTotal += b.monthlyTotal;
      for (const [catId, amt] of Object.entries(b.categories)) {
        categoryTargets[catId] = (categoryTargets[catId] ?? 0) + amt;
      }
    }
    return {
      hasData: true,
      monthlyTotal,
      categoryTargets,
      source: 'all',
      userLabel: 'Tüm kullanıcılar',
    };
  }

  const match = budgets.find((b) => b.flagValue === selectedFlag);
  if (!match || (match.monthlyTotal === 0 && Object.keys(match.categories).length === 0)) {
    return { hasData: false, monthlyTotal: 0, categoryTargets: {}, source: 'none' };
  }

  return {
    hasData: true,
    monthlyTotal: match.monthlyTotal,
    categoryTargets: { ...match.categories },
    source: 'user',
    userLabel: `${match.label} bütçesi`,
  };
}
