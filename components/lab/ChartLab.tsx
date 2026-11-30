import React, { lazy, Suspense, useMemo, useState } from 'react';
import type { EffectiveBudget, ReportData } from '../../types';
import { ChevronDown } from 'lucide-react';
import { formatCurrency } from '../../utils';
import { isExpenseTransaction, payeeIdentityKey } from '../../utils/transactionSemantics.js';
import { personKeyOf, type PersonKey } from '../../utils/people';
import { getStableCategoryColor } from '../report/mobile/categoryColors';
import { easyCards } from './EasyLab';
import { moreCards } from './MoreLab';
import { ideaCards } from './IdeaLab';
import { LabHistoryContext } from './useLabHistory';
import type { LabReviewControls } from './ApprovedLabControls';
import './chart-lab.css';

/*
 * Chart lab. Each card is a mock-up of a chart idea from the Mebius
 * free chart kit (mebius.design/freebies/charts), redrawn in HarcamaTakip's
 * own theme tokens and fed with the real, read-only report data.
 */

/** Cards picked for the product, in the order they were ranked; every other card waits under "Kullanılmayanlar". */
const KEPT = [25, 4, 46, 44, 47, 50, 45, 49, 6, 30, 16, 33, 10, 11, 26, 28, 29, 31, 18, 19, 15, 1, 3, 43];
/** Fresh ideas still waiting for a verdict; shown above the picked cards. */
const FRESH = [51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63];
const ApprovedLab = import.meta.env.VITE_APP_CHANNEL === 'beta' ? lazy(() => import('./ApprovedLab')) : null;

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export interface Expense {
  date: string;
  amount: number;
  payee: string;
  account: string;
  accountId?: string;
  payeeKey?: string;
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

const Segmented: React.FC<{
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}> = ({ options, value, onChange }) => (
  <div className='lab-segmented' role='group'>
    {options.map((option) => (
      <button key={option.id} type='button' aria-pressed={option.id === value} onClick={() => onChange(option.id)}>
        {option.label}
      </button>
    ))}
  </div>
);

/* 01 — Peak-day bars: grey pills, the biggest day in the accent, dashed average line. */
const PeakDayBars: React.FC<{ days: DayTotal[]; symbol: string }> = ({ days, symbol }) => {
  const [mode, setMode] = useState('week');
  const [picked, setPicked] = useState<number | null>(null);
  const series = useMemo(() => {
    if (mode === 'week') {
      return days.slice(-7).map((day) => ({ label: dayLabel(day.date, { weekday: 'short' }), value: day.total }));
    }
    const sums = Array(7).fill(0);
    const counts = Array(7).fill(0);
    days.forEach((day) => {
      sums[weekdayIndex(day.date)] += day.total;
      counts[weekdayIndex(day.date)] += 1;
    });
    return WEEKDAYS.map((label, i) => ({ label, value: counts[i] ? sums[i] / counts[i] : 0 }));
  }, [days, mode]);
  const max = Math.max(...series.map((item) => item.value), 1);
  const peak = series.findIndex((item) => item.value === max);
  const active = picked ?? peak;
  const average = series.reduce((sum, item) => sum + item.value, 0) / Math.max(series.length, 1);
  const total = series.reduce((sum, item) => sum + item.value, 0);

  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>{mode === 'week' ? 'Son 7 gün' : 'Gün başına ortalama'}</small>
          <strong className='lab-hero'>{formatCurrency(mode === 'week' ? total : average, symbol)}</strong>
        </div>
      </div>
      <Segmented
        options={[{ id: 'week', label: 'Hafta' }, { id: 'weekday', label: 'Gün ortalaması' }]}
        value={mode}
        onChange={(id) => {
          setMode(id);
          setPicked(null);
        }}
      />
      <div className='lab-peak'>
        <div className='lab-peak-average' style={{ bottom: `${(average / max) * 100}%` }}>
          <span>Ort. {compact(average, symbol)}</span>
        </div>
        {series.map((item, i) => (
          <button
            key={`${item.label}-${i}`}
            type='button'
            className='lab-peak-col'
            data-active={i === active}
            onClick={() => setPicked(i)}
            aria-label={`${item.label}: ${formatCurrency(item.value, symbol)}`}
          >
            {i === active ? <span className='lab-peak-tag'>{compact(item.value, symbol)}</span> : null}
            <span className='lab-peak-bar' style={{ height: `${Math.max((item.value / max) * 100, 4)}%` }} />
            <small>{item.label}</small>
          </button>
        ))}
      </div>
    </>
  );
};

