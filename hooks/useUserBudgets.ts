import { useCallback, useEffect, useState } from 'react';
import { UserBudget } from '../types';
import {
  loadUserBudgets,
  saveUserBudgets,
  removeCategoryTarget as storageRemoveCategoryTarget,
  USER_BUDGETS_EVENT,
} from '../utils/budgets/userBudgetStorage';
import { fetchBudgetsFromServer, pushBudgetsToServer } from '../services/budgetApi';

export interface UseUserBudgetsResult {
  budgets: UserBudget[];
  setBudget: (budget: UserBudget) => void;
  setCategoryTarget: (userId: string, categoryId: string, amount: number) => void;
  removeCategoryTarget: (userId: string, categoryId: string) => void;
}

export function useUserBudgets(): UseUserBudgetsResult {
  const [budgets, setBudgets] = useState<UserBudget[]>(() => loadUserBudgets());

  // On mount: fetch from server (authoritative source) and merge into local state
  useEffect(() => {
    fetchBudgetsFromServer().then((serverBudgets) => {
      if (!serverBudgets) return;
      // Merge: server wins over local defaults, but keep local changes made after server's updatedAt
      const local = loadUserBudgets();
      const merged = serverBudgets.map((serverBudget) => {
        const localBudget = local.find((b) => b.id === serverBudget.id);
        if (!localBudget) return serverBudget;
        const serverTs = serverBudget.updatedAt ? new Date(serverBudget.updatedAt).getTime() : 0;
        const localTs = localBudget.updatedAt ? new Date(localBudget.updatedAt).getTime() : 0;
        return localTs > serverTs ? localBudget : serverBudget;
      });
      saveUserBudgets(merged);
      setBudgets(merged);
    });
  }, []);

  useEffect(() => {
    const onUpdate = () => setBudgets(loadUserBudgets());
    window.addEventListener(USER_BUDGETS_EVENT, onUpdate);
    return () => window.removeEventListener(USER_BUDGETS_EVENT, onUpdate);
  }, []);

  const persistAll = useCallback((updatedBudgets: UserBudget[]) => {
    saveUserBudgets(updatedBudgets);
    pushBudgetsToServer(updatedBudgets);
  }, []);

  const setBudget = useCallback((budget: UserBudget) => {
    const all = loadUserBudgets();
    const idx = all.findIndex((b) => b.id === budget.id);
    const updated = { ...budget, updatedAt: new Date().toISOString() };
    if (idx !== -1) {
      all[idx] = updated;
    } else {
      all.push(updated);
    }
    persistAll(all);
  }, [persistAll]);

  const setCategoryTarget = useCallback(
    (userId: string, categoryId: string, amount: number) => {
      const all = loadUserBudgets();
      const target = all.find((b) => b.id === userId);
      if (target) {
        target.categories = { ...target.categories, [categoryId]: amount };
        target.updatedAt = new Date().toISOString();
        persistAll(all);
      }
    },
    [persistAll],
  );

  const removeCategoryTarget = useCallback(
    (userId: string, categoryId: string) => {
      storageRemoveCategoryTarget(userId, categoryId);
      pushBudgetsToServer(loadUserBudgets());
    },
    [],
  );

  return { budgets, setBudget, setCategoryTarget, removeCategoryTarget };
}
