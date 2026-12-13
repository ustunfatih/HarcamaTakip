import React, { useMemo, useState } from 'react';
import type { EffectiveBudget, ReportData } from '../../types';

import { formatCurrency } from '../../utils';
import { isExpenseTransaction } from '../../utils/transactionSemantics.js';
import { personKeyOf, type PersonKey } from '../../utils/people';
import { getStableCategoryColor } from '../report/mobile/categoryColors';
import { easyCards } from './EasyLab';
import { moreCards, PeopleStack } from './MoreLab';
import { LabHistoryContext } from './useLabHistory';
import './chart-lab.css';

/*
 * Chart lab. Each card is a mock-up of a chart idea from the Mebius
 * free chart kit (mebius.design/freebies/charts), redrawn in HarcamaTakip's
 * own theme tokens and fed with the real, read-only report data.
 */

const KEPT = [4, 44, 47, 45, 49, 6, 16, 33, 10, 26];

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export interface Expense {
  date: string;
  amount: number;
  payee: string;
  account: string;
  person: PersonKey;
  categoryId: string;
  categoryName: string;
  color: string;
}

export interface DayTotal {
  date: string;
  total: number;
}

export const dayLabel = (date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('tr-TR', options);

const addDays = (date: string, days: number) => {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
};

export const weekdayIndex = (date: string) => (new Date(`${date}T12:00:00`).getDay() + 6) % 7;

export const compact = (amount: number, symbol: string) => {
  if (amount >= 1_000_000) return `${symbol}${(amount / 1_000_000).toFixed(1).replace('.', ',')}M`;
  if (amount >= 1_000) return `${symbol}${Math.round(amount / 1_000)}B`;
  return `${symbol}${Math.round(amount)}`;
};

const pct = (value: number) => `%${Math.round(value)}`;

export const Card: React.FC<{
  index: number;
  title: string;
  source: string;
  idea: string;
  /** Which data the card draws from; the lab fills in the selected range when a card doesn't say. */
  period?: string;
  children: React.ReactNode;
}> = ({ index, title, source, idea, period, children }) => (
  <section className='lab-card' aria-labelledby={`lab-title-${index}`}>
    <header className='lab-card-head'>
      <span className='lab-index'>{String(index).padStart(2, '0')}</span>
      <div>
        <h2 id={`lab-title-${index}`}>{title}</h2>
        <p>{source}</p>
      </div>
      {period ? <span className='lab-period'>{period}</span> : null}
    </header>
    <div className='lab-card-body'>{children}</div>
    <p className='lab-idea'>{idea}</p>
  </section>
);

const DailyFlow: React.FC<{ days: DayTotal[]; allowance: number | null; symbol: string }> = (
  { days, allowance, symbol },
) => {
  const [hover, setHover] = useState<number | null>(null);
  const shown = days.slice(-21);
  const ghost = allowance ?? (shown.reduce((sum, day) => sum + day.total, 0) / Math.max(shown.length, 1));
  const max = Math.max(ghost, ...shown.map((day) => day.total), 1);
  const overDays = shown.filter((day) => day.total > ghost).length;
  const focus = hover !== null ? shown[hover] : null;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>{allowance ? 'Günlük hakkın' : 'Günlük ortalama'}</small>
          <strong className='lab-hero'>{formatCurrency(ghost, symbol)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>Aşılan gün</small>
          <strong>{overDays} / {shown.length}</strong>
        </div>
      </div>
      <div className='lab-flow' onMouseLeave={() => setHover(null)}>
        {focus
          ? (
            <div className='lab-tooltip' style={{ left: `${((hover! + 0.5) / shown.length) * 100}%` }}>
              <small>{dayLabel(focus.date, { weekday: 'long', day: 'numeric', month: 'short' })}</small>
              <b>{formatCurrency(focus.total, symbol)}</b>
            </div>
          )
          : null}
        {shown.map((day, i) => (
          <button
            key={day.date}
            type='button'
            className='lab-flow-col'
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onClick={() => setHover(i)}
            aria-label={`${dayLabel(day.date)}: ${formatCurrency(day.total, symbol)}`}
          >
            <span className='lab-flow-ghost' style={{ height: `${(ghost / max) * 100}%` }} />
            <span
              className='lab-flow-bar'
              data-over={day.total > ghost}
              style={{ height: `${Math.max((day.total / max) * 100, day.total ? 3 : 0)}%` }}
            />
          </button>
        ))}
      </div>
      <div className='lab-axis'>
        <small>{shown[0] ? dayLabel(shown[0].date) : ''}</small>
        <small>{shown.length ? dayLabel(shown[shown.length - 1].date) : ''}</small>
      </div>
    </>
  );
};

/* 06 — Diverging bars: this period above the axis, the previous one mirrored below. */
const DivergingCompare: React.FC<{ points: NonNullable<ReportData['comparisonData']>; symbol: string }> = (
  { points, symbol },
) => {
  const [picked, setPicked] = useState<number | null>(null);
  if (!points.length) return <p className='lab-empty'>Karşılaştırma verisi yok.</p>;
  const max = Math.max(...points.map((point) => Math.max(point.current ?? 0, point.previous)), 1);
  const current = points.reduce((sum, point) => sum + (point.current ?? 0), 0);
  const previous = points.reduce((sum, point) => sum + point.previous, 0);
  const focus = picked !== null ? points[picked] : null;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>Bu dönem</small>
          <strong className='lab-hero'>{formatCurrency(current, symbol)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>Önceki dönem</small>
          <strong>{formatCurrency(previous, symbol)}</strong>
        </div>
      </div>
      <div className='lab-diverge'>
        {points.map((point, i) => (
          <button
            key={point.index}
            type='button'
            className='lab-diverge-col'
            data-active={picked === i}
            onClick={() => setPicked(picked === i ? null : i)}
            aria-label={`${point.label}: bu dönem ${formatCurrency(point.current ?? 0, symbol)}, önceki ${formatCurrency(point.previous, symbol)}`}
          >
            <span className='lab-diverge-up'><i style={{ height: `${((point.current ?? 0) / max) * 100}%` }} /></span>
            <span className='lab-diverge-down'><i style={{ height: `${(point.previous / max) * 100}%` }} /></span>
          </button>
        ))}
      </div>
      <div className='lab-diverge-foot'>
        {focus
          ? (
            <p>
              <b>{focus.label}</b> · bu dönem {formatCurrency(focus.current ?? 0, symbol)} · önceki {formatCurrency(focus.previous, symbol)}
            </p>
          )
          : (
            <div className='lab-legend'>
              <span><i data-kind='current' /> Bu dönem</span>
              <span><i data-kind='previous' /> Önceki dönem</span>
            </div>
          )}
      </div>
    </>
  );
};

export type LabCard = React.ReactElement<{ index: number; period?: string }>;

type ReportProps = { reportData: ReportData; effectiveBudget: EffectiveBudget };
function useChartData({ reportData, effectiveBudget }: ReportProps) {
  const symbol = reportData.currencySymbol || '₺';
  const { startDate, endDate } = reportData;

  const expenses = useMemo<Expense[]>(() =>
    reportData.categories.flatMap((category) =>
      category.transactions
        .filter((item) => isExpenseTransaction(item) && item.date >= startDate && item.date <= endDate)
        .map((item) => ({
          date: item.date,
          amount: Math.abs(item.amount) / 1000,
          payee: item.payee_name || 'Bilinmeyen',
          account: item.account_name || 'Hesap',
          person: personKeyOf(item),
          categoryId: category.categoryId,
          categoryName: category.categoryName,
          color: category.color || getStableCategoryColor(category.categoryId, category.categoryName),
        }))
    ), [reportData.categories, startDate, endDate]);

  const days = useMemo<DayTotal[]>(() => {
    const totals = new Map<string, number>();
    expenses.forEach((item) => totals.set(item.date, (totals.get(item.date) || 0) + item.amount));
    const today = new Date().toISOString().slice(0, 10);
    const last = endDate < today ? endDate : today;
    const list: DayTotal[] = [];
    for (let date = startDate; date <= last; date = addDays(date, 1)) list.push({ date, total: totals.get(date) || 0 });
    return list;
  }, [expenses, startDate, endDate]);

  const monthlyBudget = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0 ? effectiveBudget.monthlyTotal : null;
  const end = new Date(`${endDate}T12:00:00`);
  const daysInMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();

  return { symbol, startDate, endDate, expenses, days, monthlyBudget, daysInMonth };
}

export function SummaryCharts(props: ReportProps) {
  const { symbol, expenses, days, monthlyBudget, daysInMonth } = useChartData(props);
  if (!expenses.length) return null;
  return <div className="lab-grid summary-charts">
    <section className="ht2-card">
      <div className="ht2-section-heading"><h2>Günlük akış</h2><span className="ht2-muted">Son {Math.min(21, days.length)} gün</span></div>
      <div className="lab-card-body"><DailyFlow days={days} allowance={monthlyBudget ? monthlyBudget / daysInMonth : null} symbol={symbol} /></div>
    </section>
    <section className="ht2-card">
      <div className="ht2-section-heading"><h2>Aile payları</h2></div>
      <div className="lab-card-body"><PeopleStack expenses={expenses} symbol={symbol} /></div>
    </section>
  </div>;
}

export const ChartLab: React.FC<{
  reportData: ReportData;
  effectiveBudget: EffectiveBudget;
  /** Budget, account and person of the report, for the few cards that read past the selected range. */
  history?: { budgetId: string; accountId: string; flag: string };
}> = (
  { reportData, effectiveBudget, history },
) => {
  const { symbol, startDate, endDate, expenses, days, monthlyBudget, daysInMonth } = useChartData({ reportData, effectiveBudget });
  const byCategory = useMemo(() => {
    const totals = new Map<string, { id: string; name: string; total: number; color: string }>();
    expenses.forEach((item) => {
      const row = totals.get(item.categoryId) || { id: item.categoryId, name: item.categoryName, total: 0, color: item.color };
      row.total += item.amount;
      totals.set(item.categoryId, row);
    });
    return [...totals.values()].sort((a, b) => b.total - a.total);
  }, [expenses]);

  const cards = new Map<number, LabCard>([
    <Card index={4} title='Günlük akış' source='Mebius · Cash flow (gölge sütun)' idea='Gri gölge günlük hakkın; o günü aşınca sütun kırmızıya döner.'>
      <DailyFlow days={days} allowance={monthlyBudget ? monthlyBudget / daysInMonth : null} symbol={symbol} />
    </Card>,
    <Card index={6} title='Ayna karşılaştırma' source='Mebius · Finance Overview (iki yönlü sütun)' idea='Önceki dönemle karşılaştırma çizgisinin yerine: yukarısı bu dönem, aşağısı önceki dönem.'>
      <DivergingCompare points={reportData.comparisonData ?? []} symbol={symbol} />
    </Card>,
    ...easyCards({
      expenses,
      days,
      categories: byCategory,
      comparison: reportData.comparisonData ?? [],
      monthlyBudget,
      daysInMonth,
      symbol,
    }),
    ...moreCards({
      expenses,
      days,
      categories: byCategory,
      previousByCategory: Object.fromEntries(reportData.categories.map((category) => [category.categoryId, category.previousAmount ?? 0])),
      comparison: reportData.comparisonData ?? [],
      monthlyBudget,
      daysInMonth,
      symbol,
    }),
  ].map((card) => [card.props.index, card]));
  const kept = KEPT.filter((index) => cards.has(index));
  const lastDay = days[days.length - 1]?.date ?? endDate;
  const historySource = useMemo(
    () => (history?.budgetId ? { ...history, endDate: lastDay } : null),
    [history?.budgetId, history?.accountId, history?.flag, lastDay],
  );
  const rangeLabel = `${dayLabel(startDate)} – ${dayLabel(days[days.length - 1]?.date ?? endDate)}`;
  const renderCards = (indexes: number[]) => indexes.map((index) => {
    const card = cards.get(index)!;
    return <React.Fragment key={index}>{React.cloneElement(card, { period: card.props.period ?? rangeLabel })}</React.Fragment>;
  });

  return (
    <LabHistoryContext.Provider value={historySource}>
      <section className='lab'>
        <div className='ht2-page-heading'>
          <p className='ht2-eyebrow'>GRAFİK LABORATUVARI</p>
          <h1>Seçilenler</h1>
          <p className='lab-intro'>
            Ana ürüne aday kartlar, seçtiğin sırayla. Gerçek verinle çiziliyor ve hiçbir şeyi değiştirmiyor.
          </p>
        </div>
        {expenses.length === 0 ? (
          <p className='lab-empty' role='status'>
            {endDate >= new Date().toISOString().slice(0, 10)
              ? 'Bu dönemde henüz harcama yok. Grafikler ilk harcamayla dolacak; bu arada önceki bir dönemi seçebilirsin.'
              : 'Bu dönemde harcama yok. Grafikleri görmek için başka bir dönem seçebilirsin.'}
          </p>
        ) : <div className='lab-grid'>{renderCards(kept)}</div>}
      </section>
    </LabHistoryContext.Provider>
  );
};
