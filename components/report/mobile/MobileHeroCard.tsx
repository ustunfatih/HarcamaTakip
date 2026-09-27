import React, { useMemo } from 'react';
import { AnimatedCounter } from '../../AnimatedCounter';
import { ReportData } from '../../../types';
import { useEffectiveBudget } from '../../../hooks/useEffectiveBudget';
import { useStatementDays } from '../../../hooks/useStatementDays';
import { prorateMonthlyTarget } from '../../../utils/budgets/prorateBudget';
import { daysUntilCutoff } from '../../../utils/statementWindow';

const calendarDay = (value: string | Date): number | null => {
  let year: number;
  let month: number;
  let day: number;

  if (value instanceof Date) {
    year = value.getFullYear();
    month = value.getMonth() + 1;
    day = value.getDate();
  } else {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / 86_400_000;
};

const dateForCalendarDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

interface MobileHeroCardProps {
  reportData: ReportData;
  selectedFlag: string;
  selectedDatePreset: string;
  onOpenBudgetSettings: () => void;
}

export const MobileHeroCard: React.FC<MobileHeroCardProps> = ({ reportData, selectedFlag, selectedDatePreset, onOpenBudgetSettings }) => {
  const currencySymbol = reportData.currencySymbol || '₺';
  const effectiveBudget = useEffectiveBudget(selectedFlag);
  const statementDays = useStatementDays();
  const statementDay = selectedFlag ? statementDays[selectedFlag] : undefined;
  const cutoffCountdown = selectedDatePreset === 'ekstre' && statementDay !== undefined
    ? daysUntilCutoff(statementDay)
    : null;

  const { trendPct, dailyAverage, observedSpend, daysElapsed, daysInPeriod, budgetPct, proratedTarget } = useMemo(() => {
    const prev = reportData.comparisonData?.[reportData.comparisonData.length - 1]?.previous ?? 0;
    const startDay = calendarDay(reportData.startDate);
    const endDay = calendarDay(reportData.endDate);
    const todayDay = calendarDay(new Date());
    const totalDays = startDay !== null && endDay !== null && endDay >= startDay ? endDay - startDay + 1 : 1;
    const observedEndDay = endDay !== null && todayDay !== null ? Math.min(endDay, todayDay) : null;
    const elapsed = startDay !== null && observedEndDay !== null && observedEndDay >= startDay
      ? observedEndDay - startDay + 1
      : 0;
    const expenseTransactions = reportData.categories.flatMap((category) => category.transactions || [])
      .filter((transaction) => transaction.amount < 0 && !transaction.deleted && !transaction.transfer_account_id);
    const datedExpenseRows = expenseTransactions.map((transaction) => ({
      transaction,
      day: calendarDay(transaction.date),
    }));
    const allExpenseDatesKnown = expenseTransactions.length > 0 && datedExpenseRows.every((row) => row.day !== null);
    const observedSpend = allExpenseDatesKnown && startDay !== null && observedEndDay !== null
      ? datedExpenseRows.reduce((sum, row) => row.day! >= startDay && row.day! <= observedEndDay
        ? sum + Math.abs(row.transaction.amount) / 1000
        : sum, 0)
      : endDay !== null && todayDay !== null && endDay <= todayDay
        ? reportData.totalSpent
        : null;
    const fullPeriodElapsed = elapsed === totalDays;
    const pct = prev > 0 && fullPeriodElapsed && observedSpend !== null
      ? ((observedSpend - prev) / prev) * 100
      : null;
    const sameCalendarMonth = startDay !== null && endDay !== null
      && new Date(startDay * 86_400_000).getUTCFullYear() === new Date(endDay * 86_400_000).getUTCFullYear()
      && new Date(startDay * 86_400_000).getUTCMonth() === new Date(endDay * 86_400_000).getUTCMonth();
    const prorated = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0 && sameCalendarMonth
      && startDay !== null && observedEndDay !== null && observedEndDay >= startDay
      ? prorateMonthlyTarget(effectiveBudget.monthlyTotal, reportData.startDate, dateForCalendarDay(observedEndDay))
      : 0;
    const bPct = prorated > 0 && observedSpend !== null ? Math.max(0, (observedSpend / prorated) * 100) : null;
    return {
      trendPct: pct,
      dailyAverage: elapsed > 0 && observedSpend !== null ? observedSpend / elapsed : null,
      observedSpend,
      daysElapsed: elapsed,
      daysInPeriod: totalDays,
      budgetPct: bPct,
      proratedTarget: prorated,
    };
  }, [reportData, effectiveBudget]);

  return (
    <div className="px-4 pt-2 pb-3">
      <div
        style={{
          borderRadius: 24,
          padding: 20,
          background: 'var(--ledger-surface)',
          boxShadow: '0 2px 14px rgba(0,0,0,0.04), 0 0 0 0.5px rgba(0,0,0,0.04)',
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <div
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--ledger-ink-3)',
            }}
          >
            Dönemde Harcanan
          </div>
          {budgetPct !== null ? (
            // Budget % pill (replaces trend pill when target is set)
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 9px',
                borderRadius: 999,
                background: budgetPct >= 100
                  ? 'color-mix(in srgb, var(--ledger-neg) 16%, transparent)'
                  : budgetPct >= 85
                    ? 'color-mix(in srgb, var(--ledger-warn) 16%, transparent)'
                    : 'color-mix(in srgb, var(--ledger-pos) 16%, transparent)',
                color: budgetPct >= 100 ? 'var(--ledger-neg)' : budgetPct >= 85 ? 'var(--ledger-warn)' : 'var(--ledger-pos)',
                fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              %{Math.round(budgetPct)}
              <span style={{ opacity: 0.7, fontSize: 9 }}>· {currencySymbol}{Math.round(proratedTarget).toLocaleString('tr-TR')}</span>
            </span>
          ) : trendPct !== null && Number.isFinite(trendPct) && trendPct !== 0 ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                padding: '3px 8px',
                borderRadius: 999,
                background: trendPct > 0
                  ? 'color-mix(in srgb, var(--ledger-neg) 16%, transparent)'
                  : 'color-mix(in srgb, var(--ledger-pos) 16%, transparent)',
                color: trendPct > 0 ? 'var(--ledger-neg)' : 'var(--ledger-pos)',
                fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {trendPct > 0 ? '▲' : '▼'} {Math.abs(trendPct).toFixed(0)}%
            </span>
          ) : null}
        </div>

        <div
          style={{
            fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
            fontSize: 44,
            fontWeight: 700,
            color: 'var(--ledger-ink-1)',
            lineHeight: 1,
          }}
        >
          <AnimatedCounter value={observedSpend ?? reportData.totalSpent} format="currency" smallDecimals={true} />
        </div>

        <div className="mt-[14px] flex gap-[6px]">
          {Array.from({ length: daysInPeriod }).map((_, index) => {
            const active = index < daysElapsed;
            return (
              <div
                key={index}
                style={{
                  flex: 1,
                  height: 22,
                  borderRadius: 3,
                  background: active ? 'var(--chart-current, var(--theme-accent))' : 'var(--ledger-sunken)',
                  opacity: active ? 0.4 + (index / Math.max(daysElapsed, 1)) * 0.6 : 1,
                }}
              />
            );
          })}
        </div>

        <div
          className="mt-2.5 flex items-center justify-between"
          style={{
            fontFamily: 'var(--ledger-font-mono, var(--font-financial))',
            fontSize: 11,
            color: 'var(--ledger-ink-3)',
          }}
        >
          <span>
            {daysElapsed} / {daysInPeriod} gün
            {cutoffCountdown !== null && ` · Ekstre kesimine ${cutoffCountdown} gün`}
          </span>
          {budgetPct !== null ? (
            <span style={{ color: budgetPct >= 100 ? 'var(--ledger-neg)' : 'var(--ledger-ink-3)' }}>
              {budgetPct >= 100
                ? `${currencySymbol}${Math.round((observedSpend || 0) - proratedTarget).toLocaleString('tr-TR')} aşıldı`
                : `${currencySymbol}${Math.round(proratedTarget - (observedSpend || 0)).toLocaleString('tr-TR')} kalan`}
            </span>
          ) : (
            <span>{dailyAverage !== null ? `${currencySymbol}${Math.round(dailyAverage).toLocaleString('tr-TR')} /gün ort.` : 'Gözlenen veri yok'}</span>
          )}
        </div>

        {budgetPct === null && (
          <button
            type="button"
            onClick={onOpenBudgetSettings}
            style={{
              marginTop: 8,
              fontFamily: 'var(--font-body)',
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--ledger-ink-3)',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              textAlign: 'right',
              display: 'block',
              width: '100%',
            }}
          >
            Bütçe ayarla →
          </button>
        )}
      </div>
    </div>
  );
};
