import React, { useState, useEffect, useRef } from 'react';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';

interface InsightTickerProps {
  reportData: ReportData;
}

function buildInsights(data: ReportData): string[] {
  const insights: string[] = [];

  if (data.categories.length > 0) {
    const top = data.categories[0];
    insights.push(`En yüksek harcama: ${top.categoryName} (${formatCurrency(top.totalAmount)})`);
  }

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

  if (data.cashFlowStats && data.cashFlowStats.savingsRate > 0) {
    insights.push(`Bu dönem tasarruf oranın: %${Math.round(data.cashFlowStats.savingsRate)}`);
  }

  const total = data.categories.reduce((s, c) => s + c.transactions.length, 0);
  if (total > 0) {
    insights.push(`${total} işlem, ${data.categories.length} kategori`);
  }

  return insights.filter(Boolean);
}

const GAP_PX = 40; // gap between the two text copies in the loop

export const InsightTicker: React.FC<InsightTickerProps> = ({ reportData }) => {
  const insights = buildInsights(reportData);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const cycleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  // textWidth: measured scrollWidth of one copy; 0 = fits, no scroll needed
  const [textWidth, setTextWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const prefersReduced = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cycle insights every 4s
  useEffect(() => {
    if (insights.length <= 1 || prefersReduced) return;
    const cycle = () => {
      setVisible(false);
      cycleTimerRef.current = setTimeout(() => {
        setIndex(i => (i + 1) % insights.length);
        setVisible(true);
      }, 300);
    };
    cycleTimerRef.current = setTimeout(cycle, 4000);
    return () => { if (cycleTimerRef.current) clearTimeout(cycleTimerRef.current); };
  }, [index, insights.length, prefersReduced]);

  // Measure text width after each text change and fade-in
  useEffect(() => {
    setTextWidth(0);
    const t = setTimeout(() => {
      const text = textRef.current;
      const container = containerRef.current;
      if (!text || !container) return;
      const fits = text.scrollWidth <= container.clientWidth + 2;
      setTextWidth(fits ? 0 : text.scrollWidth);
    }, 80);
    return () => clearTimeout(t);
  }, [index]);

  if (insights.length === 0) return null;

  const text = insights[index];
  const shouldScroll = textWidth > 0 && !prefersReduced;
  // travel = one text copy width + gap; at 60px/s
  const travel = textWidth + GAP_PX;
  const duration = Math.max(3, travel / 60);

  return (
    <div
      ref={containerRef}
      className="flex items-center gap-1.5 py-1 w-full max-w-[300px]"
      aria-live="polite"
      aria-atomic="true"
      style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.3s' }}
    >
      <div className="w-1 h-1 rounded-full bg-white/70 shrink-0" aria-hidden="true" />

      {/* Measurement span — always in DOM so we can measure; hidden behind overflow */}
      <div className="overflow-hidden flex-1 min-w-0 relative">
        {/* Invisible measuring ghost — stays static, not scrolling */}
        <span
          ref={textRef}
          className="text-hig-caption2 font-semibold uppercase tracking-wide whitespace-nowrap absolute opacity-0 pointer-events-none"
          aria-hidden="true"
        >
          {text}
        </span>

        {shouldScroll ? (
          /* Marquee: two copies separated by a gap; translate by -(textWidth+gap) to loop */
          <span
            className="text-hig-caption2 font-semibold text-white/72 dark:text-white/60 uppercase tracking-wide whitespace-nowrap inline-block"
            style={{
              animation: `insight-marquee ${duration}s linear infinite`,
            }}
          >
            {text}
            <span aria-hidden="true" style={{ display: 'inline-block', width: GAP_PX }} />
            {text}
          </span>
        ) : (
          <span className="text-hig-caption2 font-semibold text-white/72 dark:text-white/60 uppercase tracking-wide whitespace-nowrap inline-block">
            {text}
          </span>
        )}
      </div>

      <style>{`
        @keyframes insight-marquee {
          0%   { transform: translateX(0px); }
          100% { transform: translateX(-${travel}px); }
        }
      `}</style>
    </div>
  );
};
