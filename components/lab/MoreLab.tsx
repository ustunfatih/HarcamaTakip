import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Command, Folder, Search, Sparkles } from 'lucide-react';
import type { ComparisonDataPoint } from '../../types';
import type { PersonKey } from '../../utils/people';
import { formatCurrency } from '../../utils';
import { dailyTotals, useLabHistory } from './useLabHistory';
import { Card, type LabCard, compact, dayLabel, weekdayIndex, type DayTotal, type Expense } from './ChartLab';
import './more-lab.css';

/*
 * Third round of lab ideas: the EasyUI components skipped in the
 * first pass, the Mebius charts skipped in the first pass, and a few ideas of
 * our own. Plain React + CSS + SVG, theme tokens only, read-only data.
 */

interface CategoryTotal {
  id: string;
  name: string;
  total: number;
  color: string;
}

interface MoreLabProps {
  expenses: Expense[];
  days: DayTotal[];
  categories: CategoryTotal[];
  previousByCategory: Record<string, number>;
  comparison: ComparisonDataPoint[];
  monthlyBudget: number | null;
  daysInMonth: number;
  symbol: string;
}

const PEOPLE: { key: PersonKey; name: string; emoji: string; color: string }[] = [
  { key: 'orange', name: 'Barış', emoji: '👨🏼', color: '#F08A24' },
  { key: 'purple', name: 'Şengül', emoji: '👸', color: '#8E4FD6' },
  { key: 'fatih', name: 'Fatih', emoji: '👨🏻', color: '#2E7DE0' },
  { key: 'none', name: 'Ortak', emoji: '🏠', color: '#7A8194' },
];

const pct = (value: number) => `%${Math.round(value)}`;
const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0);
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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
      category: list[0].categoryName,
      color: list[0].color,
    }))
    .sort((a, b) => b.total - a.total);

/* ============ EasyUI ============ */

/* 25 Avatar stack */
export const PeopleStack: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const [active, setActive] = useState<PersonKey | null>(null);
  const totals = PEOPLE.map((person) => ({
    ...person,
    total: sum(expenses.filter((item) => item.person === person.key).map((item) => item.amount)),
  })).filter((person) => person.total > 0);
  const all = sum(totals.map((person) => person.total)) || 1;
  const focus = totals.find((person) => person.key === active);
  return (
    <>
      <div className='mx-avatars' onMouseLeave={() => setActive(null)}>
        {totals.map((person, i) => (
          <button
            key={person.key}
            type='button'
            className='mx-avatar'
            data-active={active === person.key}
            style={{ '--ring': person.color, zIndex: active === person.key ? 10 : totals.length - i } as React.CSSProperties}
            onMouseEnter={() => setActive(person.key)}
            onFocus={() => setActive(person.key)}
            onClick={() => setActive(person.key)}
            onBlur={() => setActive(null)}
            aria-label={`${person.name}: ${formatCurrency(person.total, symbol)}`}
          >
            {person.emoji}
          </button>
        ))}
      </div>
      <div className='mx-avatar-info' key={focus?.key ?? 'all'}>
        <small>{focus ? focus.name : 'Aile toplamı'}</small>
        <strong>{formatCurrency(focus ? focus.total : all, symbol)}</strong>
        <span>{focus ? `Ailenin ${pct((focus.total / all) * 100)} kadarı` : `${totals.length} kişi`}</span>
      </div>
      <div className='mx-share-bar'>
        {totals.map((person) => (
          <i key={person.key} style={{ flexGrow: person.total, background: person.color, opacity: !active || active === person.key ? 1 : 0.25 }} />
        ))}
      </div>
    </>
  );
};

