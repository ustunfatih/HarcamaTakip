export interface SavingsGoal {
  id: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
  completed: boolean;
  monthlyTarget?: number;
}

const GOALS_STORAGE_KEY = 'harcamatakip_savings_goals';

export const saveGoals = (goals: SavingsGoal[]): void => {
  try {
    localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
  } catch (error) {
    console.error('Failed to save goals:', error);
  }
};

export const loadGoals = (): SavingsGoal[] => {
  try {
    const stored = localStorage.getItem(GOALS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load goals:', error);
    return [];
  }
};

export const addGoal = (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'updatedAt' | 'currentAmount' | 'completed'>): SavingsGoal => {
  const goals = loadGoals();
  const newGoal: SavingsGoal = {
    ...goal,
    id: `goal_${Date.now()}`,
    currentAmount: 0,
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  goals.push(newGoal);
  saveGoals(goals);

  // Notify listeners that goals have been updated
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('goalsUpdated'));
  }

  return newGoal;
};

export const updateGoal = (id: string, updates: Partial<SavingsGoal>): void => {
  const goals = loadGoals();
  const index = goals.findIndex(g => g.id === id);

  if (index !== -1) {
    goals[index] = {
      ...goals[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveGoals(goals);
  }
};

export const deleteGoal = (id: string): void => {
  const goals = loadGoals();
  const filtered = goals.filter(g => g.id !== id);
  saveGoals(filtered);
};

export const updateGoalProgress = (id: string, amount: number): void => {
  const goals = loadGoals();
  const goal = goals.find(g => g.id === id);

  if (goal) {
    goal.currentAmount = amount;
    goal.completed = amount >= goal.targetAmount;
    goal.updatedAt = new Date().toISOString();
    saveGoals(goals);
  }
};
