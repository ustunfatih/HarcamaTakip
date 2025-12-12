import React, { useMemo, useState, useEffect } from 'react';
import { Target, TrendingUp, TrendingDown, Minus, ChevronDown } from 'lucide-react';
import { formatCurrency } from '../utils';
import { ReportData } from '../types';

/**
 * ComparativeSpendingRings - iOS Design System
 *
 * Apple Watch Activity Rings inspired visualization comparing
 * spending across different categories or time periods.
 *
 * Design principles:
 * - Doherty Threshold: Animated ring fill on mount
 * - iOS Activity Rings: Concentric circles with progress
 * - Progressive disclosure: Tap ring for details
 * - Color coding: Each ring has distinct color
 */

interface ComparativeSpendingRingsProps {
  reportData: ReportData;
  comparisonData?: {
    currentPeriodSpending: number;
    previousPeriodSpending: number;
    currentLabel: string;
    previousLabel: string;
  };
}

// iOS Activity Ring Colors
const RING_COLORS = [
  { main: '#FF2D55', glow: 'rgba(255, 45, 85, 0.3)' },    // Pink/Red (Move)
  { main: '#30D158', glow: 'rgba(48, 209, 88, 0.3)' },    // Green (Exercise)
  { main: '#5AC8FA', glow: 'rgba(90, 200, 250, 0.3)' },   // Blue (Stand)
  { main: '#FF9500', glow: 'rgba(255, 149, 0, 0.3)' },    // Orange
  { main: '#AF52DE', glow: 'rgba(175, 82, 222, 0.3)' },   // Purple
];

interface RingData {
  id: string;
  name: string;
  current: number;
  target: number; // Previous period or budget
  percentage: number;
  color: typeof RING_COLORS[0];
}

interface AnimatedRingProps {
  ring: RingData;
  radius: number;
  strokeWidth: number;
  delay: number;
  isSelected: boolean;
  onSelect: () => void;
}

const AnimatedRing: React.FC<AnimatedRingProps> = ({
  ring,
  radius,
  strokeWidth,
  delay,
  isSelected,
  onSelect,
}) => {
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedProgress(Math.min(ring.percentage, 150)); // Cap at 150% for visual
    }, delay);
    return () => clearTimeout(timer);
  }, [ring.percentage, delay]);

  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedProgress / 100) * circumference;

  return (
    <g
      className="cursor-pointer"
      onClick={onSelect}
      style={{ filter: isSelected ? `drop-shadow(0 0 12px ${ring.color.glow})` : undefined }}
    >
      {/* Background ring */}
      <circle
        cx="100"
        cy="100"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-[#F5F5F7] dark:text-[#2C2C2E]"
        opacity={0.5}
      />

      {/* Progress ring */}
      <circle
        cx="100"
        cy="100"
        r={radius}
        fill="none"
        stroke={ring.color.main}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{
          transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: 'rotate(-90deg)',
          transformOrigin: '100px 100px',
        }}
      />

      {/* Over 100% indicator */}
      {ring.percentage > 100 && (
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke={ring.color.main}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - ((animatedProgress - 100) / 100) * circumference}
          opacity={0.5}
          style={{
            transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: 'rotate(-90deg)',
            transformOrigin: '100px 100px',
          }}
        />
      )}
    </g>
  );
};

