import { useMemo } from 'react';
import { EffectiveBudget } from '../types';
import { useUserBudgets } from './useUserBudgets';
import { computeEffectiveBudget } from '../utils/budgets/computeEffectiveBudget';

export function useEffectiveBudget(selectedFlag: string): EffectiveBudget {
  const { budgets } = useUserBudgets();
  return useMemo(
    () => computeEffectiveBudget(budgets, selectedFlag),
    [budgets, selectedFlag],
  );
}
