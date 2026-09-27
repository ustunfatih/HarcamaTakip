import React, { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../types';
import { formatCurrency } from '../utils';
import { CalendarDays, TrendingUp, TrendingDown, Minus, Sparkles } from 'lucide-react';

interface WeeklyRecapCardProps {
  reportData: ReportData;
}

const DAY_MS = 86_400_000;
const WEEKDAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

const parseCalendarDay = (value: string | undefined): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [, yearValue, monthValue, dayValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / DAY_MS;
};

const localDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const toDateKey = (day: number): string => {
  const date = new Date(day * DAY_MS);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

const isExpense = (transaction: YNABTransaction): boolean =>
  Number.isFinite(transaction.amount) && transaction.amount < 0 && !transaction.deleted && !transaction.transfer_account_id;

export const WeeklyRecapCard: React.FC<WeeklyRecapCardProps> = ({ reportData }) => {
  const todayKey = localDateKey(new Date());
  const recap = useMemo(() => {
    const rangeStart = parseCalendarDay(reportData.startDate);
    const rangeEnd = parseCalendarDay(reportData.endDate);
    const yesterday = (parseCalendarDay(todayKey) ?? 0) - 1;
    if (rangeStart === null || rangeEnd === null || rangeEnd < rangeStart) return null;

    // Use complete calendar days so today's partial spending does not distort the weekly comparison.
    const currentEnd = Math.min(rangeEnd, yesterday);
    if (currentEnd < rangeStart) return null;
    const currentStart = Math.max(rangeStart, currentEnd - 6);
    const currentDays = currentEnd - currentStart + 1;
    const previousStart = currentStart - 7;
    const previousEnd = currentStart - 1;
    const hasPreviousWeek = currentDays === 7 && previousStart >= rangeStart;
    let currentTotal = 0;
    let previousTotal = 0;
    const currentByDate = new Map<number, number>();
    let transactionCount = 0;

    reportData.categories.forEach((category) => {
      (category.transactions || []).forEach((transaction) => {
        if (!isExpense(transaction)) return;
        const date = parseCalendarDay(transaction.date);
        if (date === null) return;
        const amount = Math.abs(transaction.amount) / 1000;
        if (date >= currentStart && date <= currentEnd) {
          currentTotal += amount;
          transactionCount += 1;
          currentByDate.set(date, (currentByDate.get(date) || 0) + amount);
        } else if (hasPreviousWeek && date >= previousStart && date <= previousEnd) {
          previousTotal += amount;
        }
      });
    });

    const busiestDate = [...currentByDate.entries()].sort((a, b) => b[1] - a[1])[0];
    const dayOfWeek = busiestDate ? (new Date(busiestDate[0] * DAY_MS).getUTCDay() + 6) % 7 : null;
    const delta = hasPreviousWeek ? currentTotal - previousTotal : null;
    const percent = hasPreviousWeek && previousTotal > 0 && delta !== null
      ? (delta / previousTotal) * 100
      : null;

    return {
      currentTotal,
      currentDays,
      transactionCount,
      busiestDay: dayOfWeek === null ? null : WEEKDAY_NAMES[dayOfWeek],
      busiestAmount: busiestDate?.[1] || 0,
      delta,
      percent,
      hasPreviousWeek,
    };
  }, [reportData, todayKey]);

  if (!recap) return null;
  const isUp = recap.delta !== null && recap.delta > 0;
  const isDown = recap.delta !== null && recap.delta < 0;
  const DeltaIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
  const currencySymbol = reportData.currencySymbol || '₺';

  return (
    <div className="fintech-card p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl bg-[color:var(--neo-amber)]/20" />
      <div className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full blur-3xl bg-[color:var(--neo-cyan)]/20" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-hig-caption2 font-black uppercase tracking-[0.25em] text-gray-400">
            <CalendarDays size={12} /> SEÇİLİ ARALIĞIN SON {recap.currentDays} TAMAMLANMIŞ GÜNÜ
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-black text-[#191919] dark:text-white font-financial">
            {formatCurrency(recap.currentTotal, currencySymbol)}
          </div>
          <div className="text-hig-caption2 font-semibold text-gray-500 dark:text-gray-400 mt-1">
            Günlük ortalama <span className="font-financial">{formatCurrency(recap.currentTotal / recap.currentDays, currencySymbol)}</span> · {recap.transactionCount} gider işlemi
          </div>
        </div>
        {recap.hasPreviousWeek ? (
          <div className={`flex items-center gap-2 px-3 py-2 rounded-full border text-hig-caption2 font-black ${isUp ? 'bg-rose-100/70 text-rose-600 border-rose-200/60 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/50' : isDown ? 'bg-emerald-100/70 text-emerald-700 border-emerald-200/60 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50' : 'bg-gray-100/70 text-gray-600 border-gray-200/60 dark:bg-zinc-800 dark:text-gray-300 dark:border-zinc-700'}`}>
            <DeltaIcon size={14} />
            {recap.delta !== null && recap.delta > 0 ? '+' : ''}{formatCurrency(recap.delta || 0, currencySymbol)}
            {recap.percent !== null ? ` · ${recap.percent > 0 ? '+' : ''}${recap.percent.toFixed(0)}%` : ''}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between text-hig-caption2 text-gray-500 dark:text-gray-400">
        {recap.busiestDay ? (
          <span>En yüksek günlük toplam: <span className="font-semibold text-[#191919] dark:text-white">{recap.busiestDay} · {formatCurrency(recap.busiestAmount, currencySymbol)}</span></span>
        ) : (
          <span>Bu aralıkta gider işlemi yok.</span>
        )}
        {recap.hasPreviousWeek ? (
          <span className="flex items-center gap-1"><Sparkles size={12} /> Önceki 7 tamamlanmış günle karşılaştırma</span>
        ) : (
          <span className="text-right">Karşılaştırma için önceki 7 gün bu seçime dahil değil.</span>
        )}
      </div>
    </div>
  );
};

export default WeeklyRecapCard;
