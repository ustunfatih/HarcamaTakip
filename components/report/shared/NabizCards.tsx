import React, { useMemo } from 'react';
import { ReportData, YNABTransaction } from '../../../types';
import { ReportFlagOption } from '../mobile/types';
import { formatCurrency } from '../../../utils';

const cardStyle: React.CSSProperties = { background: 'var(--ledger-surface)', borderRadius: 20 };
const WHO_COLORS = ['var(--theme-accent)', 'var(--ledger-ink-2)', 'var(--ledger-ink-3)'];
const DAY_MS = 86_400_000;

const parseCalendarDate = (value: string | undefined) => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) return null;
  return date;
};

const getWeekdayOccurrences = (startDate: string, endDate: string) => {
  const start = parseCalendarDate(startDate);
  const end = parseCalendarDate(endDate);
  const counts = Array(7).fill(0) as number[];
  if (!start || !end || end.getTime() < start.getTime()) return counts;

  for (let timestamp = start.getTime(); timestamp <= end.getTime(); timestamp += DAY_MS) {
    counts[new Date(timestamp).getUTCDay()] += 1;
  }
  return counts;
};

const isExpense = (transaction: YNABTransaction) =>
  transaction.amount < 0 && !transaction.transfer_account_id && !transaction.deleted;

const expenseAmount = (transaction: YNABTransaction) => Math.abs(transaction.amount) / 1000;

export interface DayOfWeekRow {
  label: string;
  amount: number;
  occurrences: number;
  transactionCount: number | null;
  averagePerOccurrence: number;
}

export interface DayOfWeekSummary {
  rows: DayOfWeekRow[];
  source: 'transactions' | 'expense-summary';
  totalOccurrences: number;
  currencySymbol: string;
}

const DAY_LABELS = [
  { label: 'Pzt', dayIndex: 1 },
  { label: 'Sal', dayIndex: 2 },
  { label: 'Çar', dayIndex: 3 },
  { label: 'Per', dayIndex: 4 },
  { label: 'Cum', dayIndex: 5 },
  { label: 'Cmt', dayIndex: 6 },
  { label: 'Paz', dayIndex: 0 },
];

/**
 * Both transaction detail and the compact-share fallback contain classified
 * expenses. A compact share has no daily transaction detail, but its weekday
 * totals are still gross expense summaries rather than net cash flow.
 */
export const useDayOfWeek = (reportData: ReportData): DayOfWeekSummary =>
  useMemo(() => {
    const weekdayOccurrences = getWeekdayOccurrences(reportData.startDate, reportData.endDate);
    const allTransactions = reportData.categories.flatMap((category) => category.transactions || []);
    const expenseTransactions = allTransactions.filter(isExpense);
    const hasDatedTransactionDetail = expenseTransactions.length > 0 && expenseTransactions.every((transaction) => parseCalendarDate(transaction.date));

    const amounts = Array(7).fill(0) as number[];
    const transactionCounts = Array(7).fill(0) as number[];

    if (hasDatedTransactionDetail) {
      allTransactions.forEach((transaction) => {
        const date = parseCalendarDate(transaction.date);
        if (!date || !isExpense(transaction)) return;
        const dayIndex = date.getUTCDay();
        amounts[dayIndex] += expenseAmount(transaction);
        transactionCounts[dayIndex] += 1;
      });
    } else {
      const summary = reportData.dayOfWeekStats?.length === 7 ? reportData.dayOfWeekStats : Array(7).fill(0);
      DAY_LABELS.forEach(({ dayIndex }) => { amounts[dayIndex] = summary[dayIndex] ?? 0; });
    }

    const rows = DAY_LABELS.map(({ label, dayIndex }) => {
      const occurrences = weekdayOccurrences[dayIndex];
      const amount = amounts[dayIndex] ?? 0;
      return {
        label,
        amount,
        occurrences,
        transactionCount: hasDatedTransactionDetail ? transactionCounts[dayIndex] : null,
        averagePerOccurrence: occurrences > 0 ? amount / occurrences : 0,
      };
    });

    return {
      rows,
      source: hasDatedTransactionDetail ? 'transactions' : 'expense-summary',
      totalOccurrences: weekdayOccurrences.reduce((sum, count) => sum + count, 0),
      currencySymbol: reportData.currencySymbol || '₺',
    };
  }, [reportData.categories, reportData.dayOfWeekStats, reportData.startDate, reportData.endDate, reportData.currencySymbol]);

