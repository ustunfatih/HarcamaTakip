import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ReportData } from '../types';
import { formatCurrency } from '../utils';
import { useDayOfWeek } from './report/shared/NabizCards';
import { LazyRender } from './ui';

const FULL = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export const DayOfWeekChart: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [sel, setSel] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const summary = useDayOfWeek(reportData);

  const data = useMemo(() => {
    const max = Math.max(...summary.rows.map((row) => Math.abs(row.averagePerOccurrence)), 1);
    return summary.rows.map((row, index) => ({
      n: row.label.toLocaleUpperCase('tr-TR'),
      full: FULL[index],
      average: row.averagePerOccurrence,
      total: row.amount,
      occurrences: row.occurrences,
      count: row.transactionCount,
      perc: row.occurrences > 0 ? (Math.abs(row.averagePerOccurrence) / max) * 100 : 0,
    }));
  }, [summary]);

  const totalAmount = summary.rows.reduce((sum, row) => sum + row.amount, 0);
  const overallDailyAverage = summary.totalOccurrences > 0 ? totalAmount / summary.totalOccurrences : 0;
  const currencySymbol = reportData.currencySymbol || '₺';
  const comparisonLabel = summary.source === 'transactions' ? 'Gün başına gider ortalaması' : 'Gün başına gider özeti ortalaması';

  // Keep color tied to the chart accent; weekday spending differences are not good/bad outcomes.
  const getBarColor = (perc: number) => {
    const mix = perc < 25 ? 20 : perc < 50 ? 40 : perc < 75 ? 70 : 95;
    return `color-mix(in srgb, var(--chart-current, var(--theme-accent, #176B5B)) ${mix}%, transparent)`;
  };

  return (
    <div className="fintech-card p-4 sm:p-6 border border-black/5 dark:border-white/10">
      <div className="flex justify-between items-center mb-2 px-1">
        <div className="flex flex-col">
          <h3 className="text-[17px] font-black tracking-tight text-[#191919] dark:text-white uppercase font-display">HAFTALIK DAĞILIM</h3>
          <span className="text-hig-caption2 font-black text-gray-400 tracking-widest uppercase mt-0.5">{comparisonLabel}</span>
        </div>
        <div className="text-right">
          <span className="text-lg font-black text-[#191919] dark:text-white font-financial">{formatCurrency(overallDailyAverage, currencySymbol)}</span>
          <div className="text-hig-caption2 font-black text-gray-400 tracking-widest uppercase">GÜNLÜK ORT.</div>
        </div>
      </div>
      <p className="text-[10px] text-gray-400 mb-5 px-1">Her sütun, seçili aralıkta aynı gün türünün geçtiği gün başına ortalamayı gösterir.</p>

      <LazyRender minHeight={168}>
        <div className="flex items-end gap-2.5 h-32 mb-6 px-1">
          {data.map((day, index) => (
            <button
              key={day.n}
              onClick={() => setSel(sel === index ? null : index)}
              type="button"
              aria-pressed={sel === index}
              aria-label={`${day.full}: ${formatCurrency(day.average, currencySymbol)} günlük ortalama, ${day.occurrences} gün${day.count === null ? '' : `, ${day.count} gider işlemi`}`}
              className="flex-1 flex flex-col items-center group relative transition-all duration-300"
            >
              <div className={`absolute -top-6 left-1/2 -translate-x-1/2 transition-opacity duration-300 ${sel === index ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <span className="text-hig-caption2 font-black whitespace-nowrap font-financial" style={{ color: 'var(--chart-current, var(--theme-accent, #176B5B))' }}>{formatCurrency(day.average, currencySymbol).split(',')[0]}</span>
              </div>
              <div className="w-full flex items-end justify-center h-24">
                <motion.div
                  className="w-full max-w-[24px] flex items-end"
                  initial={prefersReducedMotion ? false : { height: '0%' }}
                  animate={{ height: `${day.occurrences > 0 && day.average !== 0 ? Math.max(day.perc, 8) : 0}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.25 + index * 0.06 }}
                >
                  <div
                    className={`w-full h-full rounded-full transition-all duration-500 shadow-sm ${sel === index ? 'ring-2 ring-offset-2 dark:ring-offset-zinc-900 scale-x-110' : ''}`}
                    style={{ backgroundColor: getBarColor(day.perc), ...(sel === index ? { '--tw-ring-color': 'var(--chart-current, var(--theme-accent, #176B5B))' } as React.CSSProperties : {}) }}
                  />
                </motion.div>
              </div>
              <span className={`text-hig-caption2 font-black mt-3 transition-colors ${sel === index ? '' : 'text-gray-400'}`} style={sel === index ? { color: 'var(--chart-current, var(--theme-accent, #176B5B))' } : undefined}>
                {day.n}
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
              <div className="text-hig-caption2 font-black text-gray-400 uppercase tracking-widest">
                {data[sel].occurrences} gözlenen gün{data[sel].count === null ? '' : ` · ${data[sel].count} gider işlemi`}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xl font-black text-[#191919] dark:text-white tracking-tighter font-financial">{formatCurrency(data[sel].average, currencySymbol)}</div>
              <div className="text-hig-caption2 font-black uppercase tracking-widest text-gray-500">günlük ortalama</div>
              <div className="text-hig-caption2 font-semibold text-gray-400">Toplam {formatCurrency(data[sel].total, currencySymbol)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DayOfWeekChart;
