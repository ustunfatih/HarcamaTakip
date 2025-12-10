import React, { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from 'recharts';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { MousePointer2 } from 'lucide-react';

/**
 * PieChartSection - iOS Design System
 *
 * Design principles applied:
 * - iOS Color Palette: Using Apple's system colors
 * - Fitts's Law: Large clickable areas for categories
 * - Visual Hierarchy: Clear distinction between chart and legend
 * - Liquid Glass: Translucent card with backdrop blur
 * - Miller's Law: Top 5 categories + "Other" group
 */

interface PieChartSectionProps {
  categories: CategorySpending[];
  onCategoryClick?: (category: CategorySpending) => void;
}

// iOS Color Palette - vibrant, accessible colors
const iOS_COLORS = [
  '#007AFF', // Blue
  '#34C759', // Green
  '#FF9500', // Orange
  '#5856D6', // Purple
  '#FF3B30', // Red
  '#8E8E93', // Gray (for "Other")
];

// Active shape renderer for hover effect
const renderActiveShape = (props: any) => {
  const {
    cx, cy, innerRadius, outerRadius, startAngle, endAngle,
    fill, payload, percent, value
  } = props;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 4}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.2))' }}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 12}
        outerRadius={outerRadius + 14}
        fill={fill}
      />
      {/* Center text - iOS Typography */}
      <text x={cx} y={cy - 10} textAnchor="middle" className="fill-[#6E6E73] dark:fill-[#8E8E93] text-[11px] font-medium">
        {payload.name}
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" className="fill-[#1D1D1F] dark:fill-white text-[17px] font-bold">
        {formatCurrency(value)}
      </text>
      <text x={cx} y={cy + 28} textAnchor="middle" className="fill-[#8E8E93] text-[12px] font-medium">
        {`${(percent * 100).toFixed(1)}%`}
      </text>
    </g>
  );
};

export const PieChartSection: React.FC<PieChartSectionProps> = ({ categories, onCategoryClick }) => {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  // Take top 5 and group others (Miller's Law)
  const sorted = [...categories].sort((a, b) => b.totalAmount - a.totalAmount);
  const topCategories = sorted.slice(0, 5);
  const otherCategories = sorted.slice(5);

  const otherTotal = otherCategories.reduce((sum, c) => sum + c.totalAmount, 0);

  const chartData = [...topCategories.map(c => ({
    name: c.categoryName,
    value: c.totalAmount,
    category: c,
  }))];

  if (otherTotal > 0) {
    const otherCategory: CategorySpending = {
      categoryId: 'other',
      categoryName: 'Diğer',
      totalAmount: otherTotal,
      transactions: otherCategories.flatMap(c => c.transactions),
      color: iOS_COLORS[5],
    };
    chartData.push({ name: 'Diğer', value: otherTotal, category: otherCategory });
  }

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }: any) => {
    if (percent < 0.05 || activeIndex === index) return null;

    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        className="text-[12px] font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] pointer-events-none"
      >
        %{`${(percent * 100).toFixed(0)}`}
      </text>
    );
  };

  const handlePieClick = (data: any, index: number) => {
    if (onCategoryClick && chartData[index]?.category) {
      onCategoryClick(chartData[index].category);
    }
  };

  const handleLegendClick = (index: number) => {
    if (onCategoryClick && chartData[index]?.category) {
      onCategoryClick(chartData[index].category);
    }
  };

  return (
    <div className="bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border border-black/5 dark:border-white/10 rounded-2xl p-5 mb-4 relative overflow-hidden">
      {/* Subtle accent glow */}
      <div className="absolute top-0 left-0 w-24 h-24 bg-[#007AFF]/10 rounded-full blur-2xl -ml-10 -mt-10 pointer-events-none"></div>

      {/* Header - iOS style */}
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="text-[12px] font-semibold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider">
          Kategori Dağılımı
        </div>
        {onCategoryClick && (
          <div className="flex items-center gap-1.5 text-[12px] text-[#007AFF]">
            <MousePointer2 className="w-3.5 h-3.5" />
            <span className="font-medium">Detay için tıklayın</span>
          </div>
        )}
      </div>

      {/* Responsive layout: column on mobile, row on desktop */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-center lg:gap-12 items-center relative z-10">
        {/* Chart */}
        <div className="w-48 h-48 sm:w-56 sm:h-56 lg:w-72 lg:h-72 flex-shrink-0 mb-6 lg:mb-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
                stroke="none"
                cornerRadius={4}
                label={renderCustomizedLabel}
                labelLine={false}
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(undefined)}
                onClick={handlePieClick}
                style={{ cursor: onCategoryClick ? 'pointer' : 'default' }}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={iOS_COLORS[index % iOS_COLORS.length]}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend - iOS List Style */}
        <div className="flex-1 w-full lg:max-w-md">
          <ul className="space-y-0">
            {chartData.map((entry, index) => (
              <li
                key={index}
                onClick={() => handleLegendClick(index)}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(undefined)}
                className={`flex justify-between items-center py-3 px-3 -mx-3 rounded-xl transition-all duration-200 min-h-[44px] ${
                  index !== chartData.length - 1 ? 'border-b border-black/5 dark:border-white/5' : ''
                } ${
                  onCategoryClick ? 'cursor-pointer hover:bg-[#F5F5F7]/80 dark:hover:bg-[#2C2C2E]/80 active:scale-[0.98]' : ''
                } ${activeIndex === index ? 'bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/80' : ''}`}
              >
                <div className="flex items-center min-w-0 pr-3">
                  {/* Color indicator */}
                  <span
                    className={`w-3 h-3 rounded-full mr-3 flex-shrink-0 transition-transform duration-200 ${activeIndex === index ? 'scale-125' : ''}`}
                    style={{ backgroundColor: iOS_COLORS[index % iOS_COLORS.length] }}
                  />
                  {/* Category name - 15px body */}
                  <span className="truncate text-[15px] font-medium text-[#1D1D1F] dark:text-white">
                    {entry.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {/* Amount - 15px bold */}
                  <span className="text-[15px] font-semibold tabular-nums text-[#1D1D1F] dark:text-white">
                    {formatCurrency(entry.value)}
                  </span>
                  {onCategoryClick && (
                    <span className="text-[#007AFF] opacity-0 group-hover:opacity-100 transition-opacity text-lg">→</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
