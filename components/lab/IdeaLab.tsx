import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { PersonKey } from '../../utils/people';
import { formatCurrency } from '../../utils';
import { Card, type LabCard, compact, dayLabel, weekdayIndex, type DayTotal, type Expense } from './ChartLab';
import { useLabHistory, type LabHistoryStatus } from './useLabHistory';
import './idea-lab.css';

/*
 * Fourth round of lab ideas: playful, story-like views of the same
 * read-only report data. Plain React + CSS + SVG (and Web Audio for the
 * melody card, only after a tap). Theme tokens, except where a card draws a
 * scene of its own (newspaper, night sky).
 */

interface CategoryTotal {
  id: string;
  name: string;
  total: number;
  color: string;
}

interface IdeaLabProps {
  expenses: Expense[];
  days: DayTotal[];
  categories: CategoryTotal[];
  previousByCategory: Record<string, number>;
  monthlyBudget: number | null;
  daysInMonth: number;
  totalIncome: number;
  symbol: string;
}

const PEOPLE: { key: PersonKey; name: string; emoji: string }[] = [
  { key: 'orange', name: 'Barış', emoji: '👨🏼' },
  { key: 'purple', name: 'Şengül', emoji: '👸' },
  { key: 'fatih', name: 'Fatih', emoji: '👨🏻' },
  { key: 'none', name: 'Ortak', emoji: '🏠' },
];

const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0);
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const upper = (text: string) => text.toLocaleUpperCase('tr-TR');
const lower = (text: string) => text.toLocaleLowerCase('tr-TR');
/** Category name without its leading emoji, for headlines. */
const plainName = (name: string) => name.replace(/^[^\p{L}\p{N}]+/u, '').trim() || name;
const isWeekend = (date: string) => weekdayIndex(date) >= 5;
/** Stable 0..1 pseudo-random number, so drawings don't reshuffle on every render. */
const hash = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const groupBy = <T,>(items: T[], key: (item: T) => string) => {
  const map = new Map<string, T[]>();
  items.forEach((item) => {
    const k = key(item);
    map.set(k, [...(map.get(k) || []), item]);
  });
  return map;
};

const payeeStats = (expenses: Expense[]) =>
  [...groupBy(expenses, (item) => item.payee).entries()]
    .map(([name, list]) => ({
      name,
      total: sum(list.map((item) => item.amount)),
      count: list.length,
      last: list.map((item) => item.date).sort().pop() || '',
      color: list[0].color,
    }))
    .sort((a, b) => b.count - a.count || b.total - a.total);

const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 86400000);

const Chips: React.FC<{ options: { id: string; label: string }[]; value: string; onChange: (id: string) => void }> = (
  { options, value, onChange },
) => (
  <div className='nx-chips' role='radiogroup'>
    {options.map((option) => (
      <button key={option.id} type='button' role='radio' aria-checked={value === option.id} onClick={() => onChange(option.id)}>
        {option.label}
      </button>
    ))}
  </div>
);

/* ---------- 51 Newspaper ---------- */