/* 02 — Dot budget: 100 dots, spent ones filled, a marker where spending "should" be today. */
const BudgetDots: React.FC<{ spent: number; budget: number | null; elapsedShare: number; symbol: string }> = (
  { spent, budget, elapsedShare, symbol },
) => {
  if (!budget) {
    return <p className='lab-empty'>Bu profil için aylık bütçe tanımlı değil. Ayarlar → Bütçe ile eklenirse bu grafik dolar.</p>;
  }
  const used = Math.min((spent / budget) * 100, 100);
  const expected = Math.round(elapsedShare * 100);
  const over = spent > budget;
  const ahead = used > expected;
  return (
    <>
      <div className='lab-budget-top'>
        <span>Harcanan <b>{formatCurrency(spent, symbol)}</b></span>
        <span>Limit <b>{formatCurrency(budget, symbol)}</b></span>
      </div>
      <div className='lab-dots' role='img' aria-label={`Bütçenin ${pct(used)} kadarı kullanıldı`}>
        {Array.from({ length: 100 }, (_, i) => (
          <i key={i} data-filled={i < Math.round(used)} data-expected={i === expected - 1} data-over={over} />
        ))}
      </div>
      <div className='lab-budget-foot'>
        <p>
          {over
            ? `Limit ${formatCurrency(spent - budget, symbol)} aşıldı.`
            : ahead
            ? `Takvimin ${pct(used - expected)} önündesin; ${formatCurrency(budget - spent, symbol)} kaldı.`
            : `Yolundasın; ${formatCurrency(budget - spent, symbol)} harcayabilirsin.`}
        </p>
        <span className='lab-pill' data-tone={over ? 'neg' : ahead ? 'warn' : 'pos'}>{pct(used)}</span>
      </div>
    </>
  );
};

/* 03 — Striped category strip: one bar split by category, each filled with thin stripes. */
const CategoryStripes: React.FC<{ categories: { name: string; total: number; color: string }[]; symbol: string }> = (
  { categories, symbol },
) => {
  const total = categories.reduce((sum, item) => sum + item.total, 0) || 1;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>Toplam harcama</small>
          <strong className='lab-hero'>{formatCurrency(total, symbol)}</strong>
        </div>
      </div>
      <div className='lab-stripes'>
        {categories.map((item) => (
          <div key={item.name} style={{ flexGrow: item.total / total, '--stripe': item.color } as React.CSSProperties}>
            <small title={item.name}>{item.name}</small>
            <b>{pct((item.total / total) * 100)}</b>
            <i />
          </div>
        ))}
      </div>
    </>
  );
};

/* 04 — Daily flow: ghost bar = daily allowance, solid bar = actual, red when over. */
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

/* 05 — Dot matrix: each column is a day, each lit dot is one spending step. */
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

/* 07 — Weekly stacked bars: one column per week, split by the top categories. */
/* 08 — Budget health: utilisation bar with threshold ticks, one row per budgeted category. */
export type LabCard = React.ReactElement<{ index: number; period?: string }>;

