import React from 'react';
import {
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Flame,
  Award,
  Calendar,
  Repeat,
  AlertTriangle,
  CheckCircle,
  PiggyBank
} from 'lucide-react';
import { Insight, getInsightColorClasses } from '../../utils/insights/generateInsights';
import { GlassEffect } from '../ui/GlassEffect';
import { Text } from '../ui/Typography';

interface InsightCardProps {
  insight: Insight;
  index?: number;
}

const iconComponents: Record<string, any> = {
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Flame,
  Award,
  Calendar,
  Repeat,
  AlertTriangle,
  CheckCircle,
  PiggyBank
};

const currencyTokenPattern = /([₺$€£]\s?-?\d[\d.,]*)/g;
const singleCurrencyTokenPattern = /^([₺$€£]\s?-?\d[\d.,]*)$/;

export const InsightCard: React.FC<InsightCardProps> = ({ insight, index = 0 }) => {
  const IconComponent = iconComponents[insight.icon] || AlertCircle;
  const colors = getInsightColorClasses(insight.color);
  const descriptionParts = insight.description.split(currencyTokenPattern);

  const severityBadges: Record<string, { label: string; className: string }> = {
    critical: {
      label: 'Kritik',
      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    },
    warning: {
      label: 'Uyarı',
      className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
    },
    info: {
      label: 'Bilgi',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
    },
    success: {
      label: 'Başarı',
      className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
    }
  };

  const badge = severityBadges[insight.severity];

  return (
    <GlassEffect
      className={`p-5 border ${colors.border} relative overflow-hidden transition-all duration-200 hover:scale-[1.01] hover:shadow-lg active:scale-[0.99] animate-fade-in`}
      style={{
        animationDelay: `${index * 50}ms`
      }}
    >
      {/* Background gradient decoration */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          background: `radial-gradient(circle at top right, currentColor 0%, transparent 70%)`
        }}
      />

      {/* Background icon decoration */}
      <div className={`absolute top-0 right-0 p-6 opacity-[0.05] transform scale-[3] ${colors.text}`}>
        <IconComponent size={64} />
      </div>

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl ${colors.bg} flex items-center justify-center shadow-sm`}>
              <IconComponent className={colors.text} size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">{insight.title}</h3>
              <span className={`inline-block px-2 py-0.5 rounded-full text-hig-caption2 font-black uppercase tracking-widest mt-1 ${badge.className}`}>
                {badge.label}
              </span>
            </div>
          </div>

          {/* Value badge */}
          {insight.value && (
            <div className={`px-3 py-1.5 rounded-xl ${colors.bg} ${colors.text} text-sm font-bold font-financial`}>
              {insight.value}
            </div>
          )}
        </div>

        {/* Description */}
        <Text className="text-gray-600 dark:text-gray-400 mb-3 text-sm">
          {descriptionParts.map((part, idx) => (
            singleCurrencyTokenPattern.test(part) ? (
              <span key={`amount-${idx}`} className="font-financial">
                {part}
              </span>
            ) : (
              <React.Fragment key={`text-${idx}`}>{part}</React.Fragment>
            )
          ))}
        </Text>

        {/* Percentage bar (if applicable) */}
        {insight.percentage !== undefined && (
          <div className="mb-3">
            <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden relative">
              <div
                className={`h-full rounded-full relative overflow-hidden`}
                style={{
                  width: `${Math.min(insight.percentage, 100)}%`,
                  background: `linear-gradient(90deg, var(--tw-gradient-from), var(--tw-gradient-to))`,
                  animation: 'progressFill 800ms cubic-bezier(0.16, 1, 0.3, 1) forwards'
                }}
              >
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                    animation: 'shimmer 2s linear infinite'
                  }}
                />
              </div>
            </div>
            <Text className="text-gray-500 dark:text-gray-400 mt-1 text-xs font-bold">
              %{insight.percentage.toFixed(1)}
            </Text>
          </div>
        )}

        {/* Action button */}
        {insight.actionable && insight.action && (
          <div className={`pt-3 border-t ${colors.border}`}>
            <button
              onClick={() => {
                const category = insight.category || 'ilgili kategoride';
                alert(`💡 ${insight.action}\n\n${category ? `"${category}" kategorisine göz atın ve` : ''} harcamalarınızı gözden geçirin.`);
              }}
              className={`w-full py-2.5 px-4 rounded-xl ${colors.bg} ${colors.text} text-sm font-semibold hover:opacity-80 active:scale-95 transition-all flex items-center justify-center gap-2`}
            >
              <span>{insight.action}</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </GlassEffect>
  );
};
