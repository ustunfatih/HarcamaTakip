import React, { useState, useEffect, useRef } from 'react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

interface InsightTickerProps {
  reportData: ReportData;
}

function buildInsights(data: ReportData): string[] {
  const insights: string[] = [];

  // Top category
  if (data.categories.length > 0) {
    const top = data.categories[0];
    insights.push(`En yüksek harcama: ${top.categoryName} (${formatCurrency(top.totalAmount)})`);
  }

  // Month comparison
  if (data.cashFlowStats && data.historicalMonthlyAverage) {
    const diff = data.totalSpent - data.historicalMonthlyAverage;
    const pct = Math.abs(Math.round((diff / data.historicalMonthlyAverage) * 100));
    if (pct > 3) {
      insights.push(
        diff > 0
          ? `Aylık ortalamanın ${pct}% üzerindesiniz`
          : `Aylık ortalamanın ${pct}% altındasınız — harika!`
      );
    }
  }

  // Next scheduled payment
  if (data.upcomingScheduled && data.upcomingScheduled.length > 0) {
    const next = data.upcomingScheduled[0];
    if (next.payee_name) {
      const daysLeft = Math.round(
        (new Date(next.date).getTime() - Date.now()) / 86_400_000
      );
      if (daysLeft >= 0 && daysLeft <= 14) {
        insights.push(
          `Sonraki ödeme: ${next.payee_name} (${daysLeft === 0 ? 'bugün' : `${daysLeft} gün içinde`})`
        );
      }
    }
  }

  // Savings rate
  if (data.cashFlowStats && data.cashFlowStats.savingsRate > 0) {
    insights.push(
      `Bu dönem tasarruf oranın: %${Math.round(data.cashFlowStats.savingsRate)}`
    );
  }

  // Total transactions
  const total = data.categories.reduce((s, c) => s + c.transactions.length, 0);
  if (total > 0) {
    insights.push(`${total} işlem, ${data.categories.length} kategori`);
  }

  return insights.filter(Boolean);
}

export const InsightTicker: React.FC<InsightTickerProps> = ({ reportData }) => {
  const insights = buildInsights(reportData);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReduced = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (insights.length <= 1 || prefersReduced) return;
    const cycle = () => {
      setVisible(false);
      timerRef.current = setTimeout(() => {
        setIndex(i => (i + 1) % insights.length);
        setVisible(true);
      }, 300);
    };
    timerRef.current = setTimeout(cycle, 4000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [index, insights.length, prefersReduced]);

  if (insights.length === 0) return null;

  return (
    <div
      className="flex items-center justify-center gap-1.5 py-1"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        className="w-1 h-1 rounded-full bg-blue-400 shrink-0"
        aria-hidden="true"
      />
      <p
        className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide truncate max-w-[280px] transition-opacity duration-300"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {insights[index]}
      </p>
    </div>
  );
};