/* 26 Spotlight search */
const SpotlightSearch: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    const over = q.match(/^[>₺]?\s*(\d+)\s*(?:üstü|\+)?$/);
    const list = !q
      ? [...expenses].sort((a, b) => b.date.localeCompare(a.date))
      : over
      ? expenses.filter((item) => item.amount >= Number(over[1])).sort((a, b) => b.amount - a.amount)
      : expenses.filter((item) =>
        `${item.payee} ${item.categoryName} ${item.account}`.toLocaleLowerCase('tr-TR').includes(q)
      );
    return list.slice(0, 6);
  }, [expenses, query]);
  const highlight = (text: string) => {
    const q = query.trim();
    const at = q ? text.toLocaleLowerCase('tr-TR').indexOf(q.toLocaleLowerCase('tr-TR')) : -1;
    if (at < 0) return text;
    return <>{text.slice(0, at)}<mark>{text.slice(at, at + q.length)}</mark>{text.slice(at + q.length)}</>;
  };
  return (
    <div className='mx-spot'>
      <label className='mx-spot-input'>
        <Search size={16} />
        <input
          value={query}
          placeholder='Ara: migros, market, 500…'
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') setIndex(Math.min(index + 1, results.length - 1));
            if (event.key === 'ArrowUp') setIndex(Math.max(index - 1, 0));
          }}
        />
        <kbd><Command size={11} />K</kbd>
      </label>
      <ul className='mx-spot-list' role='listbox'>
        {results.map((item, i) => (
          <li key={`${item.date}-${item.payee}-${i}`} role='option' aria-selected={i === index} onMouseEnter={() => setIndex(i)}>
            <i style={{ background: item.color }} />
            <span>
              <b>{highlight(item.payee)}</b>
              <small>{highlight(item.categoryName)} · {dayLabel(item.date)}</small>
            </span>
            <em>{formatCurrency(item.amount, symbol)}</em>
          </li>
        ))}
        {!results.length ? <li className='mx-spot-empty'>Sonuç yok</li> : null}
      </ul>
    </div>
  );
};

/* 27 Selection basket */
const SmartCompare: React.FC<{ categories: CategoryTotal[]; previous: Record<string, number>; symbol: string }> = ({ categories, previous, symbol }) => {
  const [onlyDiff, setOnlyDiff] = useState(true);
  const rows = categories.map((item) => {
    const prev = previous[item.id] ?? 0;
    const delta = prev ? ((item.total - prev) / prev) * 100 : null;
    return { ...item, prev, delta };
  });
  const shown = onlyDiff ? rows.filter((row) => row.delta === null || Math.abs(row.delta) >= 15) : rows;
  const hasPrev = rows.some((row) => row.prev > 0);
  if (!hasPrev) return <p className='lab-empty'>Önceki dönem kategori verisi yok.</p>;
  return (
    <>
      <label className='mx-switch'>
        <input type='checkbox' checked={onlyDiff} onChange={() => setOnlyDiff(!onlyDiff)} />
        <span />
        Sadece %15'ten fazla değişenler
      </label>
      <div className='mx-compare'>
        <div className='mx-compare-head'><span /><small>Önceki</small><small>Bu dönem</small><small>Fark</small></div>
        {shown.map((row) => (
          <div key={row.id} className='mx-compare-row'>
            <span><i style={{ background: row.color }} />{row.name}</span>
            <small>{compact(row.prev, symbol)}</small>
            <b>{compact(row.total, symbol)}</b>
            <em data-up={(row.delta ?? 0) > 0}>{row.delta === null ? 'yeni' : `${row.delta > 0 ? '+' : '−'}${pct(Math.abs(row.delta)).slice(1)}%`}</em>
          </div>
        ))}
        {!shown.length ? <p className='lab-hint'>Belirgin değişen kategori yok.</p> : null}
      </div>
    </>
  );
};

const PersonRace: React.FC<{ expenses: Expense[]; days: DayTotal[]; symbol: string }> = ({ expenses, days, symbol }) => {
  const [frame, setFrame] = useState(days.length);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return undefined;
    if (frame >= days.length) {
      setPlaying(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setFrame(frame + 1), 160);
    return () => window.clearTimeout(timer);
  }, [playing, frame, days.length]);
  const until = days[Math.max(frame - 1, 0)]?.date ?? '';
  const rows = PEOPLE.map((person) => ({
    ...person,
    total: sum(expenses.filter((item) => item.person === person.key && item.date <= until).map((item) => item.amount)),
  })).filter((row) => row.total > 0 || frame < days.length).sort((a, b) => b.total - a.total);
  const max = Math.max(...rows.map((row) => row.total), 1);
  return (
    <>
      <div className='mx-race'>
        {rows.map((row, rank) => (
          <div key={row.key} className='mx-race-row' style={{ transform: `translateY(${rank * 44}px)` }}>
            <span className='mx-race-name'>{row.emoji} {row.name}</span>
            <span className='mx-race-bar' style={{ width: `${(row.total / max) * 100}%`, background: row.color }} />
            <b>{compact(row.total, symbol)}</b>
          </div>
        ))}
      </div>
      <div className='ez-row-actions'>
        <span className='lab-hint'>{until ? dayLabel(until, { day: 'numeric', month: 'long' }) : ''}</span>
        <button type='button' className='ez-link' onClick={() => { setFrame(1); setPlaying(true); }}>▶ Yarışı oynat</button>
      </div>
    </>
  );
};

