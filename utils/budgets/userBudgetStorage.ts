import { UserBudget } from '../../types';

const KEY = 'harcamatakip_user_budgets';
const EVENT = 'userBudgetsUpdated';

const DEFAULT_BUDGETS: UserBudget[] = [
  { id: 'baris',  flagValue: 'orange', label: 'Barış',  monthlyTotal: 0, categories: {}, updatedAt: '' },
  { id: 'sengul', flagValue: 'purple', label: 'Şengül', monthlyTotal: 0, categories: {}, updatedAt: '' },
  { id: 'fatih',  flagValue: 'fatih',  label: 'Fatih',  monthlyTotal: 0, categories: {}, updatedAt: '' },
];

export const loadUserBudgets = (): UserBudget[] => {
  try {
    const stored = localStorage.getItem(KEY);
    if (!stored) return DEFAULT_BUDGETS.map((b) => ({ ...b }));
    const parsed: UserBudget[] = JSON.parse(stored);
    // Ensure all three default users always exist
    const byId = new Map(parsed.map((b) => [b.id, b]));
    return DEFAULT_BUDGETS.map((def) => byId.get(def.id) ?? { ...def });
  } catch {
    return DEFAULT_BUDGETS.map((b) => ({ ...b }));
  }
};

export const saveUserBudgets = (budgets: UserBudget[]): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify(budgets));
  } catch (e) {
    console.error('Failed to save user budgets:', e);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENT));
  }
};

export const upsertUserBudget = (budget: UserBudget): void => {
  const all = loadUserBudgets();
  const idx = all.findIndex((b) => b.id === budget.id);
  const updated = { ...budget, updatedAt: new Date().toISOString() };
  if (idx !== -1) {
    all[idx] = updated;
  } else {
    all.push(updated);
  }
  saveUserBudgets(all);
};

export const removeCategoryTarget = (userId: string, categoryId: string): void => {
  const all = loadUserBudgets();
  const target = all.find((b) => b.id === userId);
  if (target) {
    const next = { ...target.categories };
    delete next[categoryId];
    target.categories = next;
    target.updatedAt = new Date().toISOString();
    saveUserBudgets(all);
  }
};

export const clearUserBudget = (userId: string): void => {
  const all = loadUserBudgets();
  const target = all.find((b) => b.id === userId);
  if (target) {
    target.monthlyTotal = 0;
    target.categories = {};
    target.updatedAt = new Date().toISOString();
    saveUserBudgets(all);
  }
};

export const USER_BUDGETS_EVENT = EVENT;
