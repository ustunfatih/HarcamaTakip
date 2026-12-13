import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Printer } from 'lucide-react';
import type { ComparisonDataPoint } from '../../types';
import { formatCurrency } from '../../utils';
import { Card, type LabCard, compact, dayLabel, weekdayIndex, type DayTotal, type Expense } from './ChartLab';
import './easy-lab.css';

/*
 * Interaction ideas taken from easyui.site components and rebuilt
 * for HarcamaTakip with plain React + CSS (no animation library), using the
 * theme tokens and the same read-only report data as the chart lab.
 */

interface CategoryTotal {
  id: string;
  name: string;
  total: number;
  color: string;
}

interface EasyLabProps {
  expenses: Expense[];
  days: DayTotal[];
  categories: CategoryTotal[];
  comparison: ComparisonDataPoint[];
  monthlyBudget: number | null;
  daysInMonth: number;
  symbol: string;
}

const pct = (value: number) => `%${Math.round(value)}`;

const Story: React.FC<{ expenses: Expense[]; days: DayTotal[]; categories: CategoryTotal[]; monthlyBudget: number | null; symbol: string }> = (
  { expenses, days, categories, monthlyBudget, symbol },
) => {
  const slides = useMemo(() => {
    const total = expenses.reduce((sum, item) => sum + item.amount, 0);
    const peak = days.reduce((best, day) => (day.total > best.total ? day : best), days[0] ?? { date: '', total: 0 });
    const payees = new Map<string, number>();
    expenses.forEach((item) => payees.set(item.payee, (payees.get(item.payee) || 0) + 1));
    const frequent = [...payees.entries()].sort((a, b) => b[1] - a[1])[0];
    const list = [
      { eyebrow: 'Bu dönem', big: formatCurrency(total, symbol), text: `${expenses.length} işlemde harcadın.` },
      categories[0]
        ? { eyebrow: 'En çok', big: categories[0].name, text: `Harcamanın ${pct((categories[0].total / (total || 1)) * 100)} kadarı buraya gitti.` }
        : null,
      peak?.date
        ? { eyebrow: 'En pahalı gün', big: dayLabel(peak.date, { weekday: 'long', day: 'numeric', month: 'long' }), text: `O gün ${formatCurrency(peak.total, symbol)} harcandı.` }
        : null,
      frequent ? { eyebrow: 'En sık uğradığın', big: frequent[0], text: `${frequent[1]} kez alışveriş.` } : null,
      monthlyBudget
        ? { eyebrow: 'Bütçe', big: pct((total / monthlyBudget) * 100), text: `Aylık ${formatCurrency(monthlyBudget, symbol)} limitin kullanıldı.` }
        : null,
    ];
    return list.filter(Boolean) as { eyebrow: string; big: string; text: string }[];
  }, [expenses, days, categories, monthlyBudget, symbol]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setTimeout(() => setIndex((index + 1) % slides.length), 4200);
    return () => window.clearTimeout(timer);
  }, [index, paused, slides.length]);
  const slide = slides[index];
  if (!slide) return null;
  return (
    <div
      className='ez-story'
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => setPaused(false)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className='ez-story-bars'>
        {slides.map((_, i) => (
          <span key={i}><i data-state={i < index ? 'done' : i === index ? (paused ? 'paused' : 'run') : 'todo'} key={`${i}-${index}`} /></span>
        ))}
      </div>
      <div className='ez-story-body' key={index}>
        <small>{slide.eyebrow}</small>
        <strong>{slide.big}</strong>
        <p>{slide.text}</p>
      </div>
      <button type='button' className='ez-story-nav' data-side='prev' aria-label='Önceki' onClick={() => setIndex((index - 1 + slides.length) % slides.length)}>
        <ChevronLeft size={18} />
      </button>
      <button type='button' className='ez-story-nav' data-side='next' aria-label='Sonraki' onClick={() => setIndex((index + 1) % slides.length)}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
};

/* ---------- 11 Stat tiles ---------- */
const HalfRing: React.FC<{ categories: CategoryTotal[]; monthlyBudget: number | null; symbol: string }> = ({ categories, monthlyBudget, symbol }) => {
  const [off, setOff] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<string | null>(null);
  const slices = categories.slice(0, 5);
  const visible = slices.filter((item) => !off.has(item.id));
  const sum = visible.reduce((acc, item) => acc + item.total, 0);
  const scale = monthlyBudget ?? (slices.reduce((acc, item) => acc + item.total, 0) || 1);
  const length = Math.PI * 80;
  let offset = 0;
  const focus = slices.find((item) => item.id === hover);
  return (
    <>
      <div className='ez-gauge'>
        <svg viewBox='0 0 200 110' aria-hidden='true'>
          <path d='M20,100 A80,80 0 0 1 180,100' className='ez-gauge-track' />
          {slices.map((item) => {
            const part = off.has(item.id) ? 0 : Math.min(item.total / scale, 1) * length;
            const node = (
              <path
                key={item.id}
                d='M20,100 A80,80 0 0 1 180,100'
                className='ez-gauge-arc'
                data-dim={hover !== null && hover !== item.id}
                style={{ stroke: item.color, strokeDasharray: `${Math.max(part - 2, 0)} ${length}`, strokeDashoffset: -offset }}
                onMouseEnter={() => setHover(item.id)}
                onMouseLeave={() => setHover(null)}
              />
            );
            offset += part;
            return node;
          })}
        </svg>
        <div className='ez-gauge-center'>
          <small>{focus ? focus.name : monthlyBudget ? 'Bütçeden kullanılan' : 'Seçili kategoriler'}</small>
          <strong>{formatCurrency(focus ? focus.total : sum, symbol)}</strong>
          {monthlyBudget ? <span>{pct(((focus ? focus.total : sum) / monthlyBudget) * 100)} / {compact(monthlyBudget, symbol)}</span> : null}
        </div>
      </div>
      <div className='ez-chips'>
        {slices.map((item) => (
          <button
            key={item.id}
            type='button'
            aria-pressed={!off.has(item.id)}
            onClick={() => {
              const next = new Set(off);
              if (next.has(item.id)) next.delete(item.id);
              else next.add(item.id);
              setOff(next);
            }}
            onMouseEnter={() => setHover(item.id)}
            onMouseLeave={() => setHover(null)}
          >
            <i style={{ background: item.color }} /> {item.name}
          </button>
        ))}
      </div>
    </>
  );
};

/* ---------- 18 Scrub area chart ---------- */
export const easyCards = (
  { expenses, days, categories, comparison, monthlyBudget, daysInMonth, symbol }: EasyLabProps,
): LabCard[] => {
  const allowance = monthlyBudget ? monthlyBudget / daysInMonth : null;
  return (
    [
      <Card index={10} title='Ayın hikâyesi' source='EasyUI · Story Card' idea='Instagram hikâyesi gibi otomatik ilerleyen özet. Ay sonunda “Wrapped” tarzı paylaşılabilir kart olabilir.'>
        <Story expenses={expenses} days={days} categories={categories} monthlyBudget={monthlyBudget} symbol={symbol} />
      </Card>,
      <Card index={16} title='Yarım halka' source='EasyUI · Donut Chart (gauge)' idea='Bütçe göstergesi: halka kategorilerden oluşur, alttaki çiplerle kategori açılıp kapanır.'>
        <HalfRing categories={categories} monthlyBudget={monthlyBudget} symbol={symbol} />
      </Card>,
    ]
  );
};