export interface BusiestDaySummary {
  name: string;
  average: number;
  overallAverage: number;
  differencePct: number;
  occurrences: number;
  transactionCount: number | null;
}

export const useBusiestDay = (summary: DayOfWeekSummary): BusiestDaySummary | null =>
  useMemo(() => {
    const validRows = summary.rows.filter((row) => row.occurrences > 0);
    if (validRows.length === 0) return null;

    const fullNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
    const totalAmount = validRows.reduce((sum, row) => sum + row.amount, 0);
    const totalOccurrences = validRows.reduce((sum, row) => sum + row.occurrences, 0);
    if (totalOccurrences === 0 || totalAmount === 0) return null;
    const overallAverage = totalAmount / totalOccurrences;
    const busiest = validRows.reduce((best, row) =>
      row.averagePerOccurrence > best.averagePerOccurrence ? row : best
    );
    const dayIndex = DAY_LABELS.find(({ label }) => label === busiest.label)?.dayIndex ?? 1;
    const differencePct = overallAverage !== 0
      ? ((busiest.averagePerOccurrence - overallAverage) / Math.abs(overallAverage)) * 100
      : 0;

    return {
      name: fullNames[dayIndex === 0 ? 6 : dayIndex - 1],
      average: busiest.averagePerOccurrence,
      overallAverage,
      differencePct,
      occurrences: busiest.occurrences,
      transactionCount: busiest.transactionCount,
    };
  }, [summary]);

const compactCurrency = (value: number, currencySymbol: string) => {
  if (Math.abs(value) >= 1_000_000) return `${formatCurrency(value / 1_000_000, currencySymbol)}m`;
  if (Math.abs(value) >= 1_000) return `${formatCurrency(value / 1_000, currencySymbol)}k`;
  return formatCurrency(value, currencySymbol);
};