export const ComparativeSpendingRings: React.FC<ComparativeSpendingRingsProps> = ({
  reportData,
  comparisonData,
}) => {
  const [selectedRing, setSelectedRing] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'categories' | 'budget'>('categories');

  // Calculate ring data for top categories
  const ringData = useMemo((): RingData[] => {
    if (viewMode === 'categories') {
      // Show top 5 categories as rings
      const topCategories = [...reportData.categories]
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 5);

      const maxAmount = topCategories[0]?.totalAmount || 1;

      return topCategories.map((cat, index) => ({
        id: cat.categoryId,
        name: cat.categoryName,
        current: cat.totalAmount,
        target: maxAmount, // Compare against top category
        percentage: (cat.totalAmount / maxAmount) * 100,
        color: RING_COLORS[index % RING_COLORS.length],
      }));
    } else {
      // Budget comparison mode (if comparison data available)
      if (comparisonData) {
        return [{
          id: 'current',
          name: comparisonData.currentLabel,
          current: comparisonData.currentPeriodSpending,
          target: comparisonData.previousPeriodSpending,
          percentage: comparisonData.previousPeriodSpending > 0
            ? (comparisonData.currentPeriodSpending / comparisonData.previousPeriodSpending) * 100
            : 0,
          color: RING_COLORS[0],
        }];
      }
      return [];
    }
  }, [reportData, comparisonData, viewMode]);

  // Get selected ring details
  const selectedRingData = selectedRing
    ? ringData.find(r => r.id === selectedRing)
    : null;

  // Calculate totals
  const totals = useMemo(() => {
    const total = ringData.reduce((sum, r) => sum + r.current, 0);
    const avg = ringData.length > 0 ? total / ringData.length : 0;
    return { total, avg };
  }, [ringData]);

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 mb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#FF2D55]" />
          <span className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
            Kategori Halkaları
          </span>
        </div>

        {/* View Mode Toggle */}
        {comparisonData && (
          <button
            onClick={() => setViewMode(viewMode === 'categories' ? 'budget' : 'categories')}
            className="flex items-center gap-1 px-3 min-h-[44px] text-[12px] font-medium text-[#007AFF] hover:text-[#0056B3] hover:bg-[#007AFF]/10 rounded-lg transition-colors"
          >
            {viewMode === 'categories' ? 'Bütçe' : 'Kategoriler'}
            <ChevronDown className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-6">
        {/* Rings SVG */}
        <div className="relative flex-shrink-0">
          <svg width="200" height="200" viewBox="0 0 200 200">
            {ringData.map((ring, index) => (
              <AnimatedRing
                key={ring.id}
                ring={ring}
                radius={85 - index * 16}
                strokeWidth={12}
                delay={200 + index * 150}
                isSelected={selectedRing === ring.id}
                onSelect={() => setSelectedRing(selectedRing === ring.id ? null : ring.id)}
              />
            ))}

            {/* Center content */}
            <g>
              <text
                x="100"
                y="92"
                textAnchor="middle"
                className="fill-[#1D1D1F] dark:fill-white text-[24px] font-bold"
              >
                {ringData.length}
              </text>
              <text
                x="100"
                y="112"
                textAnchor="middle"
                className="fill-[#8E8E93] text-[11px] font-medium"
              >
                Kategori
              </text>
            </g>
          </svg>

          {/* Touch hint */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-[#8E8E93] whitespace-nowrap">
            Detay için dokunun
          </div>
        </div>

        {/* Ring Legend & Details */}
        <div className="flex-1 w-full">
          {selectedRingData ? (
            // Selected Ring Details
            <div className="p-4 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl animate-in fade-in slide-in-from-right-2">
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: selectedRingData.color.main }}
                />
                <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-white">
                  {selectedRingData.name}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                    Harcama
                  </span>
                  <span className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
                    {formatCurrency(selectedRingData.current)}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                    Hedef/Referans
                  </span>
                  <span className="text-[15px] text-[#6E6E73] dark:text-[#8E8E93]">
                    {formatCurrency(selectedRingData.target)}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-black/5 dark:border-white/10">
                  <span className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93]">
                    Oran
                  </span>
                  <span
                    className="flex items-center gap-1 text-[15px] font-semibold"
                    style={{ color: selectedRingData.color.main }}
                  >
                    {selectedRingData.percentage > 100 ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : selectedRingData.percentage < 100 ? (
                      <TrendingDown className="w-4 h-4" />
                    ) : (
                      <Minus className="w-4 h-4" />
                    )}
                    {selectedRingData.percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          ) : (
            // Legend List - 44pt minimum touch targets (Fitts's Law)
            <div className="space-y-1">
              {ringData.map((ring) => (
                <button
                  key={ring.id}
                  onClick={() => setSelectedRing(ring.id)}
                  className="w-full flex items-center justify-between p-3 min-h-[44px] rounded-xl hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors group"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full transition-transform group-hover:scale-110"
                      style={{ backgroundColor: ring.color.main }}
                    />
                    <span className="text-[13px] font-medium text-[#1D1D1F] dark:text-white truncate max-w-[120px]">
                      {ring.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-[#1D1D1F] dark:text-white">
                      {formatCurrency(ring.current)}
                    </span>
                    <span
                      className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{
                        color: ring.color.main,
                        backgroundColor: `${ring.color.main}15`,
                      }}
                    >
                      {ring.percentage.toFixed(0)}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-black/5 dark:border-white/10">
            <div>
              <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
                Toplam
              </div>
              <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
                {formatCurrency(totals.total)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase">
                Ortalama
              </div>
              <div className="text-[17px] font-bold text-[#1D1D1F] dark:text-white">
                {formatCurrency(totals.avg)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress bars for quick overview */}
      <div className="mt-5 pt-4 border-t border-black/5 dark:border-white/10">
        <div className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase mb-3">
          Kategori Dağılımı
        </div>
        <div className="flex h-3 rounded-full overflow-hidden bg-[#F5F5F7] dark:bg-[#2C2C2E]">
          {ringData.map((ring, index) => {
            const totalSpending = ringData.reduce((sum, r) => sum + r.current, 0);
            const width = totalSpending > 0 ? (ring.current / totalSpending) * 100 : 0;
            return (
              <div
                key={ring.id}
                className="h-full transition-all duration-700"
                style={{
                  width: `${width}%`,
                  backgroundColor: ring.color.main,
                  marginLeft: index > 0 ? '1px' : 0,
                }}
                title={`${ring.name}: ${formatCurrency(ring.current)}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