const Newspaper: React.FC<{ expenses: Expense[]; days: DayTotal[]; categories: CategoryTotal[]; previous: Record<string, number>; symbol: string }> = (
  { expenses, days, categories, previous, symbol },
) => {
  const total = sum(categories.map((category) => category.total));
  if (!total) return <p className='lab-empty'>Bu dönemde haber yok.</p>;
  const movers = categories
    .filter((category) => (previous[category.id] || 0) > 0)
    .map((category) => ({ ...category, change: (category.total - previous[category.id]) / previous[category.id] }));
  // Headline: the biggest rise in money, among categories big enough to matter.
  const riser = movers
    .filter((mover) => mover.total >= total * 0.05 && mover.change > 0.15)
    .sort((a, b) => (b.total - previous[b.id]) - (a.total - previous[a.id]))[0];
  const top = categories[0];
  const headline = riser
    ? `${upper(plainName(riser.name))} HARCAMALARI %${Math.round(riser.change * 100)} ARTTI`
    : `${upper(plainName(top.name))} ZİRVEYİ BIRAKMIYOR`;
  const biggest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
  const weekend = days.filter((day) => isWeekend(day.date));
  const weekday = days.filter((day) => !isWeekend(day.date));
  const weekendAvg = sum(weekend.map((day) => day.total)) / Math.max(weekend.length, 1);
  const weekdayAvg = sum(weekday.map((day) => day.total)) / Math.max(weekday.length, 1);
  const quietDays = days.filter((day) => day.total === 0).length;
  const last = days[days.length - 1]?.date;
  return (
    <article className='nx-paper'>
      <header>
        <span>Sayı {days.length}</span>
        <strong>Harcama Postası</strong>
        <span>{last ? dayLabel(last, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</span>
      </header>
      <h3>{headline}</h3>
      <p className='nx-paper-lead'>
        Ayın en büyük kalemi {lower(top.name)} oldu ve toplamın %{Math.round(top.total / total * 100)}'ini tek başına taşıdı.
        Dönem toplamı {formatCurrency(total, symbol)}.
      </p>
      <div className='nx-paper-cols'>
        <section>
          <h4>Günün olayı</h4>
          <p>
            {biggest ? `${dayLabel(biggest.date)} günü ${biggest.payee} kasasında ${formatCurrency(biggest.amount, symbol)}'lik fiş kesildi. Ayın en büyük tek harcaması.` : '—'}
          </p>
        </section>
        <section>
          <h4>Hafta sonu</h4>
          <p>
            {weekendAvg > weekdayAvg
              ? `Hafta sonları gün başına ${compact(weekendAvg, symbol)} harcandı; hafta içinin %${Math.round((weekendAvg / (weekdayAvg || 1) - 1) * 100)} üstünde.`
              : `Hafta sonları sakin geçti: gün başına ${compact(weekendAvg, symbol)}, hafta içi ${compact(weekdayAvg, symbol)}.`}
          </p>
        </section>
        <section>
          <h4>Sessizlik</h4>
          <p>{quietDays ? `${quietDays} gün hiç harcama yapılmadı. Cüzdan dinlendi.` : 'Bu dönemde harcamasız gün yok.'}</p>
        </section>
      </div>
      {movers.length > 0 ? (
        <div className='nx-ticker' aria-label='Önceki döneme göre kategoriler'>
          <div>
            {[...movers, ...movers].map((mover, i) => (
              <span key={`${mover.id}-${i}`} data-up={mover.change > 0}>
                {mover.name} {mover.change > 0 ? '▲' : '▼'}%{Math.abs(Math.round(mover.change * 100))}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
};

/* ---------- 52 Skyline ---------- */

const Skyline: React.FC<{ expenses: Expense[]; days: DayTotal[]; monthlyBudget: number | null; daysInMonth: number; symbol: string }> = (
  { expenses, days, monthlyBudget, daysInMonth, symbol },
) => {
  const [active, setActive] = useState<string | null>(null);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((item) => map.set(item.date, (map.get(item.date) || 0) + 1));
    return map;
  }, [expenses]);
  const W = 320;
  const ground = 150;
  const max = Math.max(...days.map((day) => day.total), 1);
  const bw = W / Math.max(days.length, 1);
  const scale = (value: number) => (value / max) * (ground - 34);
  const allowance = monthlyBudget ? monthlyBudget / daysInMonth : null;
  const tallest = days.reduce((best, day) => (day.total > best.total ? day : best), days[0] ?? { date: '', total: 0 });
  const focus = days.find((day) => day.date === active);
  return (
    <div className='nx-skyline'>
      <svg viewBox={`0 0 ${W} 170`} role='img' aria-label='Günlük harcamalar şehir silüeti olarak'>
        <defs>
          <linearGradient id='nx-night' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor='#0b1230' />
            <stop offset='1' stopColor='#26305e' />
          </linearGradient>
        </defs>
        <rect width={W} height='170' fill='url(#nx-night)' rx='12' />
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={hash(`x${i}`) * W} cy={hash(`y${i}`) * 70 + 6} r={hash(`r${i}`) * 0.9 + 0.3} fill='#fff' opacity={0.4 + hash(`o${i}`) * 0.5} />
        ))}
        <circle cx={W - 34} cy='28' r='13' fill='#fff4d6' />
        <circle cx={W - 28} cy='24' r='12' fill='#0f1738' />
        {days.map((day, i) => {
          const h = day.total ? 10 + scale(day.total) : 5;
          const x = i * bw + 0.6;
          const w = Math.max(bw - 1.2, 1);
          const rows = Math.floor((h - 6) / 7);
          const cols = Math.max(1, Math.floor((w - 2) / 4));
          const lit = clamp((counts.get(day.date) || 0) / 6);
          return (
            <g
              key={day.date}
              className='nx-building'
              data-active={active === day.date}
              onMouseEnter={() => setActive(day.date)}
              onClick={() => setActive(day.date)}
            >
              <rect x={x} y={ground - h} width={w} height={h} fill={isWeekend(day.date) ? '#3b3f75' : '#2b3366'} />
              {Array.from({ length: rows * cols }, (_, k) => {
                const r = Math.floor(k / cols);
                const c = k % cols;
                return hash(`${day.date}-${k}`) < lit ? (
                  <rect key={k} x={x + 1.5 + c * 4} y={ground - h + 4 + r * 7} width='2' height='3' fill='#ffd36b' />
                ) : null;
              })}
              {day.date === tallest.date && day.total > 0 ? (
                <>
                  <line x1={x + w / 2} x2={x + w / 2} y1={ground - h} y2={ground - h - 10} stroke='#9aa4d6' />
                  <circle className='nx-beacon' cx={x + w / 2} cy={ground - h - 11} r='1.8' fill='#ff5c5c' />
                </>
              ) : null}
            </g>
          );
        })}
        {allowance && allowance < max ? (
          <g>
            <line x1='0' x2={W} y1={ground - 10 - scale(allowance)} y2={ground - 10 - scale(allowance)} stroke='#fff' strokeDasharray='3 4' opacity='0.55' />
            <text x='6' y={ground - 14 - scale(allowance)} fill='#fff' fontSize='8' opacity='0.8'>Günlük hak</text>
          </g>
        ) : null}
        <rect y={ground} width={W} height={170 - ground} fill='#121a3d' />
      </svg>
      <p className='nx-caption'>
        {focus
          ? <>{dayLabel(focus.date, { weekday: 'long', day: 'numeric', month: 'long' })}: <b>{formatCurrency(focus.total, symbol)}</b> · {counts.get(focus.date) || 0} işlem</>
          : <>Her bina bir gün; yanan pencereler o günün işlemleri. Kırmızı ışık ayın en yüksek binası.</>}
      </p>
    </div>
  );
};

/* ---------- 53 Hourglass ---------- */

const Hourglass: React.FC<{ days: DayTotal[]; monthlyBudget: number | null; previousTotal: number; daysInMonth: number; symbol: string }> = (
  { days, monthlyBudget, previousTotal, daysInMonth, symbol },
) => {
  const reference = monthlyBudget ?? (previousTotal > 0 ? previousTotal : null);
  if (!reference) return <p className='lab-empty'>Bütçe ya da önceki dönem olmadan kum saati kurulamıyor.</p>;
  const spent = sum(days.map((day) => day.total));
  const remaining = reference - spent;
  const top = clamp(remaining / reference);
  const bottom = clamp(spent / reference);
  const pace = spent / Math.max(days.length, 1);
  const daysLeft = daysInMonth - days.length;
  const runOut = pace > 0 ? remaining / pace : Infinity;
  const message = remaining <= 0
    ? `Kum bitti: ${formatCurrency(-remaining, symbol)} fazladan harcandı.`
    : runOut < daysLeft
    ? `Bu hızla kum ay bitmeden ${Math.ceil(daysLeft - runOut)} gün önce tükenir.`
    : `Bu hızla ay sonunda ${formatCurrency(remaining - pace * daysLeft, symbol)} kum kalır.`;
  // Sand heights inside each 80px-tall bulb.
  const topLevel = 90 - top * 74;
  const bottomLevel = 168 - bottom * 70;
  return (
    <div className='nx-hourglass'>
      <svg viewBox='0 0 120 180' role='img' aria-label={`Kalan ${formatCurrency(Math.max(remaining, 0), symbol)}`}>
        <defs>
          <clipPath id='nx-glass-top'><path d='M14 10 H106 L64 88 H56 Z' /></clipPath>
          <clipPath id='nx-glass-bottom'><path d='M56 92 H64 L106 170 H14 Z' /></clipPath>
        </defs>
        <rect x='8' y='3' width='104' height='7' rx='3' className='nx-glass-cap' />
        <rect x='8' y='170' width='104' height='7' rx='3' className='nx-glass-cap' />
        <g clipPath='url(#nx-glass-top)'>
          <rect x='0' y={topLevel} width='120' height={90 - topLevel} className='nx-sand' />
        </g>
        <g clipPath='url(#nx-glass-bottom)'>
          <rect x='0' y={bottomLevel} width='120' height={170 - bottomLevel} className='nx-sand' />
        </g>
        {remaining > 0 ? <line x1='60' x2='60' y1='86' y2={bottomLevel} className='nx-stream' /> : null}
        <path d='M14 10 H106 L64 88 V92 L106 170 H14 L56 92 V88 Z' className='nx-glass' />
      </svg>
      <div className='nx-hourglass-text'>
        <small>{monthlyBudget ? 'Aylık bütçe' : 'Önceki dönem toplamı'}</small>
        <strong>{formatCurrency(Math.max(remaining, 0), symbol)}</strong>
        <span>üstte kalan kum</span>
        <p>{message}</p>
        <em>Günde ortalama {compact(pace, symbol)} akıyor</em>
      </div>
    </div>
  );
};

/* ---------- 54 What it could buy ---------- */

const THINGS = [
  { emoji: '🫖', name: 'bardak çay', price: 25 },
  { emoji: '🥯', name: 'simit', price: 25 },
  { emoji: '☕', name: 'latte', price: 160 },
  { emoji: '🎬', name: 'sinema bileti', price: 350 },
  { emoji: '🍕', name: 'pizza', price: 600 },
  { emoji: '✈️', name: 'Antalya uçuşu', price: 2500 },
  { emoji: '⛽', name: 'depo benzin', price: 3000 },
  { emoji: '📱', name: 'iPhone', price: 90000 },
];

const Equivalents: React.FC<{ categories: CategoryTotal[]; symbol: string }> = ({ categories, symbol }) => {
  const options = [{ id: 'all', label: 'Toplam' }, ...categories.slice(0, 4).map((category) => ({ id: category.id, label: category.name }))];
  const [source, setSource] = useState('all');
  const [thing, setThing] = useState(4);
  const amount = source === 'all' ? sum(categories.map((category) => category.total)) : categories.find((category) => category.id === source)?.total ?? 0;
  const pick = THINGS[thing];
  const count = Math.floor(amount / pick.price);
  const shown = Math.min(count, 60);
  return (
    <div className='nx-equiv'>
      <Chips options={options} value={source} onChange={setSource} />
      <div className='nx-equiv-hero'>
        <strong>{count.toLocaleString('tr-TR')}</strong>
        <span>{pick.name}</span>
        <small>{formatCurrency(amount, symbol)} ile</small>
      </div>
      <div className='nx-equiv-grid' key={`${source}-${thing}`} aria-hidden='true'>
        {Array.from({ length: shown }, (_, i) => <span key={i} style={{ animationDelay: `${i * 12}ms` }}>{pick.emoji}</span>)}
        {count > shown ? <em>+{(count - shown).toLocaleString('tr-TR')}</em> : null}
      </div>
      <div className='nx-equiv-list'>
        {THINGS.map((item, i) => (
          <button key={item.name} type='button' aria-pressed={i === thing} onClick={() => setThing(i)}>
            <span>{item.emoji}</span>
            <b>{Math.floor(amount / item.price).toLocaleString('tr-TR')}</b>
          </button>
        ))}
      </div>
      <p className='nx-note'>Fiyatlar yaklaşık; sadece ölçek hissi vermek için.</p>
    </div>
  );
};

/* ---------- 55 Loyalty cards ---------- */

const yearBefore = (date: string) => {
  const d = new Date(`${date}T12:00:00`);
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
};

const historyNote = (status: LabHistoryStatus, label: string) =>
  status === 'ready' ? null
    : status === 'idle' || status === 'loading' ? `${label} yükleniyor; şimdilik seçili dönem gösteriliyor.`
    : `${label} yüklenemedi; seçili dönem gösteriliyor.`;

const Loyalty: React.FC<{ expenses: Expense[]; days: DayTotal[]; symbol: string }> = ({ expenses, days, symbol }) => {
  const history = useLabHistory<HTMLDivElement>();
  const today = days[days.length - 1]?.date ?? '';
  const from = today ? yearBefore(today) : '';
  const source = history.status === 'ready' ? history.expenses.filter((item) => item.date > from && item.date <= today) : expenses;
  const regulars = payeeStats(source).filter((payee) => payee.count >= 2).slice(0, 4);
  const note = historyNote(history.status, 'Son 12 ay');
  return (
    <div ref={history.ref}>
      {!regulars.length ? <p className='lab-empty'>Henüz iki kez gidilen bir yer yok.</p> : (
        <div className='nx-loyalty'>
          {regulars.map((payee, i) => {
            const ago = today ? daysBetween(payee.last, today) : 0;
            return (
              <div key={payee.name} className='nx-stampcard' style={{ '--tilt': `${(hash(payee.name) - 0.5) * 4}deg`, '--ink': payee.color } as React.CSSProperties}>
                <header>
                  <b>{payee.name}</b>
                  <small>#{i + 1} müdavim</small>
                </header>
                <div className='nx-stamps'>
                  {Array.from({ length: 10 }, (_, k) => (
                    <span key={k} data-on={k < payee.count} style={{ animationDelay: `${k * 60}ms` }}>{k < payee.count ? '★' : ''}</span>
                  ))}
                </div>
                <footer>
                  <span>{payee.count} ziyaret{payee.count > 10 ? ` (+${payee.count - 10})` : ''}</span>
                  <span>Ort. fiş {compact(payee.total / payee.count, symbol)}</span>
                  <span>{ago === 0 ? 'Bugün uğradın' : `${ago} gün önce`}</span>
                </footer>
              </div>
            );
          })}
        </div>
      )}
      {note ? <p className='nx-note'>{note}</p> : null}
    </div>
  );
};

/* ---------- 56 Spending DNA ---------- */

const SpendDna: React.FC<{ expenses: Expense[]; categories: CategoryTotal[]; symbol: string }> = ({ expenses, categories, symbol }) => {
  const items = useMemo(() => {
    const largest = [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 90);
    return largest.sort((a, b) => a.date.localeCompare(b.date));
  }, [expenses]);
  const [phase, setPhase] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const paused = active !== null;
  useEffect(() => {
    if (reduced() || paused) return undefined;
    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      if (time - last > 33) {
        setPhase((value) => value + 0.04);
        last = time;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused]);
  if (items.length < 3) return <p className='lab-empty'>DNA için daha fazla işlem gerekiyor.</p>;
  const W = 320;
  const mid = 60;
  const A = 34;
  const max = Math.max(...items.map((item) => item.amount));
  const step = (W - 20) / (items.length - 1);
  const strand = (sign: number) =>
    Array.from({ length: 160 }, (_, i) => {
      const x = 10 + (i / 159) * (W - 20);
      const angle = ((x - 10) / step) * 0.35 + phase;
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(mid + sign * Math.sin(angle) * A).toFixed(1)}`;
    }).join(' ');
  const focus = active !== null ? items[active] : null;
  return (
    <div className='nx-dna'>
      <svg viewBox={`0 0 ${W} 120`} role='img' aria-label={`${items.length} işlemden oluşan harcama sarmalı`} onMouseLeave={() => setActive(null)}>
        {items.map((item, i) => {
          const x = 10 + i * step;
          const angle = i * 0.35 + phase;
          const depth = (Math.cos(angle) + 1) / 2;
          return (
            <line
              key={i}
              x1={x}
              x2={x}
              y1={mid + Math.sin(angle) * A}
              y2={mid - Math.sin(angle) * A}
              stroke={item.color}
              strokeWidth={1.2 + 3.5 * Math.sqrt(item.amount / max)}
              strokeLinecap='round'
              opacity={active === i ? 1 : 0.3 + depth * 0.7}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(active === i ? null : i)}
            />
          );
        })}
        <path d={strand(1)} className='nx-strand' />
        <path d={strand(-1)} className='nx-strand' />
      </svg>
      <p className='nx-caption'>
        {focus
          ? <>{dayLabel(focus.date)} · <b>{focus.payee}</b> · {formatCurrency(focus.amount, symbol)} · {focus.categoryName}</>
          : <>Her basamak bir işlem: renk kategori, kalınlık tutar. Ayın parmak izi.</>}
      </p>
      <div className='nx-legend'>
        {categories.slice(0, 5).map((category) => <span key={category.id}><i style={{ background: category.color }} />{category.name}</span>)}
      </div>
    </div>
  );
};

/* ---------- 57 What if ---------- */

const WhatIf: React.FC<{ categories: CategoryTotal[]; dayCount: number; symbol: string }> = ({ categories, dayCount, symbol }) => {
  const top = categories.slice(0, 5);
  const [id, setId] = useState(top[0]?.id ?? '');
  const [cut, setCut] = useState(20);
  const category = top.find((item) => item.id === id) ?? top[0];
  if (!category) return <p className='lab-empty'>Kategori yok.</p>;
  const total = sum(categories.map((item) => item.total));
  const saved = category.total * cut / 100;
  // An estimate: this period's saving spread over a year at the same pace.
  const yearly = saved / Math.max(dayCount, 1) * 365;
  const coins = Array.from({ length: 12 });
  return (
    <div className='nx-whatif'>
      <Chips options={top.map((item) => ({ id: item.id, label: item.name }))} value={category.id} onChange={setId} />
      <label className='nx-slider'>
        <span>{category.name} harcamasını <b>%{cut}</b> azaltsaydın</span>
        <input type='range' min={5} max={60} step={5} value={cut} onChange={(event) => setCut(Number(event.target.value))} />
      </label>
      <div className='nx-whatif-body'>
        <div className='nx-coins' aria-hidden='true'>
          {coins.map((_, i) => <span key={i} style={{ animationDelay: `${i * 50}ms` }} />)}
        </div>
        <div>
          <small>Bu dönemde cebinde kalırdı</small>
          <strong>{formatCurrency(saved, symbol)}</strong>
          <p>Dönem toplamı {compact(total, symbol)} yerine {compact(total - saved, symbol)} olurdu.</p>
          <p className='nx-estimate'>Tahmin · bu tempoyla 12 ayda ≈ <b>{formatCurrency(yearly, symbol)}</b></p>
          <p className='nx-note'>≈ {Math.floor(yearly / 2500)} Antalya uçuşu ya da {Math.floor(yearly / 160).toLocaleString('tr-TR')} latte.</p>
        </div>
      </div>
      <div className='nx-whatif-bars'>
        <div><span>Şimdi</span><i style={{ width: '100%' }} /></div>
        <div><span>Ya şöyle olsaydı</span><i style={{ width: `${(1 - saved / (total || 1)) * 100}%` }} /></div>
      </div>
    </div>
  );
};

/* ---------- 58 Small spends avalanche ---------- */

const Avalanche: React.FC<{ expenses: Expense[]; days: DayTotal[]; symbol: string }> = ({ expenses, days, symbol }) => {
  const [limit, setLimit] = useState('250');
  const threshold = Number(limit);
  const small = expenses.filter((item) => item.amount < threshold);
  const smallTotal = sum(small.map((item) => item.amount));
  const total = sum(expenses.map((item) => item.amount)) || 1;
  const share = smallTotal / total;
  const yearly = (smallTotal / Math.max(days.length, 1)) * 365;
  const radius = 10 + 38 * Math.sqrt(share);
  const regulars = payeeStats(small).slice(0, 3);
  return (
    <div className='nx-avalanche'>
      <Chips options={['100', '250', '500'].map((value) => ({ id: value, label: `${value} ${symbol} altı` }))} value={limit} onChange={setLimit} />
      <svg viewBox='0 0 300 120' aria-hidden='true'>
        <path d='M0 18 L300 108 L300 120 L0 120 Z' className='nx-slope' />
        <g key={limit} className='nx-snowball' style={{ '--r': `${radius}px` } as React.CSSProperties}>
          <circle cx={250} cy={108 - radius * 0.95 - 13} r={radius} />
        </g>
      </svg>
      <div className='nx-avalanche-stats'>
        <div><b>{small.length}</b><small>küçük işlem</small></div>
        <div><b>{compact(smallTotal, symbol)}</b><small>toplam</small></div>
        <div><b>%{Math.round(share * 100)}</b><small>harcamanın</small></div>
      </div>
      <p>
        Tek tek küçük, toplamda bir çığ.
        {regulars.length ? ` En çok ${regulars.map((payee) => `${payee.name} (${payee.count})`).join(', ')}.` : ''}
      </p>
      <p className='nx-estimate'>Tahmin · bu tempoyla 12 ayda ≈ <b>{formatCurrency(yearly, symbol)}</b></p>
    </div>
  );
};

/* ---------- 59 Badges ---------- */

const BADGES = [
  { emoji: '🧘', name: 'Sıfır gün', text: 'Bir ay içinde hiç harcama yapmadığın bir gün.' },
  { emoji: '⛓️', name: 'Seri ustası', text: 'Bir ay içinde üst üste 3 harcamasız gün.' },
  { emoji: '🛡️', name: 'Bütçe bekçisi', text: 'Ayın harcama hızı bugünkü aylık bütçenin altında.' },
  { emoji: '🧭', name: 'Kaşif', text: 'Bir ayda 15 farklı yerde alışveriş.' },
  { emoji: '🏪', name: 'Müdavim', text: 'Bir ayda aynı yere 5 kez git.' },
  { emoji: '🌙', name: 'Sakin hafta sonu', text: 'Hafta sonları hafta içinden az harca.' },
  { emoji: '⚖️', name: 'Dengeli', text: 'Hiçbir kategori ayın %35\'ini geçmesin.' },
  { emoji: '🐋', name: 'Büyük balık', text: 'Tek fişte ayın %10\'unu geç.' },
];

/** 0..1 progress for each badge over one stretch of days. */
const badgeProgress = (expenses: Expense[], days: DayTotal[], monthlyBudget: number | null, daysInMonth: number) => {
  const total = sum(days.map((day) => day.total));
  const zeroDays = days.filter((day) => day.total === 0).length;
  let run = 0;
  let bestRun = 0;
  days.forEach((day) => {
    run = day.total === 0 ? run + 1 : 0;
    bestRun = Math.max(bestRun, run);
  });
  const payees = payeeStats(expenses);
  const weekend = days.filter((day) => isWeekend(day.date));
  const weekday = days.filter((day) => !isWeekend(day.date));
  const weekendAvg = sum(weekend.map((day) => day.total)) / Math.max(weekend.length, 1);
  const weekdayAvg = sum(weekday.map((day) => day.total)) / Math.max(weekday.length, 1);
  const biggest = Math.max(0, ...expenses.map((item) => item.amount));
  const topCategory = Math.max(0, ...[...groupBy(expenses, (item) => item.categoryId).values()].map((list) => sum(list.map((item) => item.amount))));
  const topShare = total ? topCategory / total : 1;
  const pace = monthlyBudget && days.length ? total / (monthlyBudget * days.length / daysInMonth) : null;
  return [
    clamp(zeroDays),
    clamp(bestRun / 3),
    pace === null ? 0 : pace <= 1 ? 1 : clamp(1 / pace),
    clamp(payees.length / 15),
    clamp((payees[0]?.count ?? 0) / 5),
    !total ? 0 : weekendAvg <= weekdayAvg ? 1 : clamp(weekdayAvg / (weekendAvg || 1)),
    !total ? 0 : topShare <= 0.35 ? 1 : clamp(0.35 / topShare),
    clamp(biggest / ((total || 1) * 0.1)),
  ];
};

const monthDays = (month: string, end: string, totals: Map<string, number>) => {
  const [y, m] = month.split('-').map(Number);
  const length = new Date(y, m, 0).getDate();
  const list: DayTotal[] = [];
  for (let d = 1; d <= length; d += 1) {
    const date = `${month}-${String(d).padStart(2, '0')}`;
    if (date > end) break;
    list.push({ date, total: totals.get(date) || 0 });
  }
  return { list, length };
};

const Badges: React.FC<{ expenses: Expense[]; days: DayTotal[]; monthlyBudget: number | null; daysInMonth: number }> = (
  { expenses, days, monthlyBudget, daysInMonth },
) => {
  const history = useLabHistory<HTMLDivElement>();
  const [active, setActive] = useState(0);
  const now = useMemo(() => badgeProgress(expenses, days, monthlyBudget, daysInMonth), [expenses, days, monthlyBudget, daysInMonth]);
  const end = days[days.length - 1]?.date ?? '';
  // All time: every calendar month is its own attempt; a badge counts once per month it was earned.
  const allTime = useMemo(() => {
    if (history.status !== 'ready' || !end) return null;
    const past = history.expenses.filter((item) => item.date <= end);
    const totals = new Map<string, number>();
    past.forEach((item) => totals.set(item.date, (totals.get(item.date) || 0) + item.amount));
    const months = [...groupBy(past, (item) => item.date.slice(0, 7)).entries()];
    const earned = BADGES.map(() => 0);
    const best = BADGES.map(() => 0);
    months.forEach(([month, list]) => {
      const { list: monthList, length } = monthDays(month, end, totals);
      badgeProgress(list, monthList, monthlyBudget, length).forEach((value, i) => {
        if (value >= 1) earned[i] += 1;
        best[i] = Math.max(best[i], value);
      });
    });
    return { earned, best, months: months.length };
  }, [history.status, history.expenses, end, monthlyBudget]);
  const badges = BADGES.map((badge, i) => ({
    ...badge,
    progress: allTime ? allTime.best[i] : now[i],
    earned: allTime ? allTime.earned[i] : now[i] >= 1 ? 1 : 0,
    now: now[i],
  }));
  const unlocked = badges.filter((badge) => badge.earned > 0).length;
  const focus = badges[active];
  const note = historyNote(history.status, 'Tüm zamanlar');
  return (
    <div className='nx-badges' ref={history.ref}>
      <div className='nx-badge-grid'>
        {badges.map((badge, i) => (
          <button
            key={badge.name}
            type='button'
            className='nx-badge'
            data-on={badge.earned > 0}
            data-new={badge.now >= 1}
            aria-pressed={active === i}
            style={{ '--p': badge.progress } as React.CSSProperties}
            onClick={() => setActive(i)}
          >
            <span><i>{badge.emoji}</i></span>
          </button>
        ))}
      </div>
      <div className='nx-badge-detail'>
        <b>{focus.name}</b>
        <span>{focus.text}</span>
        <small>
          {allTime
            ? focus.earned > 0 ? `${focus.earned} ayda kazanıldı` : `Henüz yok · en yakın %${Math.round(focus.progress * 100)}`
            : focus.earned > 0 ? 'Kazanıldı ✓' : `%${Math.round(focus.progress * 100)} tamam`}
          {' · Bu dönem: '}{focus.now >= 1 ? '✓' : `%${Math.round(focus.now * 100)}`}
        </small>
      </div>
      <p className='nx-note'>
        {allTime
          ? `Tüm zamanlar (${allTime.months} ay): ${unlocked}/${badges.length} rozet açık. Noktalı rozetler bu dönem de kazanıldı.`
          : `${unlocked}/${badges.length} rozet bu dönem açıldı.`}
        {note ? ` ${note}` : ''}
      </p>
    </div>
  );
};

/* ---------- 60 Family mobile ---------- */

const FamilyMobile: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const people = PEOPLE.map((person) => ({
    ...person,
    total: sum(expenses.filter((item) => item.person === person.key).map((item) => item.amount)),
  })).filter((person) => person.total > 0);
  if (!people.length) return <p className='lab-empty'>Kişi verisi yok.</p>;
  const all = sum(people.map((person) => person.total));
  const max = Math.max(...people.map((person) => person.total));
  const W = 300;
  const gap = W / (people.length + 1);
  return (
    <div className='nx-mobile'>
      <svg viewBox={`0 0 ${W} 200`} role='img' aria-label='Kişilerin harcaması, ağır olan daha aşağıda'>
        <line x1={W / 2} x2={W / 2} y1='0' y2='14' className='nx-mobile-wire' />
        <g className='nx-mobile-arm'>
          <line x1={gap - 10} x2={W - gap + 10} y1='14' y2='14' className='nx-mobile-beam' />
          {people.map((person, i) => {
            const x = gap * (i + 1);
            const drop = 30 + 110 * (person.total / max);
            return (
              <g key={person.key} className='nx-mobile-pan' style={{ '--d': `${i * 0.4}s` } as React.CSSProperties}>
                <line x1={x} x2={x} y1='14' y2={drop} className='nx-mobile-wire' />
                <circle cx={x} cy={drop + 16} r={10 + 12 * Math.sqrt(person.total / max)} className='nx-mobile-weight' />
                <text x={x} y={drop + 21} textAnchor='middle' fontSize='14'>{person.emoji}</text>
                <text x={x} y={drop + 48} textAnchor='middle' className='nx-mobile-label'>{person.name}</text>
                <text x={x} y={drop + 60} textAnchor='middle' className='nx-mobile-sub'>{compact(person.total, symbol)} · %{Math.round(person.total / all * 100)}</text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

/* ---------- 61 Melody ---------- */

const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];

const Melody: React.FC<{ days: DayTotal[]; symbol: string }> = ({ days, symbol }) => {
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<number | null>(null);
  const max = Math.max(...days.map((day) => day.total), 1);
  const notes = days.map((day) => (day.total ? Math.round((day.total / max) * (SCALE.length - 1)) : -1));

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setPlaying(false);
    setBeat(-1);
  };
  useEffect(() => () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    audio.current?.close();
  }, []);

  const play = () => {
    if (playing) return stop();
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return undefined;
    audio.current = audio.current ?? new Ctx();
    const ctx = audio.current;
    let i = 0;
    setPlaying(true);
    timer.current = window.setInterval(() => {
      if (i >= notes.length) return stop();
      setBeat(i);
      if (notes[i] >= 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isWeekend(days[i].date) ? 'sine' : 'triangle';
        osc.frequency.value = SCALE[notes[i]];
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
      i += 1;
      return undefined;
    }, 190);
    return undefined;
  };

  const focus = beat >= 0 ? days[beat] : null;
  return (
    <div className='nx-melody'>
      <div className='nx-roll' style={{ gridTemplateColumns: `repeat(${days.length}, 1fr)` }}>
        {days.map((day, i) => (
          <div key={day.date} data-now={beat === i} data-past={beat > i}>
            {notes[i] >= 0
              ? <span style={{ bottom: `${(notes[i] / (SCALE.length - 1)) * 82}%` }} data-weekend={isWeekend(day.date)} />
              : <em>·</em>}
          </div>
        ))}
      </div>
      <div className='nx-melody-bar'>
        <button type='button' onClick={play} aria-label={playing ? 'Durdur' : 'Ayın melodisini çal'}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing ? 'Durdur' : 'Çal'}
        </button>
        <span>
          {focus
            ? <>{dayLabel(focus.date)} · {focus.total ? formatCurrency(focus.total, symbol) : 'sessiz gün'}</>
            : 'Yüksek nota = pahalı gün, boşluk = harcamasız gün.'}
        </span>
      </div>
    </div>
  );
};

/* ---------- 62 Spending persona ---------- */

const Persona: React.FC<{ expenses: Expense[]; days: DayTotal[]; categories: CategoryTotal[]; monthlyBudget: number | null; daysInMonth: number }> = (
  { expenses, days, categories, monthlyBudget, daysInMonth },
) => {
  if (expenses.length < 3) return <p className='lab-empty'>Kişilik için daha fazla işlem gerekiyor.</p>;
  const total = sum(expenses.map((item) => item.amount));
  const weekendShare = sum(expenses.filter((item) => isWeekend(item.date)).map((item) => item.amount)) / total;
  const smallShare = expenses.filter((item) => item.amount < 250).length / expenses.length;
  const payees = payeeStats(expenses);
  const loyalty = clamp((payees[0]?.count ?? 0) / expenses.length * 4);
  const explore = clamp(payees.length / expenses.length * 1.5);
  const pace = monthlyBudget ? total / (monthlyBudget * days.length / daysInMonth) : null;
  const planning = pace === null ? 0.5 : clamp(1.5 - pace);
  const topName = lower(categories[0]?.name ?? '');
  const persona = weekendShare > 0.45
    ? { emoji: '🎉', title: 'Hafta Sonu Savaşçısı', line: 'Hafta içi sakin, cumartesi gelince kasa senin.' }
    : smallShare > 0.6
    ? { emoji: '🐜', title: 'Mikro Harcamacı', line: 'Küçük ama sık. Her gün bir şeyler, azar azar.' }
    : loyalty > 0.7
    ? { emoji: '🏪', title: 'Sadık Müdavim', line: `${payees[0].name} seni adınla tanıyor olabilir.` }
    : explore > 0.75
    ? { emoji: '🧭', title: 'Kaşif', line: 'Her seferinde yeni bir yer; rutinden hoşlanmıyorsun.' }
    : /market|gıda|bakkal/.test(topName)
    ? { emoji: '🧺', title: 'Ev Ekonomisti', line: 'Paranın çoğu evin ihtiyaçlarına gidiyor.' }
    : /yemek|restoran|kafe/.test(topName)
    ? { emoji: '🍽️', title: 'Gurme', line: 'Lezzet için bütçeden ödün vermiyorsun.' }
    : /ulaşım|yakıt|benzin|araç/.test(topName)
    ? { emoji: '🚗', title: 'Yolcu', line: 'Paranın büyük kısmı yollarda.' }
    : { emoji: '⚖️', title: 'Dengeli Harcamacı', line: 'Ne çok uçta ne çok sakin; dağılım dengeli.' };
  const stats = [
    { label: 'Planlılık', value: planning },
    { label: 'Sadakat', value: loyalty },
    { label: 'Keşif', value: explore },
    { label: 'Hafta sonu', value: weekendShare },
  ];
  const best = [...stats].sort((a, b) => b.value - a.value)[0];
  const worst = [...stats].sort((a, b) => a.value - b.value)[0];
  return (
    <div className='nx-persona'>
      <div className='nx-persona-card'>
        <span className='nx-persona-emoji'>{persona.emoji}</span>
        <small>Bu ayın harcama kişiliği</small>
        <strong>{persona.title}</strong>
        <p>{persona.line}</p>
        <div className='nx-persona-stats'>
          {stats.map((stat) => (
            <div key={stat.label}>
              <span>{stat.label}</span>
              <i><b style={{ width: `${Math.round(stat.value * 100)}%` }} /></i>
            </div>
          ))}
        </div>
        <footer>
          <span>💪 Süper güç: {lower(best.label)}</span>
          <span>🎯 Geliştir: {lower(worst.label)}</span>
        </footer>
      </div>
    </div>
  );
};

/* ---------- 63 Days of work ---------- */

const WorkDays: React.FC<{ categories: CategoryTotal[]; totalIncome: number; monthlyBudget: number | null; daysInMonth: number; symbol: string }> = (
  { categories, totalIncome, monthlyBudget, daysInMonth, symbol },
) => {
  // Income comes from the period, else from what the user types here (kept on screen only), else the budget.
  const [typed, setTyped] = useState('');
  const typedIncome = Number(typed.replace(/\D/g, '')) || 0;
  const income = totalIncome > 0 ? totalIncome : typedIncome;
  const basis = income > 0 ? income : monthlyBudget ?? 0;
  const usesIncome = income > 0;
  const incomeField = totalIncome > 0 ? null : (
    <label className='nx-income'>
      <span>Bu dönemde gelir görünmüyor. Aylık gelirini yaz, takvim ona göre çizilsin (kaydedilmez):</span>
      <input inputMode='numeric' placeholder={`ör. 120000 ${symbol}`} value={typed} onChange={(event) => setTyped(event.target.value)} />
    </label>
  );
  if (basis <= 0) return incomeField;
  const dailyIncome = basis / daysInMonth;
  const total = sum(categories.map((category) => category.total));
  const workDays = total / dailyIncome;
  const groups = [...categories.slice(0, 5), ...(categories.length > 5 ? [{ id: 'other', name: 'Diğer', total: sum(categories.slice(5).map((c) => c.total)), color: 'var(--ledger-ink-3)' }] : [])];
  // Lay the categories end to end in "days of income"; each square takes the category at its middle.
  let acc = 0;
  const ranges = groups.map((group) => {
    acc += group.total / dailyIncome;
    return { color: group.color, end: acc };
  });
  const cells = Array.from({ length: daysInMonth }, (_, i) => {
    const fill = clamp(workDays - i);
    return fill > 0 ? { fill, color: ranges.find((range) => i + fill / 2 < range.end)?.color ?? groups[groups.length - 1].color } : null;
  });
  return (
    <div className='nx-work'>
      {incomeField}
      <div className='nx-work-head'>
        <strong>{workDays.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} gün</strong>
        <span>
          {!usesIncome
            ? `Bütçeyi aya eşit yayarsan, harcamalar ${daysInMonth} günün ${workDays.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} gününü kullandı.`
            : workDays <= daysInMonth
            ? `Ayın ilk ${Math.ceil(workDays)} günü harcamalar için, kalan ${Math.max(daysInMonth - Math.ceil(workDays), 0)} günü birikim için çalıştın.`
            : `Harcamalar ${daysInMonth} günlük geliri aştı.`}
        </span>
      </div>
      <div className='nx-work-grid'>
        {Array.from({ length: daysInMonth }, (_, i) => {
          const cell = cells[i];
          return (
            <span key={i} style={cell ? { background: `linear-gradient(to top, ${cell.color} ${cell.fill * 100}%, var(--ledger-sunken) 0)` } : undefined}>
              {i + 1}
            </span>
          );
        })}
      </div>
      <div className='nx-legend'>
        {groups.map((group) => (
          <span key={group.id}><i style={{ background: group.color }} />{group.name} · {(group.total / dailyIncome).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} gün</span>
        ))}
      </div>
      <p className='nx-note'>
        {usesIncome
          ? `Günlük gelir: ${formatCurrency(dailyIncome, symbol)} (${totalIncome > 0 ? 'dönem geliri' : 'yazdığın gelir'} ÷ ${daysInMonth} gün).`
          : `Bu dönemde gelir görünmüyor; bir gün = ${formatCurrency(dailyIncome, symbol)} (aylık bütçe ÷ ${daysInMonth} gün).`}
      </p>
    </div>
  );
};

/* ---------- section ---------- */

export const ideaCards = (
  { expenses, days, categories, previousByCategory, monthlyBudget, daysInMonth, totalIncome, symbol }: IdeaLabProps,
): LabCard[] => [
  <Card index={51} title='Ayın gazetesi' source='Yeni fikir' idea='Ayı bir gazete manşetiyle anlatır: en çok artan kategori, günün olayı, hafta sonu haberi ve kategori borsası.'>
    <Newspaper expenses={expenses} days={days} categories={categories} previous={previousByCategory} symbol={symbol} />
  </Card>,
  <Card index={52} title='Şehir silüeti' source='Yeni fikir' idea='Her gün bir bina: yükseklik tutar, yanan pencereler işlem sayısı. Kesikli çizgi günlük hakkın.'>
    <Skyline expenses={expenses} days={days} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} symbol={symbol} />
  </Card>,
  <Card index={53} title='Bütçe kum saati' source='Yeni fikir' idea='Üstteki kum kalan bütçe; akış hızı günlük ortalaman. Ayın sonuna kum yetecek mi, tek bakışta.'>
    <Hourglass days={days} monthlyBudget={monthlyBudget} previousTotal={sum(Object.values(previousByCategory))} daysInMonth={daysInMonth} symbol={symbol} />
  </Card>,
  <Card index={54} title='Bu parayla ne alınırdı?' source='Yeni fikir' idea='Soyut toplamları elle tutulur şeylere çevirir: kaç simit, kaç uçak bileti, kaç iPhone.'>
    <Equivalents categories={categories} symbol={symbol} />
  </Card>,
  <Card index={55} title='Sadakat kartları' source='Yeni fikir' period='Son 12 ay' idea='En sık gidilen yerler kahveci damga kartı gibi: ziyaret sayısı, ortalama fiş, son uğrama.'>
    <Loyalty expenses={expenses} days={days} symbol={symbol} />
  </Card>,
  <Card index={56} title='Harcama DNA’sı' source='Yeni fikir' idea='Ayın işlemleri dönen bir sarmal; her ay kendine özgü bir parmak izi bırakır. Basamağa gelince durur.'>
    <SpendDna expenses={expenses} categories={categories} symbol={symbol} />
  </Card>,
  <Card index={57} title='Ya şöyle olsaydı?' source='Yeni fikir' idea='Bir kategoriyi biraz kıssan bu dönemde ne kalırdı? Altında, aynı tempoyla 12 ayın tahmini.'>
    <WhatIf categories={categories} dayCount={days.length} symbol={symbol} />
  </Card>,
  <Card index={58} title='Küçük harcamalar çığı' source='Yeni fikir' idea='Tek tek önemsiz görünen küçük işlemlerin bu dönemdeki toplamı; altında aynı tempoyla 12 ayın tahmini.'>
    <Avalanche expenses={expenses} days={days} symbol={symbol} />
  </Card>,
  <Card index={59} title='Rozetler' source='Yeni fikir' period='Tüm zamanlar' idea='Oyunlaştırma: harcamasız gün, bütçe bekçisi, kaşif… Kilitli rozetler ne kadar kaldığını gösterir.'>
    <Badges expenses={expenses} days={days} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} />
  </Card>,
  <Card index={60} title='Aile terazisi' source='Yeni fikir' idea='Tavandan sarkan bir heykel gibi: kim çok harcadıysa onun ağırlığı daha aşağıda.'>
    <FamilyMobile expenses={expenses} symbol={symbol} />
  </Card>,
  <Card index={61} title='Ayın melodisi' source='Yeni fikir' idea='Her gün bir nota: pahalı gün tiz, harcamasız gün sessiz. Ay kulağa nasıl geliyor?'>
    <Melody days={days} symbol={symbol} />
  </Card>,
  <Card index={62} title='Harcama kişiliği' source='Yeni fikir' idea='Ayın verisinden bir karakter kartı: arketip, dört özellik, süper güç ve geliştirilecek yön.'>
    <Persona expenses={expenses} days={days} categories={categories} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} />
  </Card>,
  <Card index={63} title='Emek takvimi' source='Yeni fikir' idea='Harcamalar kaç günlük gelire denk? Takvim, ayın kaç gününü hangi kategori için çalıştığını boyar. Gelir yoksa aylık bütçeyi kullanır.'>
    <WorkDays categories={categories} totalIncome={totalIncome} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} symbol={symbol} />
  </Card>,
];