/** "Hafta ritmi" compares daily average across actual weekday occurrences. */
export const WeekRhythmCard: React.FC<{ summary: DayOfWeekSummary; height?: number; periodLabel?: string }> = ({
  summary,
  height = 90,
  periodLabel,
}) => {
  const { rows } = summary;
  const max = Math.max(...rows.map((row) => Math.abs(row.averagePerOccurrence)), 1);
  const maxBarHeight = Math.max(height - 42, 4);
  const totalAmount = rows.reduce((sum, row) => sum + row.amount, 0);
  const average = summary.totalOccurrences > 0 ? totalAmount / summary.totalOccurrences : 0;
  const seriesLabel = summary.source === 'transactions' ? 'günlük harcama ortalaması' : 'günlük harcama özeti ortalaması';

  return (
    <div className="p-[18px]" style={cardStyle}>
      <div className="mb-1 flex items-center justify-between gap-3">
        <div className="label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Hafta Ritmi</div>
        <div className="font-ledger-mono text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
          {summary.source === 'transactions' ? 'harcama ort.' : 'harcama özeti ort.'} {compactCurrency(average, summary.currencySymbol)}
        </div>
      </div>
      <p className="mb-3 text-[10px]" style={{ color: 'var(--ledger-ink-3)' }}>
        {periodLabel ? `${periodLabel} · ` : ''}{seriesLabel}; her sütun, seçili dönemde aynı gün türünün geçtiği gün başına ortalamayı gösterir.
      </p>
      <div className="flex items-end gap-2" style={{ height }}>
        {rows.map((row, index) => {
          const weekend = index >= 5;
          const value = row.averagePerOccurrence;
          const barHeight = row.occurrences > 0 && value !== 0
            ? Math.max((Math.abs(value) / max) * maxBarHeight, 4)
            : 0;
          const amountLabel = compactCurrency(value, summary.currencySymbol);
          const transactionLabel = row.transactionCount === null ? 'özet' : `${row.transactionCount} işl.`;
          const accessibleLabel = `${row.label}: ${formatCurrency(value, summary.currencySymbol)} günlük ortalama, ${row.occurrences} gün${row.transactionCount === null ? '' : `, ${row.transactionCount} işlem`}`;
          return (
            <div
              key={row.label}
              className="flex flex-1 flex-col items-center justify-end gap-1.5"
              aria-label={accessibleLabel}
              title={accessibleLabel}
            >
              <span className="w-full truncate text-center font-ledger-mono text-[8px]" style={{ color: 'var(--ledger-ink-2)' }}>
                {amountLabel}
              </span>
              <div
                className="ledger-bar-in w-full rounded-md"
                style={{
                  height: `${barHeight}px`,
                  background: value < 0 ? 'var(--ledger-neg)' : weekend ? 'var(--theme-accent)' : 'var(--ledger-sunken)',
                  animationDelay: `${index * 40}ms`,
                  transition: 'height 450ms ease',
                  opacity: row.occurrences === 0 ? 0.25 : 1,
                }}
              />
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 10,
                  fontWeight: weekend ? 700 : 500,
                  color: weekend ? 'var(--ledger-ink-1)' : 'var(--ledger-ink-3)',
                }}
              >
                {row.label}
              </span>
              <span className="whitespace-nowrap font-ledger-mono text-[8px]" style={{ color: 'var(--ledger-ink-3)' }}>
                {row.occurrences}g · {transactionLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface WhoSplitRow extends ReportFlagOption {
  amount: number;
  pct: number;
  transactionCount: number;
  isUnassigned?: boolean;
  isFiltered?: boolean;
}

export const useWhoSplit = (reportData: ReportData, flags: ReportFlagOption[], selectedFlag = ''): WhoSplitRow[] =>
  useMemo(() => {
    // URL shares retain category totals/payee summaries but not trustworthy flag
    // attribution. Avoid turning incomplete tag data into a household split.
    if (reportData.sharedMode || !reportData.categories.some((category) => category.transactions?.length)) return [];

    const transactions = reportData.categories.flatMap((category) => category.transactions || []).filter(isExpense);
    const total = transactions.reduce((sum, transaction) => sum + expenseAmount(transaction), 0);
    if (total <= 0) return [];

    if (selectedFlag) {
      const selected = flags.find((flag) => flag.value === selectedFlag);
      if (!selected) return [];
      return [{
        ...selected,
        amount: total,
        pct: 100,
        transactionCount: transactions.length,
        isFiltered: true,
      }];
    }

    const totals = flags.filter((flag) => flag.value).map((flag) => ({
      ...flag,
      amount: 0,
      pct: 0,
      transactionCount: 0,
    }));
    let unassignedAmount = 0;
    let unassignedCount = 0;

    transactions.forEach((transaction) => {
      const flagName = transaction.flag_name?.trim().toLocaleLowerCase('tr-TR');
      // The app's "Fatih" filter groups these three YNAB flag names instead
      // of using a dedicated flag color; keep the household split consistent.
      const householdFlagValue = flagName && ['bonus', 'mastercard', 'amex'].includes(flagName)
        ? 'fatih'
        : transaction.flag_color;
      const matched = totals.find((flag) =>
        householdFlagValue === flag.value || flagName === flag.label.trim().toLocaleLowerCase('tr-TR')
      );
      if (matched) {
        matched.amount += expenseAmount(transaction);
        matched.transactionCount += 1;
      } else {
        unassignedAmount += expenseAmount(transaction);
        unassignedCount += 1;
      }
    });

    const rows: WhoSplitRow[] = totals.filter((row) => row.amount > 0);
    if (unassignedAmount > 0) {
      rows.push({
        value: '__unassigned__',
        label: 'Etiketi eşleşmeyen',
        color: 'var(--ledger-ink-3)',
        icon: '?',
        amount: unassignedAmount,
        pct: 0,
        transactionCount: unassignedCount,
        isUnassigned: true,
      });
    }

    return rows.map((row) => ({ ...row, pct: (row.amount / total) * 100 }));
  }, [flags, reportData.categories, reportData.sharedMode, selectedFlag]);

/** Person/flag share bars include unmatched spending in the denominator. */
export const WhoSpentCard: React.FC<{ rows: WhoSplitRow[]; currencySymbol?: string }> = ({ rows, currencySymbol = '₺' }) => {
  const isFiltered = rows.some((row) => row.isFiltered);
  if (rows.length === 0) {
    return (
      <div className="p-[18px]" style={cardStyle}>
        <div className="mb-2 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>Kim Harcadı</div>
        <p className="text-[12px] leading-5" style={{ color: 'var(--ledger-ink-3)' }}>
          Kişi dağılımını hesaplamak için bu görünümde işlem etiketi ayrıntısı bulunmuyor.
        </p>
      </div>
    );
  }

  const colors = rows.map((_, index) => WHO_COLORS[index % WHO_COLORS.length]);
  return (
    <div className="p-[18px]" style={cardStyle}>
      <div className="mb-2 label-caps" style={{ color: 'var(--ledger-ink-3)' }}>
        {isFiltered ? 'Kişi Filtresi' : 'Kim Harcadı'}
      </div>
      <p className="mb-3 text-[10px] leading-4" style={{ color: 'var(--ledger-ink-3)' }}>
        {isFiltered
          ? 'Gösterilen tutar yalnızca seçili kişi filtresini kapsar; hane içi pay değildir.'
          : 'Paylar, etiketi eşleşmeyen harcamalar dahil seçili dönemdeki harcamalara göre hesaplanır.'}
      </p>
      {!isFiltered ? (
        <div className="mb-3 flex h-2 overflow-hidden rounded" aria-label="Etiketli ve eşleşmeyen harcamaların pay dağılımı">
          {rows.map((row, index) => (
            <div
              key={row.value}
              style={{
                width: `${row.pct}%`,
                background: row.isUnassigned ? 'var(--ledger-ink-3)' : colors[index],
                transition: 'width 500ms ease',
              }}
            />
          ))}
        </div>
      ) : null}
      {rows.map((row, index) => {
        const color = row.isUnassigned ? 'var(--ledger-ink-3)' : colors[index];
        return (
          <div
            key={row.value}
            className="flex items-center gap-2 py-2"
            style={{ borderTop: index === 0 ? 'none' : '0.5px solid var(--ledger-hairline)' }}
          >
            <div
              className="grid h-7 w-7 place-items-center"
              style={{
                borderRadius: 14,
                background: `color-mix(in srgb, ${color} 18%, transparent)`,
                color,
                fontFamily: 'var(--font-body)',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {row.label.slice(0, 1)}
            </div>
            <span className="flex-1 truncate text-[14px] font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>
              {row.label}
            </span>
            {!isFiltered ? (
              <span className="mr-1 font-ledger-mono text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>
                %{row.pct.toFixed(0)}
              </span>
            ) : null}
            <span className="font-ledger-mono text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
              {formatCurrency(row.amount, currencySymbol)}
            </span>
          </div>
        );
      })}
      <div className="mt-1 text-right font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>
        {rows.reduce((sum, row) => sum + row.transactionCount, 0)} işlem
      </div>
    </div>
  );
};
