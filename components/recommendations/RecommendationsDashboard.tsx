import React, { useMemo, useState } from 'react';
import { ReportData } from '../../types';
import {
  generateRecommendations,
  getDifficultyColor,
  getImpactColor,
  Recommendation
} from '../../utils/recommendations/generateRecommendations';
import { getAdaptiveSurfaceClasses } from '../../utils/ui/adaptiveSurface';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { Lightbulb, TrendingDown, CheckSquare, Target, Zap } from 'lucide-react';
import { GoalCreationModal } from '../goals/GoalCreationModal';

interface RecommendationsDashboardProps {
  reportData: ReportData;
  recommendations?: Recommendation[];
}

const RecommendationCard: React.FC<{
  recommendation: Recommendation;
  index: number;
  onCreateGoal: () => void;
}> = ({ recommendation, index, onCreateGoal }) => {
  const difficultyColors = getDifficultyColor(recommendation.difficulty);
  const impactColors = getImpactColor(recommendation.impact);

  return (
    <GlassEffect
      className="p-5 border border-black/5 dark:border-white/10 animate-spring-in"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3 flex-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center flex-shrink-0">
            <TrendingDown className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-base font-bold text-gray-900 dark:text-white mb-1">
              {recommendation.title}
            </h4>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-hig-caption2 font-black uppercase tracking-widest ${difficultyColors.bg} ${difficultyColors.text}`}>
                {difficultyColors.label}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-hig-caption2 font-black uppercase tracking-widest ${impactColors.bg} ${impactColors.text}`}>
                {impactColors.label} Etki
              </span>
            </div>
          </div>
        </div>

        {/* Savings Badge */}
        <div className="flex-shrink-0 text-right">
          <div className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">
            TAHMİNİ TASARRUF
          </div>
          <div className="text-lg sm:text-2xl font-black text-green-600 dark:text-green-400 font-financial">
            {formatCurrency(recommendation.potentialSavings)}
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        {recommendation.description}
      </p>

      {/* Action Steps */}
      <div className="space-y-2 pt-4 border-t border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
            Aksiyon Adımları
          </span>
        </div>
        {recommendation.actionSteps.map((step, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-hig-caption2 font-bold text-emerald-600 dark:text-emerald-400">
                {idx + 1}
              </span>
            </div>
            <span className="text-xs text-gray-600 dark:text-gray-400 flex-1">
              {step}
            </span>
          </div>
        ))}
      </div>

      {/* Action Button */}
      <button
        onClick={onCreateGoal}
        className={`w-full mt-4 py-3 px-4 rounded-xl font-semibold text-sm hover:opacity-90 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 ${getAdaptiveSurfaceClasses('green', 'soft')}`}
      >
        <Target className="w-4 h-4" />
        <span>Bu Tasarrufu Hedefle</span>
      </button>
    </GlassEffect>
  );
};

export const RecommendationsDashboard: React.FC<RecommendationsDashboardProps> = ({ reportData, recommendations: precomputedRecommendations }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRecommendation, setSelectedRecommendation] = useState<Recommendation | null>(null);

  const recommendations = useMemo(() => {
    return precomputedRecommendations ?? generateRecommendations(reportData);
  }, [precomputedRecommendations, reportData]);

  const totalPotentialSavings = useMemo(() => {
    return recommendations.reduce((sum, rec) => sum + rec.potentialSavings, 0);
  }, [recommendations]);

  const handleCreateGoal = (recommendation: Recommendation) => {
    setSelectedRecommendation(recommendation);
    setIsModalOpen(true);
  };

  const handleGoalCreated = () => {
    // Optionally show a success message
    alert('✅ Tasarruf hedefi oluşturuldu! Hedeflerinizi aşağıdaki "Tasarruf Hedefleri" bölümünden takip edebilirsiniz.');
  };

  if (recommendations.length === 0) {
    return (
      <GlassEffect className="p-6 text-center border border-green-200 dark:border-green-800">
        <Zap className="w-10 h-10 text-green-500 mx-auto mb-2" />
        <p className="text-sm font-bold text-green-600 dark:text-green-400 mb-1">
          Harika Gidiyorsunuz!
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Harcamalarınız dengeli görünüyor. Şimdilik yeni öneri yok.
        </p>
      </GlassEffect>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Card */}
      <GlassEffect className="p-5 border border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-green-900 flex items-center justify-center">
              <Lightbulb className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="text-lg font-black text-green-900 dark:text-green-100 uppercase tracking-tight">
                Tasarruf Fırsatları
              </h3>
              <p className="text-hig-caption2 font-bold text-green-700 dark:text-green-300 uppercase tracking-widest">
                {recommendations.length} ÖNERİ BULUNDU
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-green-200 dark:border-green-800">
          <span className="text-sm font-bold text-green-800 dark:text-green-200">
            Toplam Tasarruf Potansiyeli
          </span>
          <span className="text-xl sm:text-3xl font-black text-green-600 dark:text-green-400 font-financial">
            {formatCurrency(totalPotentialSavings)}
          </span>
        </div>
      </GlassEffect>

      {/* Recommendations List */}
      <div className="space-y-4">
        {recommendations.map((recommendation, index) => (
          <RecommendationCard
            key={recommendation.id}
            recommendation={recommendation}
            index={index}
            onCreateGoal={() => handleCreateGoal(recommendation)}
          />
        ))}
      </div>

      {/* Goal Creation Modal */}
      <GoalCreationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        prefilledTitle={selectedRecommendation?.title || ''}
        prefilledAmount={selectedRecommendation?.potentialSavings || 0}
        prefilledDescription={selectedRecommendation?.description || ''}
        prefilledCategory={selectedRecommendation?.category}
        onGoalCreated={handleGoalCreated}
      />

      {/* Motivation Card */}
      <GlassEffect className="p-5 text-center border border-purple-200 dark:border-emerald-800">
        <Zap className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
        <p className="text-sm font-bold text-emerald-900 dark:text-emerald-100 mb-1">
          Küçük Değişiklikler, Büyük Sonuçlar
        </p>
        <p className="text-xs text-emerald-700 dark:text-purple-300">
          Bu önerileri uygulayarak yılda{' '}
          <span className="font-black font-financial">{formatCurrency(totalPotentialSavings * 12)}</span>{' '}
          tasarruf edebilirsiniz!
        </p>
      </GlassEffect>
    </div>
  );
};
