import React, { useMemo, useState } from 'react';
import type { EffectiveBudget, ReportData } from '../../types';
import { formatCurrency } from '../../utils';
import { isExpenseTransaction } from '../../utils/transactionSemantics.js';
import { personKeyOf, type PersonKey } from '../../utils/people';
import { EasyLab } from './EasyLab';
import { MoreLab } from './MoreLab';
import './chart-lab.css';

/*
 * Beta-only chart lab. Each card is a mock-up of a chart idea from the Mebius
 * free chart kit (mebius.design/freebies/charts), redrawn in HarcamaTakip's
 * own theme tokens and fed with the real, read-only report data.
 */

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
  children: React.ReactNode;
}> = ({ index, title, source, idea, children }) => (
  <section className='lab-card' aria-labelledby={`lab-title-${index}`}>
    <header className='lab-card-head'>
      <span className='lab-index'>{String(index).padStart(2, '0')}</span>
      <div>
        <h2 id={`lab-title-${index}`}>{title}</h2>
        <p>{source}</p>
      </div>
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
const DotMatrix: React.FC<{ days: DayTotal[]; symbol: string }> = ({ days, symbol }) => {
  const shown = days.slice(-28);
  const rows = 10;
  const max = Math.max(...shown.map((day) => day.total), 1);
  const step = max / rows;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>Son {shown.length} gün</small>
          <strong className='lab-hero'>{formatCurrency(shown.reduce((sum, day) => sum + day.total, 0), symbol)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>Her nokta</small>
          <strong>≈ {compact(step, symbol)}</strong>
        </div>
      </div>
      <div className='lab-matrix' style={{ gridTemplateColumns: `repeat(${shown.length}, 1fr)` }}>
        {shown.map((day) => {
          const lit = Math.ceil(day.total / step);
          return (
            <div key={day.date} className='lab-matrix-col' title={`${dayLabel(day.date)} · ${formatCurrency(day.total, symbol)}`}>
              {Array.from({ length: rows }, (_, r) => <i key={r} data-lit={rows - r <= lit} data-weekend={weekdayIndex(day.date) >= 5} />)}
            </div>
          );
        })}
      </div>
      <div className='lab-legend'>
        <span><i data-kind='weekday' /> Hafta içi</span>
        <span><i data-kind='weekend' /> Hafta sonu</span>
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

/* 07 — Weekly stacked bars: one column per week, split by the top categories. */
const WeeklyStacks: React.FC<{
  expenses: Expense[];
  top: { id: string; name: string; color: string }[];
  startDate: string;
  endDate: string;
  symbol: string;
}> = ({ expenses, top, startDate, endDate, symbol }) => {
  const [picked, setPicked] = useState<number | null>(null);
  const weeks = useMemo(() => {
    const buckets: { start: string; parts: Record<string, number>; total: number }[] = [];
    for (let start = startDate; start <= endDate; start = addDays(start, 7)) {
      buckets.push({ start, parts: {}, total: 0 });
    }
    const topIds = new Set(top.map((item) => item.id));
    expenses.forEach((item) => {
      const index = Math.floor(
        (new Date(`${item.date}T12:00:00`).getTime() - new Date(`${startDate}T12:00:00`).getTime()) / (7 * 86_400_000),
      );
      const bucket = buckets[index];
      if (!bucket) return;
      const key = topIds.has(item.categoryId) ? item.categoryId : 'other';
      bucket.parts[key] = (bucket.parts[key] || 0) + item.amount;
      bucket.total += item.amount;
    });
    return buckets.slice(-10);
  }, [expenses, top, startDate, endDate]);
  const series = [...top, { id: 'other', name: 'Diğer', color: 'var(--ledger-hairline)' }];
  const max = Math.max(...weeks.map((week) => week.total), 1);
  const focus = picked !== null ? weeks[picked] : null;
  return (
    <>
      <div className='lab-legend lab-legend-wrap'>
        {series.map((item) => (
          <span key={item.id}><i style={{ background: item.color }} /> {item.name}</span>
        ))}
      </div>
      <div className='lab-stacks'>
        {weeks.map((week, i) => (
          <button
            key={week.start}
            type='button'
            className='lab-stack-col'
            data-active={picked === i}
            onClick={() => setPicked(picked === i ? null : i)}
            aria-label={`${dayLabel(week.start)} haftası: ${formatCurrency(week.total, symbol)}`}
          >
            <span className='lab-stack' style={{ height: `${(week.total / max) * 100}%` }}>
              {series.map((item) => week.parts[item.id]
                ? <i key={item.id} style={{ flexGrow: week.parts[item.id], background: item.color }} />
                : null)}
            </span>
            <small>{dayLabel(week.start, { day: 'numeric', month: 'numeric' })}</small>
          </button>
        ))}
      </div>
      {focus
        ? (
          <div className='lab-breakdown'>
            <b>{dayLabel(focus.start)} haftası · {formatCurrency(focus.total, symbol)}</b>
            {series.filter((item) => focus.parts[item.id]).map((item) => (
              <span key={item.id}>
                <i style={{ background: item.color }} /> {item.name}
                <em>{formatCurrency(focus.parts[item.id], symbol)}</em>
              </span>
            ))}
          </div>
        )
        : <p className='lab-hint'>Bir haftaya dokun, kırılımı gör.</p>}
    </>
  );
};

/* 08 — Budget health: utilisation bar with threshold ticks, one row per budgeted category. */
const BudgetHealth: React.FC<{ rows: { name: string; spent: number; target: number }[]; symbol: string }> = (
  { rows, symbol },
) => {
  if (!rows.length) {
    return <p className='lab-empty'>Kategori hedefi olan bütçe yok. Ayarlar → Bütçe ile kategori hedefi eklenince dolar.</p>;
  }
  const spent = rows.reduce((sum, row) => sum + row.spent, 0);
  const target = rows.reduce((sum, row) => sum + row.target, 0);
  const used = (spent / target) * 100;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>Bütçe kullanımı</small>
          <strong className='lab-hero'>{pct(used)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>Kalan</small>
          <strong>{formatCurrency(Math.max(target - spent, 0), symbol)}</strong>
        </div>
      </div>
      <div className='lab-health'>
        <span className='lab-health-fill' data-over={used > 100} style={{ width: `${Math.min(used, 100)}%` }} />
        {[25, 50, 75].map((tick) => <i key={tick} style={{ left: `${tick}%` }} />)}
      </div>
      <div className='lab-axis'>
        {['%0', '%25', '%50', '%75', '%100'].map((label) => <small key={label}>{label}</small>)}
      </div>
      <ul className='lab-health-rows'>
        {rows.slice(0, 5).map((row) => {
          const share = (row.spent / row.target) * 100;
          return (
            <li key={row.name}>
              <span>{row.name}</span>
              <span className='lab-health-mini'><i data-over={share > 100} style={{ width: `${Math.min(share, 100)}%` }} /></span>
              <b data-over={share > 100}>{pct(share)}</b>
            </li>
          );
        })}
      </ul>
    </>
  );
};

export const ChartLab: React.FC<{ reportData: ReportData; effectiveBudget: EffectiveBudget }> = (
  { reportData, effectiveBudget },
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
          person: personKeyOf(item),
          categoryId: category.categoryId,
          categoryName: category.categoryName,
          color: category.color,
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

  const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const monthlyBudget = effectiveBudget.hasData && effectiveBudget.monthlyTotal > 0 ? effectiveBudget.monthlyTotal : null;
  const end = new Date(`${endDate}T12:00:00`);
  const daysInMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  const elapsedShare = Math.min(days.length / daysInMonth, 1);

  const healthRows = useMemo(() =>
    reportData.categories
      .map((category) => {
        const target = effectiveBudget.categoryTargets[category.categoryId] ?? category.budgetedAmount ?? 0;
        const total = byCategory.find((item) => item.id === category.categoryId)?.total ?? 0;
        return { name: category.categoryName, spent: total, target };
      })
      .filter((row) => row.target > 0)
      .sort((a, b) => b.spent / b.target - a.spent / a.target), [reportData.categories, effectiveBudget, byCategory]);

  return (
    <section className='lab'>
      <div className='ht2-page-heading'>
        <p className='ht2-eyebrow'>BETA · GRAFİK LABORATUVARI</p>
        <h1>Yeni grafikler</h1>
        <p className='lab-intro'>
          Mebius ücretsiz grafik setinden uyarlanan taslaklar, gerçek verinle çiziliyor. Hiçbiri canlı uygulamada yok; beğendiklerini
          söyle, sadece onları ana ürüne taşıyalım.
        </p>
      </div>
      <div className='lab-grid'>
        <Card index={1} title='Zirve gün' source='Mebius · Total value (haftalık sütun)' idea='Özet ekranındaki gün dağılımının yerine: en pahalı gün tek renkle öne çıkar, kesikli çizgi ortalamayı gösterir.'>
          <PeakDayBars days={days} symbol={symbol} />
        </Card>
        <Card index={2} title='Nokta bütçe' source='Mebius · Budget (nokta ızgarası)' idea='Bütçe kartına: 100 nokta = aylık limit. Halkalı nokta, bugüne kadar harcanmış olman beklenen yer.'>
          <BudgetDots spent={spent} budget={monthlyBudget} elapsedShare={elapsedShare} symbol={symbol} />
        </Card>
        <Card index={3} title='Kategori şeridi' source='Mebius · Total revenue (çizgili şerit)' idea='Kategori listesinin üstüne tek bakışta pay dağılımı.'>
          <CategoryStripes categories={stripeCategories} symbol={symbol} />
        </Card>
        <Card index={4} title='Günlük akış' source='Mebius · Cash flow (gölge sütun)' idea='Gri gölge günlük hakkın; o günü aşınca sütun kırmızıya döner.'>
          <DailyFlow days={days} allowance={monthlyBudget ? monthlyBudget / daysInMonth : null} symbol={symbol} />
        </Card>
        <Card index={5} title='Nokta matrisi' source='Mebius · Financial Trends (nokta matrisi)' idea='Takvim ısı haritasına alternatif: her sütun bir gün, hafta sonları ayrı renkte.'>
          <DotMatrix days={days} symbol={symbol} />
        </Card>
        <Card index={6} title='Ayna karşılaştırma' source='Mebius · Finance Overview (iki yönlü sütun)' idea='Önceki dönemle karşılaştırma çizgisinin yerine: yukarısı bu dönem, aşağısı önceki dönem.'>
          <DivergingCompare points={reportData.comparisonData ?? []} symbol={symbol} />
        </Card>
        <Card index={7} title='Haftalık kırılım' source='Mebius · Financial Breakdown (yığılmış sütun)' idea='Her hafta, en büyük kategorilere bölünmüş. Dokununca ayrıntı açılır.'>
          <WeeklyStacks expenses={expenses} top={byCategory.slice(0, 4)} startDate={startDate} endDate={endDate} symbol={symbol} />
        </Card>
        <Card index={8} title='Bütçe sağlığı' source='Mebius · Budget Health (eşik çubuğu)' idea='Kategori hedefleri için tek ekran: genel kullanım ve en riskli beş kategori.'>
          <BudgetHealth rows={healthRows} symbol={symbol} />
        </Card>
      </div>
      <div className='ht2-page-heading lab-section-heading'>
        <p className='ht2-eyebrow'>EASYUI'DAN UYARLANANLAR</p>
        <h1>Etkileşimli bileşenler</h1>
        <p className='lab-intro'>
          easyui.site bileşenlerinden fikir alınarak HarcamaTakip'e göre yeniden çizildi. Çoğu dokununca, sürükleyince ya da
          üzerine gelince canlanıyor.
        </p>
      </div>
      <EasyLab
        expenses={expenses}
        days={days}
        categories={byCategory}
        comparison={reportData.comparisonData ?? []}
        monthlyBudget={monthlyBudget}
        daysInMonth={daysInMonth}
        healthRows={healthRows}
        symbol={symbol}
      />
      <div className='ht2-page-heading lab-section-heading'>
        <p className='ht2-eyebrow'>DAHA FAZLASI</p>
        <h1>Üçüncü tur</h1>
        <p className='lab-intro'>
          EasyUI'dan kalanlar, Mebius'tan atlananlar ve iki siteden bağımsız kendi fikirlerim. Hepsi deneme; eleyeceklerini söylemen yeterli.
        </p>
      </div>
      <MoreLab
        expenses={expenses}
        days={days}
        categories={byCategory}
        previousByCategory={Object.fromEntries(reportData.categories.map((category) => [category.categoryId, category.previousAmount ?? 0]))}
        comparison={reportData.comparisonData ?? []}
        monthlyBudget={monthlyBudget}
        daysInMonth={daysInMonth}
        symbol={symbol}
      />
    </section>
  );
};
