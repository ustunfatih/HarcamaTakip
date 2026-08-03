import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { LazyRender } from './ui';

const DAYS = ['PAZ', 'PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT'];
const FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export const DayOfWeekChart: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [sel, setSel] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const data = useMemo(() => {
    const stats = reportData?.dayOfWeekStats?.length === 7 ? [...reportData.dayOfWeekStats] : Array(7).fill(0);
    const counts = reportData?.dayOfWeekCounts?.length === 7 ? [...reportData.dayOfWeekCounts] : Array(7).fill(0);
    const needsStats = !reportData?.dayOfWeekStats || reportData.dayOfWeekStats.length !== 7;
    const needsCounts = !reportData?.dayOfWeekCounts || reportData.dayOfWeekCounts.length !== 7;

    if (needsStats || needsCounts) {
      reportData?.categories?.forEach(cat => {
        cat.transactions?.forEach(t => {
          if (!t.date) return;
          const p = t.date.split('-').map(Number);
          if (p.length === 3 && !isNaN(p[0]) && !isNaN(p[1]) && !isNaN(p[2])) {
            const d = new Date(p[0], p[1] - 1, p[2]);
            if (!isNaN(d.getTime())) {
              const dayIndex = d.getDay();
              if (needsStats) stats[dayIndex] += (-t.amount / 1000);
              if (needsCounts) counts[dayIndex] += 1;
            }
          }
        });
      });
    }

    const max = Math.max(...stats, 1);
    return DAYS.map((n, i) => ({
      n,
      full: FULL[i],
      amt: stats[i],
      count: counts[i],
      perc: (stats[i] / max) * 100
    }));
  }, [reportData]);

  const avg = data.reduce((s, d) => s + d.amt, 0) / 7;

  // Intensity ramp built from the theme's data accent so every chart shares
  // one ink color; green/red stay reserved for semantic deltas.
  const getBarColor = (perc: number) => {
    const mix = perc < 25 ? 20 : perc < 50 ? 40 : perc < 75 ? 70 : 95;
    return `color-mix(in srgb, var(--chart-current, var(--theme-accent, #176B5B)) ${mix}%, transparent)`;
  };

  return (
    <div className="fintech-card p-4 sm:p-6 border border-black/5 dark:border-white/10">
      <div className="flex justify-between items-center mb-8 px-1">
        <div className="flex flex-col">
          <h3 className="text-[17px] font-black tracking-tight text-[#191919] dark:text-white uppercase font-display">HAFTALIK DAĞILIM</h3>
          <span className="text-hig-caption2 font-black text-gray-400 tracking-widest uppercase mt-0.5">Günlük Gidişat</span>
        </div>
        <div className="text-right">
          <span className="text-lg font-black text-[#191919] dark:text-white font-financial">{formatCurrency(avg)}</span>
          <div className="text-hig-caption2 font-black text-gray-400 tracking-widest uppercase">ORTALAMA</div>
        </div>
      </div>

      <LazyRender minHeight={168}>
        <div className="flex items-end gap-2.5 h-32 mb-6 px-1">
          {data.map((d, i) => (
            <button
              key={i}
              onClick={() => setSel(sel === i ? null : i)}
              type="button"
              aria-pressed={sel === i}
              aria-label={`${d.full} harcaması: ${formatCurrency(d.amt)}`}
              className={`flex-1 flex flex-col items-center group relative transition-all duration-300`}
            >
              {/* Value Label on Top (Visible on hover or selection) */}
              <div className={`absolute -top-6 left-1/2 -translate-x-1/2 transition-opacity duration-300 ${sel === i ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <span className="text-hig-caption2 font-black whitespace-nowrap font-financial" style={{ color: 'var(--chart-current, var(--theme-accent, #176B5B))' }}>{formatCurrency(d.amt).split(',')[0]}</span>
              </div>

              <div className="w-full flex items-end justify-center h-24">
                {/* Outer wrapper owns the draw-in height so the inner bar keeps its CSS hover/selection transitions */}
                <motion.div
                  className="w-full max-w-[24px] flex items-end"
                  initial={prefersReducedMotion ? false : { height: '0%' }}
                  animate={{ height: `${Math.max(d.perc, 8)}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.25 + i * 0.06 }}
                >
                  <div
                    className={`w-full h-full rounded-full transition-all duration-500 shadow-sm ${sel === i ? 'ring-2 ring-offset-2 dark:ring-offset-zinc-900 scale-x-110' : ''}`}
                    style={{ backgroundColor: getBarColor(d.perc), ...(sel === i ? { '--tw-ring-color': 'var(--chart-current, var(--theme-accent, #176B5B))' } as React.CSSProperties : {}) }}
                  />
                </motion.div>
              </div>
              <span className={`text-hig-caption2 font-black mt-3 transition-colors ${sel === i ? '' : 'text-gray-400'}`} style={sel === i ? { color: 'var(--chart-current, var(--theme-accent, #176B5B))' } : undefined}>
                {d.n}
              </span>
            </button>
          ))}
        </div>
      </LazyRender>

      {sel !== null && (
        <div className="p-4 bg-black/5 dark:bg-white/5 rounded-2xl animate-spring-in border border-black/5 dark:border-white/5">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-[14px] font-black text-[#191919] dark:text-white uppercase tracking-tight">{data[sel].full}</div>
              <div className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">{data[sel].count} İŞLEM BULUNUYOR</div>
            </div>
            <div className="text-right">
              <div className="text-xl font-black text-[#191919] dark:text-white tracking-tighter font-financial">{formatCurrency(data[sel].amt)}</div>
              <div className={`text-hig-caption2 font-black uppercase tracking-widest flex items-center justify-end gap-1 ${data[sel].amt > avg ? 'text-orange-500' : 'text-green-500'}`}>
                {data[sel].amt > avg ? '▲ ORT. ÜSTÜ' : '▼ ORT. ALTI'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DayOfWeekChart;