/* 45 Forecast cone */
const ForecastCone: React.FC<{ days: DayTotal[]; daysInMonth: number; monthlyBudget: number | null; symbol: string }> = ({ days, daysInMonth, monthlyBudget, symbol }) => {
  const totals = days.map((day) => day.total);
  const mean = sum(totals) / Math.max(totals.length, 1);
  const sd = Math.sqrt(sum(totals.map((value) => (value - mean) ** 2)) / Math.max(totals.length - 1, 1));
  let run = 0;
  const actual = totals.map((value) => (run += value));
  const spent = run;
  const remaining = daysInMonth - days.length;
  const end = spent + mean * remaining;
  const band = (k: number) => Math.sqrt(k) * sd * 1.28;
  const max = Math.max(end + band(remaining), monthlyBudget ?? 0, 1) * 1.05;
  const x = (i: number) => (i / Math.max(daysInMonth - 1, 1)) * 300;
  const y = (value: number) => 150 - (value / max) * 145;
  const last = days.length - 1;
  const future = Array.from({ length: remaining + 1 }, (_, k) => ({ i: last + k, mid: spent + mean * k, lo: spent + mean * k - band(k), hi: spent + mean * k + band(k) }));
  const cone = `M${future.map((p) => `${x(p.i)},${y(p.hi)}`).join(' L')} L${[...future].reverse().map((p) => `${x(p.i)},${y(Math.max(p.lo, spent))}`).join(' L')} Z`;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>Ay sonu tahmini</small>
          <strong className='lab-hero'>{formatCurrency(end, symbol)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>%80 aralık</small>
          <strong>{compact(Math.max(end - band(remaining), spent), symbol)} – {compact(end + band(remaining), symbol)}</strong>
        </div>
      </div>
      <svg className='mx-cone' viewBox='0 0 300 154' preserveAspectRatio='none' role='img' aria-label='Ay sonu tahmin konisi'>
        {monthlyBudget ? <line x1='0' x2='300' y1={y(monthlyBudget)} y2={y(monthlyBudget)} className='mx-cone-budget' /> : null}
        <path d={cone} className='mx-cone-band' />
        <polyline points={future.map((p) => `${x(p.i)},${y(p.mid)}`).join(' ')} className='mx-cone-mid' />
        <polyline points={actual.map((value, i) => `${x(i)},${y(value)}`).join(' ')} className='mx-cone-actual' />
      </svg>
      {monthlyBudget ? <p className='lab-hint'>Kesikli yatay çizgi aylık bütçe. Koni daraldıkça tahmin kesinleşir.</p> : null}
    </>
  );
};

const Bubbles: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const stats = useMemo(() => payeeStats(expenses).slice(0, 16), [expenses]);
  const [focus, setFocus] = useState<string | null>(null);
  const W = 300;
  const H = 220;
  const nodes = useMemo(() => {
    const max = Math.max(...stats.map((item) => item.total), 1);
    const list = stats.map((item, i) => ({ ...item, r: 10 + Math.sqrt(item.total / max) * 34, x: W / 2 + Math.cos(i * 2.4) * i * 6, y: H / 2 + Math.sin(i * 2.4) * i * 5 }));
    for (let step = 0; step < 220; step += 1) {
      list.forEach((a) => {
        a.x += (W / 2 - a.x) * 0.02;
        a.y += (H / 2 - a.y) * 0.02;
      });
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const a = list[i];
          const b = list[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const overlap = a.r + b.r + 2 - d;
          if (overlap > 0) {
            const push = overlap / 2;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
          }
        }
      }
      list.forEach((a) => {
        a.x = Math.max(a.r, Math.min(W - a.r, a.x));
        a.y = Math.max(a.r, Math.min(H - a.r, a.y));
      });
    }
    return list;
  }, [stats]);
  const f = nodes.find((node) => node.name === focus);
  return (
    <>
      <svg className='mx-bubbles' viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setFocus(null)}>
        {nodes.map((node, i) => (
          <g key={node.name} className='mx-bubble' style={{ animationDelay: `${i * 40}ms` }} onMouseEnter={() => setFocus(node.name)} onClick={() => setFocus(node.name)}>
            <circle cx={node.x} cy={node.y} r={node.r} fill={node.color} opacity={focus && focus !== node.name ? 0.3 : 0.88} />
            {node.r > 20 ? <text x={node.x} y={node.y} textAnchor='middle' dominantBaseline='middle'>{node.name.slice(0, Math.floor(node.r / 4.5))}</text> : null}
          </g>
        ))}
      </svg>
      <p className='mx-cal-foot'>{f ? `${f.name} · ${formatCurrency(f.total, symbol)} · ${f.count} kez` : 'Baloncuk büyüklüğü = tutar, renk = kategori.'}</p>
    </>
  );
};

