/**
 * Server-side port of the pure budget helpers used by the web client
 * (utils/budgets/computeEffectiveBudget.ts + utils/budgets/prorateBudget.ts).
 * Kept in sync manually — both are small and stable.
 */

/**
 * Given the active flag filter and all stored user budgets, return the
 * aggregated/selected monthly category targets.
 *
 * selectedFlag === '' (Tümü) → sum all users with any data.
 * selectedFlag === 'orange'|'purple'|'fatih' → that user's budget.
 * Returns { hasData, monthlyTotal, categoryTargets } (categoryTargets keyed by
 * YNAB category id → monthly target amount in currency units).
 */
export function computeEffectiveBudget(budgets, selectedFlag) {
  const empty = { hasData: false, monthlyTotal: 0, categoryTargets: {} };
  if (!Array.isArray(budgets)) return empty;

  if (selectedFlag === '' || selectedFlag == null) {
    const active = budgets.filter(
      (b) => b.monthlyTotal > 0 || Object.keys(b.categories || {}).length > 0,
    );
    if (active.length === 0) return empty;

    const categoryTargets = {};
    let monthlyTotal = 0;
    for (const b of active) {
      monthlyTotal += b.monthlyTotal || 0;
      for (const [catId, amt] of Object.entries(b.categories || {})) {
        categoryTargets[catId] = (categoryTargets[catId] ?? 0) + amt;
      }
    }
    return { hasData: true, monthlyTotal, categoryTargets };
  }

  const match = budgets.find((b) => b.flagValue === selectedFlag);
  if (!match || (match.monthlyTotal === 0 && Object.keys(match.categories || {}).length === 0)) {
    return empty;
  }
  return {
    hasData: true,
    monthlyTotal: match.monthlyTotal || 0,
    categoryTargets: { ...(match.categories || {}) },
  };
}

/**
 * Scale a monthly target to the selected date range. Anchored to the calendar
 * month containing startDate so panning forward/back doesn't cause jumps.
 */
export function prorateMonthlyTarget(monthlyTarget, startDate, endDate) {
  if (!(monthlyTarget > 0)) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const daysInPeriod = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / 86400000) + 1,
  );
  const lastOfMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  const daysInMonth = lastOfMonth.getDate();
  return monthlyTarget * (daysInPeriod / daysInMonth);
}
