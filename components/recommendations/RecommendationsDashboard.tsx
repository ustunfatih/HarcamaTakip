import React, { useMemo, useState } from 'react';
import { ReportData } from '../../types';
import {
  generateRecommendations,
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
            {recommendation.category ? (
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {recommendation.category}
              </div>
            ) : null}
            {recommendation.scenario ? (
              <span className="mt-1 inline-flex px-2 py-0.5 rounded-full text-hig-caption2 font-bold uppercase tracking-wider bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                Örnek senaryo
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        {recommendation.description}
      </p>

      {recommendation.evidence ? (
        <div className="mb-4 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] px-3 py-2 text-xs leading-5 text-gray-600 dark:text-gray-300">
          {recommendation.evidence}
        </div>
      ) : null}

      {recommendation.scenario ? (
        <div className="mb-4 rounded-xl border border-blue-200/70 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-900/10 p-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-bold text-blue-900 dark:text-blue-100">Aylık örnek azaltma senaryosu</span>
            <span className="text-base font-black text-blue-700 dark:text-blue-300 font-financial">
              {formatCurrency(recommendation.scenario.amount)} / ay
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-4 text-blue-800 dark:text-blue-200">
            {recommendation.scenario.formula}. {recommendation.scenario.assumption}
          </p>
        </div>
      ) : null}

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
      {recommendation.scenario ? (
        <button
          onClick={onCreateGoal}
          className={`w-full mt-4 py-3 px-4 rounded-xl font-semibold text-sm hover:opacity-90 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 ${getAdaptiveSurfaceClasses('green', 'soft')}`}
        >
          <Target className="w-4 h-4" />
          <span>Senaryoyu hedef taslağına aktar</span>
        </button>
      ) : null}
    </GlassEffect>
  );
};

export const RecommendationsDashboard: React.FC<RecommendationsDashboardProps> = ({ reportData, recommendations: precomputedRecommendations }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRecommendation, setSelectedRecommendation] = useState<Recommendation | null>(null);

  const recommendations = useMemo(() => {
    return precomputedRecommendations ?? generateRecommendations(reportData);
  }, [precomputedRecommendations, reportData]);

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
      <GlassEffect className="p-6 text-center border border-gray-200 dark:border-gray-800">
        <Zap className="w-10 h-10 text-gray-400 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
          Bu dönemde gösterilecek bir gözlem yok
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Bu, harcamaların dengeli veya geçmişe göre normal olduğu anlamına gelmez; mevcut kurallar yalnızca sınırlı inceleme önerileri üretiyor.
        </p>
      </GlassEffect>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Card */}
      <GlassEffect className="p-5 border border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-blue-900 flex items-center justify-center">
              <Lightbulb className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-black text-blue-900 dark:text-blue-100 uppercase tracking-tight">
                Harcamayı Gözden Geçirin
              </h3>
              <p className="text-hig-caption2 font-bold text-blue-700 dark:text-blue-300 uppercase tracking-widest">
                {recommendations.length} İNCELEME NOKTASI
              </p>
            </div>
          </div>
        </div>

        <p className="border-t border-blue-200 pt-3 text-xs leading-5 text-blue-800 dark:border-blue-800 dark:text-blue-200">
          Aylık senaryolar mevcut dönem hızına dayalı varsayımlardır; ayrı senaryolar birbiriyle örtüşebilir ve toplanarak tasarruf tahmini yapılamaz.
        </p>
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
        prefilledAmount={selectedRecommendation?.scenario?.amount || 0}
        prefilledDescription={selectedRecommendation?.scenario
          ? `${selectedRecommendation.description}\n\n${selectedRecommendation.scenario.formula}. ${selectedRecommendation.scenario.assumption}`
          : selectedRecommendation?.description || ''}
        prefilledCategory={selectedRecommendation?.category}
        onGoalCreated={handleGoalCreated}
      />

      {/* Calculation note */}
      <GlassEffect className="p-5 text-center border border-purple-200 dark:border-emerald-800">
        <Zap className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-800 dark:text-gray-100 mb-1">
          Varsayımları kontrol edin
        </p>
        <p className="text-xs text-gray-600 dark:text-gray-400">
          Tutar gösteren senaryolar 30,4375 günlük aya uyarlanır ve seçili harcama grubunda %10 azalma varsayar. Sonuç tahmin, garanti veya gerçekleşmiş tasarruf değildir.
        </p>
      </GlassEffect>
    </div>
  );
};