/* 48 Week clock */
/* 49 Treemap */
const squarify = (items: { key: string; value: number }[], x: number, y: number, w: number, h: number): { key: string; x: number; y: number; w: number; h: number }[] => {
  if (!items.length) return [];
  if (items.length === 1) return [{ key: items[0].key, x, y, w, h }];
  const total = sum(items.map((item) => item.value));
  let acc = 0;
  let split = 0;
  while (split < items.length - 1 && acc + items[split].value < total / 2) acc += items[split++].value;
  if (split === 0) acc = items[split++].value;
  const share = acc / total;
  return w >= h
    ? [...squarify(items.slice(0, split), x, y, w * share, h), ...squarify(items.slice(split), x + w * share, y, w * (1 - share), h)]
    : [...squarify(items.slice(0, split), x, y, w, h * share), ...squarify(items.slice(split), x, y + h * share, w, h * (1 - share))];
};

const Treemap: React.FC<{ expenses: Expense[]; categories: CategoryTotal[]; symbol: string }> = ({ expenses, categories, symbol }) => {
  const [zoom, setZoom] = useState<string | null>(null);
  const zoomed = categories.find((item) => item.id === zoom);
  const items = zoomed
    ? payeeStats(expenses.filter((item) => item.categoryId === zoom)).slice(0, 10).map((item) => ({ key: item.name, value: item.total, color: zoomed.color }))
    : categories.slice(0, 8).map((item) => ({ key: item.id, value: item.total, color: item.color, label: item.name }));
  const rects = squarify(items, 0, 0, 100, 100);
  return (
    <>
      <div className='mx-tree-head'>
        <button type='button' className='ez-link' disabled={!zoom} onClick={() => setZoom(null)}>Tümü</button>
        {zoomed ? <span>› {zoomed.name}</span> : null}
      </div>
      <div className='mx-tree' key={zoom ?? 'root'}>
        {rects.map((rect) => {
          const item = items.find((entry) => entry.key === rect.key)!;
          const label = 'label' in item ? (item as { label: string }).label : item.key;
          return (
            <button
              key={rect.key}
              type='button'
              style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.w}%`, height: `${rect.h}%`, '--c': item.color } as React.CSSProperties}
              onClick={() => !zoom && setZoom(rect.key)}
              aria-label={`${label}: ${formatCurrency(item.value, symbol)}`}
            >
              {rect.w > 14 && rect.h > 12 ? <><b>{label}</b><small>{compact(item.value, symbol)}</small></> : null}
            </button>
          );
        })}
      </div>
      <p className='lab-hint'>{zoom ? 'Kategorinin içindeki satıcılar.' : 'Bir kategoriye dokun, içine yakınlaş.'}</p>
    </>
  );
};

export const moreCards = (
  { expenses, days, categories, previousByCategory, monthlyBudget, daysInMonth, symbol }: MoreLabProps,
): LabCard[] => (
  [
    <Card index={26} title='Spot arama' source='EasyUI · Spotlight Search / Command Menu' idea='⌘K ile tüm işlemlerde anlık arama. Sadece sayı yazınca o tutarın üstündeki işlemleri gösterir.'>
      <SpotlightSearch expenses={expenses} symbol={symbol} />
    </Card>,
    <Card index={33} title='Akıllı karşılaştırma' source='EasyUI · Smart Comparison' idea='Önceki dönemle kategori kategori; anahtar açıkken sadece belirgin değişenler.'>
      <SmartCompare categories={categories} previous={previousByCategory} symbol={symbol} />
    </Card>,
    <Card index={44} title='Aile yarışı' source='Kendi fikrim' idea='Ay boyunca kim ne kadar harcadı, gün gün yarış olarak oynatılır.'>
      <PersonRace expenses={expenses} days={days} symbol={symbol} />
    </Card>,
    <Card index={45} title='Tahmin konisi' source='Kendi fikrim' idea='Ay sonu tahmini tek sayı yerine genişleyen bir aralık; günlük dalgalanmadan hesaplanır.'>
      <ForecastCone days={days} daysInMonth={daysInMonth} monthlyBudget={monthlyBudget} symbol={symbol} />
    </Card>,
    <Card index={47} title='Satıcı baloncukları' source='Kendi fikrim' idea='Her satıcı bir baloncuk; birbirini iterek yerleşir.'>
      <Bubbles expenses={expenses} symbol={symbol} />
    </Card>,
    <Card index={49} title='Ağaç haritası' source='Kendi fikrim' idea='Kategoriler alan olarak; dokununca kategorinin içindeki satıcılara yakınlaşır.'>
      <Treemap expenses={expenses} categories={categories} symbol={symbol} />
    </Card>,
  ]
);
