import { UserBudget } from '../types';

export async function fetchBudgetsFromServer(): Promise<UserBudget[] | null> {
  try {
    const res = await fetch('/api/budgets');
    if (!res.ok) return null;
    return (await res.json()) as UserBudget[];
  } catch {
    return null;
  }
}

export async function pushBudgetsToServer(budgets: UserBudget[]): Promise<boolean> {
  try {
    const res = await fetch('/api/budgets', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(budgets),
    });
    return res.ok;
  } catch {
    return false;
  }
}