export const ChartLab: React.FC<{
  reportData: ReportData;
  effectiveBudget: EffectiveBudget;
  reviewControls?: LabReviewControls;
  sampleHistory?: Expense[];
  /** Budget, account and person of the report, for the few cards that read past the selected range. */
  history?: { budgetId: string; accountId: string; flag: string };
}> = (
  { reportData, effectiveBudget, history, reviewControls, sampleHistory },
) => {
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
          accountId: item.account_id,
          payeeKey: item.payee_name ? payeeIdentityKey(item) : undefined,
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

  const byCategory = useMemo(() => {
    const totals = new Map<string, { id: string; name: string; total: number; color: string }>();
    expenses.forEach((item) => {
      const row = totals.get(item.categoryId) || { id: item.categoryId, name: item.categoryName, total: 0, color: item.color };
      row.total += item.amount;
      totals.set(item.categoryId, row);
    });
    return [...totals.values()].sort((a, b) => b.total - a.total);
  }, [expenses]);

  const stripeCategories = useMemo(() => {
    const top = byCategory.slice(0, 4);
    const rest = byCategory.slice(4).reduce((sum, item) => sum + item.total, 0);
    return rest > 0 ? [...top, { id: 'other', name: 'Diğer', total: rest, color: 'var(--ledger-ink-3)' }] : top;
  }, [byCategory]);

  const [showUnused, setShowUnused] = useState(false);
  const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const monthlyBudget = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0 ? effectiveBudget.monthlyTotal : null;
  const end = new Date(`${endDate}T12:00:00`);
  const daysInMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  const elapsedShare = Math.min(days.length / daysInMonth, 1);

  const cards = new Map<number, LabCard>([
    <Card index={1} title='Zirve gün' source='Mebius · Total value (haftalık sütun)' idea='Özet ekranındaki gün dağılımının yerine: en pahalı gün tek renkle öne çıkar, kesikli çizgi ortalamayı gösterir.'>
      <PeakDayBars days={days} symbol={symbol} />
    </Card>,
    <Card index={2} title='Nokta bütçe' source='Mebius · Budget (nokta ızgarası)' idea='Bütçe kartına: 100 nokta = aylık limit. Halkalı nokta, bugüne kadar harcanmış olman beklenen yer.'>
      <BudgetDots spent={spent} budget={monthlyBudget} elapsedShare={elapsedShare} symbol={symbol} />
    </Card>,
    <Card index={3} title='Kategori şeridi' source='Mebius · Total revenue (çizgili şerit)' idea='Kategori listesinin üstüne tek bakışta pay dağılımı.'>
      <CategoryStripes categories={stripeCategories} symbol={symbol} />
    </Card>,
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
    ...ideaCards({
      expenses,
      days,
      categories: byCategory,
      previousByCategory: Object.fromEntries(reportData.categories.map((category) => [category.categoryId, category.previousAmount ?? 0])),
      monthlyBudget,
      daysInMonth,
      totalIncome: reportData.totalIncome ?? 0,
      symbol,
    }),
  ].map((card) => [card.props.index, card]));
  const kept = KEPT.filter((index) => cards.has(index));
  const fresh = FRESH.filter((index) => cards.has(index));
  const unused = [...cards.keys()].filter((index) => !KEPT.includes(index) && !FRESH.includes(index)).sort((a, b) => a - b);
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
        {ApprovedLab && reviewControls ? (
          <Suspense fallback={<p className='lab-intro' role='status'>Beta denemeleri hazırlanıyor…</p>}>
            <ApprovedLab report={reportData} expenses={expenses} controls={reviewControls} sampleHistory={sampleHistory} />
          </Suspense>
        ) : null}
        {fresh.length > 0 ? (
          <>
            <div className='ht2-page-heading'>
              <p className='ht2-eyebrow'>GRAFİK LABORATUVARI · YENİ</p>
              <h1>Yeni öneriler</h1>
              <p className='lab-intro'>
                Dördüncü tur: veriyi hikâyeye, oyuna ve sese çeviren {fresh.length} yeni fikir. Beğendiklerini Seçilenler’e taşırız.
              </p>
            </div>
            <div className='lab-grid'>{renderCards(fresh)}</div>
          </>
        ) : null}
        <div className={fresh.length > 0 ? 'ht2-page-heading lab-section-heading' : 'ht2-page-heading'}>
          <p className='ht2-eyebrow'>GRAFİK LABORATUVARI</p>
          <h1>Seçilenler</h1>
          <p className='lab-intro'>
            Ana ürüne aday kartlar, seçtiğin sırayla. Gerçek verinle çiziliyor ve hiçbir şeyi değiştirmiyor.
          </p>
        </div>
        <div className='lab-grid'>{renderCards(kept)}</div>
        {unused.length > 0 ? (
          <div className='lab-unused'>
            <button type='button' className='lab-unused-toggle' aria-expanded={showUnused} onClick={() => setShowUnused((value) => !value)}>
              <span>Kullanılmayanlar</span>
              <small>{unused.length} kart</small>
              <ChevronDown size={18} aria-hidden='true' />
            </button>
            {showUnused ? <div className='lab-grid'>{renderCards(unused)}</div> : null}
          </div>
        ) : null}
      </section>
    </LabHistoryContext.Provider>
  );
};
