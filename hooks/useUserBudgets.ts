import { useCallback, useEffect, useState } from 'react';
import { UserBudget } from '../types';
import {
  loadUserBudgets,
  upsertUserBudget,
  removeCategoryTarget as storageRemoveCategoryTarget,
  USER_BUDGETS_EVENT,
} from '../utils/budgets/userBudgetStorage';

export interface UseUserBudgetsResult {
  budgets: UserBudget[];
  setBudget: (budget: UserBudget) => void;
  setCategoryTarget: (userId: string, categoryId: string, amount: number) => void;
  removeCategoryTarget: (userId: string, categoryId: string) => void;
}

export function useUserBudgets(): UseUserBudgetsResult {
  const [budgets, setBudgets] = useState<UserBudget[]>(() => loadUserBudgets());

  useEffect(() => {
    const onUpdate = () => setBudgets(loadUserBudgets());
    window.addEventListener(USER_BUDGETS_EVENT, onUpdate);
    return () => window.removeEventListener(USER_BUDGETS_EVENT, onUpdate);
  }, []);

  const setBudget = useCallback((budget: UserBudget) => {
    upsertUserBudget(budget);
  }, []);

  const setCategoryTarget = useCallback(
    (userId: string, categoryId: string, amount: number) => {
      const all = loadUserBudgets();
      const target = all.find((b) => b.id === userId);
      if (target) {
        target.categories = { ...target.categories, [categoryId]: amount };
        target.updatedAt = new Date().toISOString();
        upsertUserBudget(target);
      }
    },
    [],
  );

  const removeCategoryTarget = useCallback(
    (userId: string, categoryId: string) => {
      storageRemoveCategoryTarget(userId, categoryId);
    },
    [],
  );

  return { budgets, setBudget, setCategoryTarget, removeCategoryTarget };
}
