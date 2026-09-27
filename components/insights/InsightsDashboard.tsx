import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import { generateInsights, Insight } from '../../utils/insights/generateInsights';
import { InsightCard } from './InsightCard';
import { Sparkles } from 'lucide-react';

interface InsightsDashboardProps {
  reportData: ReportData;
  insights?: Insight[];
}

export const InsightsDashboard: React.FC<InsightsDashboardProps> = ({ reportData, insights: precomputedInsights }) => {
  const insights = useMemo(() => {
    return precomputedInsights ?? generateInsights(reportData);
  }, [precomputedInsights, reportData]);

  if (insights.length === 0) {
    return (
      <div className="fintech-card p-8 text-center">
        <Sparkles className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Bu dönemde mevcut kurallarla gösterilecek bir içgörü oluşmadı. Bu, harcamaların normal olduğu anlamına gelmez.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="px-1">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-tight">
            Akıllı İçgörüler
          </h2>
        </div>
        <p className="text-hig-caption2 font-bold text-gray-400 uppercase tracking-widest">
          KURAL TABANLI ÖZET • {insights.length} İÇGÖRÜ
        </p>
      </div>

      {/* Insights Grid */}
      <div className="grid gap-4">
        {insights.map((insight, index) => (
          <InsightCard key={insight.id} insight={insight} index={index} />
        ))}
      </div>
    </div>
  );
};
