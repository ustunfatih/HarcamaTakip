import React, { useRef, useState } from 'react';
import { X, Target, TrendingDown } from 'lucide-react';
import { GlassEffect } from '../ui/GlassEffect';
import { GlassButton } from '../ui/GlassButton';
import { Heading, Text } from '../ui/Typography';
import { addGoal, SavingsGoal } from '../../utils/goals/goalStorage';
import { formatCurrency } from '../../utils';
import { useFocusTrap } from '../../hooks/useFocusTrap';

interface GoalCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefilledTitle?: string;
  prefilledAmount?: number;
  prefilledDescription?: string;
  prefilledCategory?: string;
  onGoalCreated?: (goal: SavingsGoal) => void;
}

export const GoalCreationModal: React.FC<GoalCreationModalProps> = ({
  isOpen,
  onClose,
  prefilledTitle = '',
  prefilledAmount = 0,
  prefilledDescription = '',
  prefilledCategory,
  onGoalCreated
}) => {
  const dialogRef = useRef<HTMLElement | null>(null);
  useFocusTrap(dialogRef, isOpen);
  const [title, setTitle] = useState(prefilledTitle);
  const [targetAmount, setTargetAmount] = useState(prefilledAmount);
  const [description, setDescription] = useState(prefilledDescription);
  const [deadline, setDeadline] = useState('');

  const handleCreate = () => {
    if (!title || targetAmount <= 0) {
      alert('Lütfen hedef adı ve tutarı girin');
      return;
    }

    const monthlyTarget = deadline ? calculateMonthlyTarget(targetAmount, deadline) : undefined;

    const goal = addGoal({
      title,
      description,
      targetAmount,
      deadline: deadline || undefined,
      category: prefilledCategory,
      monthlyTarget
    });

    if (onGoalCreated) {
      onGoalCreated(goal);
    }

    onClose();

    // Reset form
    setTitle('');
    setTargetAmount(0);
    setDescription('');
    setDeadline('');
  };

  const calculateMonthlyTarget = (target: number, deadlineStr: string): number => {
    const deadlineDate = new Date(deadlineStr);
    const now = new Date();
    const monthsRemaining = Math.max(1, Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30)));
    return target / monthsRemaining;
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-50 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <GlassEffect
          ref={dialogRef}
          className="w-full max-w-md border border-black/10 dark:border-white/10 animate-spring-in outline-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
          tabIndex={-1}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-black/5 dark:border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                <Target className="w-5 h-5 text-white" />
              </div>
              <Heading level={3} id="goal-modal-title" className="text-lg font-bold">
                Tasarruf Hedefi Oluştur
              </Heading>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              aria-label="Kapat"
            >
              <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
          </div>

          {/* Form */}
          <div className="p-5 space-y-4">
            {/* Title */}
            <div>
              <label htmlFor="goal-title" className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                Hedef Adı *
              </label>
              <input
                id="goal-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Yıllık tatil için tasarruf"
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
              />
            </div>

            {/* Target Amount */}
            <div>
              <label htmlFor="goal-amount" className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                Hedef Tutar (₺) *
              </label>
              <input
                id="goal-amount"
                type="number"
                value={targetAmount || ''}
                onChange={(e) => setTargetAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                min="0"
                step="100"
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
              />
              {targetAmount > 0 && (
                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Hedef: <span className="font-financial">{formatCurrency(targetAmount)}</span>
                </Text>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="goal-description" className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                Açıklama
              </label>
              <textarea
                id="goal-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Bu tasarruf hedefinin detayları..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm resize-none"
              />
            </div>

            {/* Deadline */}
            <div>
              <label htmlFor="goal-deadline" className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                Hedef Tarih (Opsiyonel)
              </label>
              <input
                id="goal-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
              />
              {deadline && targetAmount > 0 && (
                <div className="mt-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-start gap-2">
                  <TrendingDown className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <Text className="text-xs text-blue-700 dark:text-blue-300">
                    Aylık <span className="font-financial">{formatCurrency(calculateMonthlyTarget(targetAmount, deadline))}</span> tasarruf etmeniz gerekiyor
                  </Text>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 p-5 border-t border-black/5 dark:border-white/5">
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold text-sm hover:opacity-80 transition-opacity"
            >
              İptal
            </button>
            <GlassButton
              onClick={handleCreate}
              variant="primary"
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white"
            >
              Hedef Oluştur
            </GlassButton>
          </div>
        </GlassEffect>
      </div>
    </>
  );
};
