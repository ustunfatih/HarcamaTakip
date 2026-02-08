import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, CheckCircle, Trash2, Calendar } from 'lucide-react';
import { GlassEffect } from '../ui/GlassEffect';
import { Text } from '../ui/Typography';
import { loadGoals, deleteGoal, SavingsGoal } from '../../utils/goals/goalStorage';
import { formatCurrency } from '../../utils';

export const GoalsTracker: React.FC = () => {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);

  const loadGoalsData = () => {
    const loadedGoals = loadGoals();
    setGoals(loadedGoals);
  };

  useEffect(() => {
    loadGoalsData();

    // Listen for goal updates from other components
    const handleGoalsUpdate = () => {
      loadGoalsData();
    };

    window.addEventListener('goalsUpdated', handleGoalsUpdate);
    return () => window.removeEventListener('goalsUpdated', handleGoalsUpdate);
  }, []);

  const handleDelete = (id: string) => {
    if (confirm('Bu hedefi silmek istediğinize emin misiniz?')) {
      deleteGoal(id);
      loadGoalsData();
      // Notify other components
      window.dispatchEvent(new Event('goalsUpdated'));
    }
  };

  if (goals.length === 0) {
    return (
      <GlassEffect className="p-6 text-center border border-gray-200 dark:border-gray-800">
        <Target className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
        <Text className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-1">
          Henüz Hedef Oluşturmadınız
        </Text>
        <Text className="text-xs text-gray-400">
          Önerilerdeki "Bu Tasarrufu Hedefle" butonuna tıklayarak hedef oluşturabilirsiniz.
        </Text>
      </GlassEffect>
    );
  }

  return (
    <div className="space-y-3">
      {goals.map((goal) => {
        const progress = (goal.currentAmount / goal.targetAmount) * 100;
        const remaining = goal.targetAmount - goal.currentAmount;
        const daysRemaining = goal.deadline
          ? Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : null;

        return (
          <GlassEffect
            key={goal.id}
            className="p-4 border border-black/5 dark:border-white/10"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-start gap-3 flex-1">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  goal.completed
                    ? 'bg-green-100 dark:bg-green-900/30'
                    : 'bg-blue-100 dark:bg-blue-900/30'
                }`}>
                  {goal.completed ? (
                    <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-1">
                    {goal.title}
                  </h4>
                  {goal.description && (
                    <Text className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                      {goal.description}
                    </Text>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleDelete(goal.id)}
                className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
                aria-label="Hedefi sil"
              >
                <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <Text className="text-xs text-gray-600 dark:text-gray-400">
                  <span className="font-financial">{formatCurrency(goal.currentAmount)}</span> / <span className="font-financial">{formatCurrency(goal.targetAmount)}</span>
                </Text>
                <Text className={`text-xs font-bold ${
                  goal.completed
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-blue-600 dark:text-blue-400'
                }`}>
                  %{progress.toFixed(0)}
                </Text>
              </div>
              <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    goal.completed
                      ? 'bg-green-500'
                      : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
            </div>

            {/* Details */}
            <div className="flex items-center gap-4 text-xs">
              {!goal.completed && remaining > 0 && (
                <div className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                  <TrendingUp className="w-3 h-3" />
                  <span className="font-bold"><span className="font-financial">{formatCurrency(remaining)}</span> kaldı</span>
                </div>
              )}

              {daysRemaining !== null && (
                <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                  <Calendar className="w-3 h-3" />
                  <span>{daysRemaining > 0 ? `${daysRemaining} gün` : 'Süre doldu'}</span>
                </div>
              )}

              {goal.monthlyTarget && !goal.completed && (
                <div className="flex items-center gap-1 text-orange-600 dark:text-orange-400">
                  <span className="font-bold">Aylık: <span className="font-financial">{formatCurrency(goal.monthlyTarget)}</span></span>
                </div>
              )}
            </div>
          </GlassEffect>
        );
      })}
    </div>
  );
};
