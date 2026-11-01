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
const PeopleStack: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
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
            onClick={() => setActive(active === person.key ? null : person.key)}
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
/* 28 Folder cards */
const FolderCards: React.FC<{ expenses: Expense[]; categories: CategoryTotal[]; symbol: string }> = ({ expenses, categories, symbol }) => {
  const [open, setOpen] = useState<string | null>(null);
  const top = categories.slice(0, 4);
  const items = open ? expenses.filter((item) => item.categoryId === open).sort((a, b) => b.amount - a.amount).slice(0, 4) : [];
  return (
    <div className='mx-folders'>
      {top.map((category) => (
        <button
          key={category.id}
          type='button'
          className='mx-folder'
          data-open={open === category.id}
          onClick={() => setOpen(open === category.id ? null : category.id)}
          style={{ '--tint': category.color } as React.CSSProperties}
        >
          <span className='mx-folder-back' />
          <span className='mx-folder-papers'>
            {(open === category.id ? items : [0, 1, 2]).map((item, i) => (
              <span key={i} className='mx-paper' style={{ '--n': i } as React.CSSProperties}>
                {typeof item === 'object' ? <><b>{item.payee}</b><em>{compact(item.amount, symbol)}</em></> : null}
              </span>
            ))}
          </span>
          <span className='mx-folder-front'>
            <Folder size={14} />
            <b>{category.name}</b>
            <small>{compact(category.total, symbol)}</small>
          </span>
        </button>
      ))}
    </div>
  );
};

/* 29 Month timeline */
const MonthTimeline: React.FC<{ expenses: Expense[]; days: DayTotal[]; monthlyBudget: number | null; symbol: string }> = (
  { expenses, days, monthlyBudget, symbol },
) => {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const events = useMemo(() => {
    const list: { date: string; title: string; text: string; tone: 'pos' | 'neg' | 'accent' }[] = [];
    let running = 0;
    let half = false;
    let full = false;
    days.forEach((day) => {
      running += day.total;
      if (monthlyBudget && !half && running >= monthlyBudget / 2) {
        half = true;
        list.push({ date: day.date, title: 'Bütçenin yarısı', text: `${formatCurrency(running, symbol)} ile yarı yolu geçtin.`, tone: 'accent' });
      }
      if (monthlyBudget && !full && running >= monthlyBudget) {
        full = true;
        list.push({ date: day.date, title: 'Bütçe doldu', text: 'Aylık limit bu gün aşıldı.', tone: 'neg' });
      }
    });
    const biggest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
    if (biggest) list.push({ date: biggest.date, title: 'En büyük fiş', text: `${biggest.payee} · ${formatCurrency(biggest.amount, symbol)}`, tone: 'neg' });
    const zero = days.find((day) => day.total === 0);
    if (zero) list.push({ date: zero.date, title: 'İlk harcamasız gün', text: 'Cüzdan dinlendi.', tone: 'pos' });
    const firstNew = [...groupBy(expenses, (item) => item.payee).entries()].filter(([, l]) => l.length === 1).map(([, l]) => l[0]).sort((a, b) => b.amount - a.amount)[0];
    if (firstNew) list.push({ date: firstNew.date, title: 'Yeni yer', text: `${firstNew.payee}'e ilk kez gittin.`, tone: 'accent' });
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [expenses, days, monthlyBudget, symbol]);
  const progress = days.length && days[days.length - 1] ? 100 : 0;
  return (
    <ol className='mx-timeline' style={{ '--progress': `${progress}%` } as React.CSSProperties}>
      {events.map((event, i) => (
        <li key={i} data-tone={event.tone} data-open={openAt === i}>
          <button type='button' onClick={() => setOpenAt(openAt === i ? null : i)}>
            <span className='mx-node' />
            <span className='mx-tl-date'>{dayLabel(event.date)}</span>
            <b>{event.title}</b>
          </button>
          <p>{event.text}</p>
        </li>
      ))}
    </ol>
  );
};

/* 30 Circular orbit */
const CategoryOrbit: React.FC<{ categories: CategoryTotal[]; symbol: string }> = ({ categories, symbol }) => {
  const [paused, setPaused] = useState(false);
  const [focus, setFocus] = useState<CategoryTotal | null>(null);
  const list = categories.slice(0, 7);
  const max = Math.max(...list.map((item) => item.total), 1);
  const total = sum(categories.map((item) => item.total));
  return (
    <div className='mx-orbit' data-paused={paused || reduced()} onMouseEnter={() => setPaused(true)} onMouseLeave={() => { setPaused(false); setFocus(null); }}>
      <div className='mx-orbit-ring' />
      <div className='mx-orbit-spin'>
        {list.map((item, i) => {
          const size = 26 + (item.total / max) * 34;
          return (
            <button
              key={item.id}
              type='button'
              className='mx-planet'
              style={{ '--a': `${(i / list.length) * 360}deg`, '--size': `${size}px`, background: item.color } as React.CSSProperties}
              onMouseEnter={() => setFocus(item)}
              onClick={() => setFocus(item)}
              aria-label={`${item.name}: ${formatCurrency(item.total, symbol)}`}
            >
              <span>{item.name.slice(0, 2)}</span>
            </button>
          );
        })}
      </div>
      <div className='mx-orbit-core'>
        <small>{focus ? focus.name : 'Toplam'}</small>
        <strong>{compact(focus ? focus.total : total, symbol)}</strong>
      </div>
    </div>
  );
};

/* 31 Depth corridor */
const WeekCorridor: React.FC<{ days: DayTotal[]; symbol: string }> = ({ days, symbol }) => {
  const weeks = useMemo(() => {
    const list: { start: string; total: number; days: DayTotal[] }[] = [];
    days.forEach((day, i) => {
      if (i % 7 === 0) list.push({ start: day.date, total: 0, days: [] });
      list[list.length - 1].total += day.total;
      list[list.length - 1].days.push(day);
    });
    return list.reverse();
  }, [days]);
  const [front, setFront] = useState(0);
  return (
    <div className='mx-corridor' onWheel={(event) => setFront(Math.max(0, Math.min(weeks.length - 1, front + Math.sign(event.deltaY))))}>
      {weeks.map((week, i) => {
        const depth = i - front;
        if (depth < 0 || depth > 3) return null;
        const max = Math.max(...week.days.map((day) => day.total), 1);
        return (
          <button
            key={week.start}
            type='button'
            className='mx-layer'
            style={{ '--d': depth, zIndex: 10 - depth } as React.CSSProperties}
            onClick={() => setFront(depth === 0 ? Math.min(front + 1, weeks.length - 1) : i)}
          >
            <span className='mx-layer-head'>
              <b>{dayLabel(week.start)} haftası</b>
              <em>{formatCurrency(week.total, symbol)}</em>
            </span>
            <span className='mx-layer-bars'>
              {week.days.map((day) => <i key={day.date} style={{ height: `${Math.max((day.total / max) * 100, 4)}%` }} />)}
            </span>
          </button>
        );
      })}
      <div className='mx-corridor-nav'>
        <button type='button' disabled={front === 0} onClick={() => setFront(front - 1)}>Yeni</button>
        <span>{front + 1} / {weeks.length}</span>
        <button type='button' disabled={front >= weeks.length - 1} onClick={() => setFront(front + 1)}>Eski</button>
      </div>
    </div>
  );
};

/* 32 Peek card */
/* 33 Smart comparison */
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

/* 34 Thinking orb */
const ThinkingOrb: React.FC = () => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [step, setStep] = useState(0);
  const steps = ['İşlemler okunuyor', 'Kategoriler karşılaştırılıyor', 'Alışkanlıklar aranıyor', 'Özet yazılıyor'];
  useEffect(() => {
    const timer = window.setInterval(() => setStep((value) => (value + 1) % steps.length), 1800);
    return () => window.clearInterval(timer);
  }, [steps.length]);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 180 * dpr;
    canvas.height = 180 * dpr;
    ctx.scale(dpr, dpr);
    const points = Array.from({ length: 260 }, (_, i) => {
      const y = 1 - (i / 259) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = i * 2.39996;
      return { x: Math.cos(t) * r, y, z: Math.sin(t) * r };
    });
    const ink = getComputedStyle(canvas).color;
    let frame = 0;
    let raf = 0;
    const draw = () => {
      frame += 1;
      const a = frame * 0.012;
      const wobble = 1 + Math.sin(frame * 0.04) * 0.06;
      ctx.clearRect(0, 0, 180, 180);
      points.forEach((p, i) => {
        const x = p.x * Math.cos(a) - p.z * Math.sin(a);
        const z = p.x * Math.sin(a) + p.z * Math.cos(a);
        const swirl = 1 + Math.sin(p.y * 4 + frame * 0.05 + i * 0.01) * 0.08;
        const s = 62 * wobble * swirl;
        ctx.globalAlpha = 0.15 + ((z + 1) / 2) * 0.85;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(90 + x * s, 90 + p.y * s, 0.8 + (z + 1) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!reduced()) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className='mx-orb'>
      <canvas ref={ref} style={{ width: 180, height: 180 }} aria-hidden='true' />
      <p key={step}><Sparkles size={14} /> {steps[step]}…</p>
    </div>
  );
};

/* 35 Pull to refresh */
/* 36 Undo toast */
/* 37 Gliding calendar */
const GlideCalendar: React.FC<{ days: DayTotal[]; symbol: string }> = ({ days, symbol }) => {
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const lead = days.length ? weekdayIndex(days[0].date) : 0;
  const end = to ?? (from ? hover : null);
  const [a, b] = from && end ? [from, end].sort() : [from, from];
  const inRange = (date: string) => Boolean(a && b && date >= a && date <= b);
  const total = sum(days.filter((day) => inRange(day.date)).map((day) => day.total));
  return (
    <>
      <div className='mx-cal'>
        {['P', 'S', 'Ç', 'P', 'C', 'C', 'P'].map((label, i) => <small key={i}>{label}</small>)}
        {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
        {days.map((day) => (
          <button
            key={day.date}
            type='button'
            data-range={inRange(day.date)}
            data-edge={day.date === a || day.date === b}
            onMouseEnter={() => setHover(day.date)}
            onClick={() => {
              if (!from || to) {
                setFrom(day.date);
                setTo(null);
              } else setTo(day.date);
            }}
          >
            {Number(day.date.slice(8))}
          </button>
        ))}
      </div>
      <p className='mx-cal-foot'>
        <Calendar size={14} />
        {a && b ? `${dayLabel(a)} – ${dayLabel(b)} · ${formatCurrency(total, symbol)}` : 'Bir başlangıç, bir bitiş günü seç.'}
      </p>
    </>
  );
};

/* 38 Animated tabs + rolling badge */
/* ============ Mebius ============ */

/* 39 Sankey */
const Sankey: React.FC<{ expenses: Expense[]; categories: CategoryTotal[]; symbol: string }> = ({ expenses, categories, symbol }) => {
  const [hover, setHover] = useState<string | null>(null);
  const accounts = [...groupBy(expenses, (item) => item.account).entries()]
    .map(([name, list]) => ({ name, total: sum(list.map((item) => item.amount)) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 4);
  const cats = categories.slice(0, 5);
  const total = sum(accounts.map((item) => item.total)) || 1;
  const H = 220;
  const gap = 6;
  const layout = (list: { name: string; total: number }[]) => {
    const scale = (H - gap * (list.length - 1)) / (sum(list.map((item) => item.total)) || 1);
    let y = 0;
    return list.map((item) => {
      const h = item.total * scale;
      const node = { ...item, y, h };
      y += h + gap;
      return node;
    });
  };
  const left = layout(accounts);
  const right = layout(cats.map((item) => ({ name: item.name, total: item.total })));
  const flows: { from: string; to: string; value: number; color: string }[] = [];
  accounts.forEach((account) => cats.forEach((cat) => {
    const value = sum(expenses.filter((item) => item.account === account.name && item.categoryId === cat.id).map((item) => item.amount));
    if (value > 0) flows.push({ from: account.name, to: cat.name, value, color: cat.color });
  }));
  const leftUsed = new Map<string, number>();
  const rightUsed = new Map<string, number>();
  const lScale = (H - gap * (left.length - 1)) / total;
  const rScale = (H - gap * (right.length - 1)) / (sum(cats.map((item) => item.total)) || 1);
  return (
    <svg className='mx-sankey' viewBox={`0 0 320 ${H}`} role='img' aria-label='Hesaplardan kategorilere para akışı'>
      {flows.map((flow) => {
        const l = left.find((node) => node.name === flow.from)!;
        const r = right.find((node) => node.name === flow.to)!;
        const lh = flow.value * lScale;
        const rh = flow.value * rScale;
        const ly = l.y + (leftUsed.get(flow.from) || 0);
        const ry = r.y + (rightUsed.get(flow.to) || 0);
        leftUsed.set(flow.from, (leftUsed.get(flow.from) || 0) + lh);
        rightUsed.set(flow.to, (rightUsed.get(flow.to) || 0) + rh);
        const dim = hover && hover !== flow.from && hover !== flow.to;
        return (
          <path
            key={`${flow.from}-${flow.to}`}
            d={`M100,${ly} C160,${ly} 160,${ry} 220,${ry} L220,${ry + rh} C160,${ry + rh} 160,${ly + lh} 100,${ly + lh} Z`}
            fill={flow.color}
            opacity={dim ? 0.08 : 0.38}
          >
            <title>{`${flow.from} → ${flow.to}: ${formatCurrency(flow.value, symbol)}`}</title>
          </path>
        );
      })}
      {left.map((node) => (
        <g key={node.name} onMouseEnter={() => setHover(node.name)} onMouseLeave={() => setHover(null)}>
          <rect x='92' y={node.y} width='8' height={Math.max(node.h, 2)} rx='3' className='mx-sankey-node' />
          <text x='86' y={node.y + node.h / 2} textAnchor='end' dominantBaseline='middle'>{node.name.slice(0, 13)}</text>
        </g>
      ))}
      {right.map((node, i) => (
        <g key={node.name} onMouseEnter={() => setHover(node.name)} onMouseLeave={() => setHover(null)}>
          <rect x='220' y={node.y} width='8' height={Math.max(node.h, 2)} rx='3' fill={cats[i].color} />
          <text x='234' y={node.y + node.h / 2} dominantBaseline='middle'>{node.name.slice(0, 12)}</text>
        </g>
      ))}
    </svg>
  );
};

/* 40 Glass cylinders */
/* 41 Daily range candles */
/* 42 Hex heatmap */
const HexMap: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const stats = useMemo(() => payeeStats(expenses).slice(0, 37), [expenses]);
  const [focus, setFocus] = useState<number | null>(null);
  const max = Math.max(...stats.map((item) => item.total), 1);
  const order = [...stats.keys()];
  const cols = 7;
  return (
    <>
      <div className='mx-hex' onMouseLeave={() => setFocus(null)}>
        {order.map((i) => {
          const item = stats[i];
          const row = Math.floor(i / cols);
          return (
            <button
              key={item.name}
              type='button'
              style={{ '--c': item.color, '--o': 0.25 + (item.total / max) * 0.75, gridColumn: `${(i % cols) * 2 + (row % 2) + 1} / span 2`, gridRow: `${row + 1}` } as React.CSSProperties}
              data-focus={focus === i}
              onMouseEnter={() => setFocus(i)}
              onClick={() => setFocus(i)}
              aria-label={`${item.name}: ${formatCurrency(item.total, symbol)}`}
            />
          );
        })}
      </div>
      <p className='mx-cal-foot'>{focus !== null ? `${stats[focus].name} · ${formatCurrency(stats[focus].total, symbol)} · ${stats[focus].count} kez` : 'Her petek bir satıcı; renk kategori, koyuluk tutar.'}</p>
    </>
  );
};

/* 43 Savings goal */
const SavingsGoal: React.FC<{ days: DayTotal[]; monthlyBudget: number | null; daysInMonth: number; symbol: string }> = ({ days, monthlyBudget, daysInMonth, symbol }) => {
  const [goal, setGoal] = useState(20000);
  const spent = sum(days.map((day) => day.total));
  const budget = monthlyBudget ?? spent * (daysInMonth / Math.max(days.length, 1)) * 1.1;
  const projected = spent * (daysInMonth / Math.max(days.length, 1));
  const saved = Math.max(budget - projected, 0);
  const share = Math.min((saved / goal) * 100, 100);
  const months = saved > 0 ? Math.ceil(goal / saved) : null;
  const segments = 24;
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>🏖️ Tatil hedefi</small>
          <strong className='lab-hero'>{pct(share)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>Hedef</small>
          <strong>{formatCurrency(goal, symbol)}</strong>
        </div>
      </div>
      <div className='mx-goal'>
        {Array.from({ length: segments }, (_, i) => <i key={i} data-on={i < Math.round((share / 100) * segments)} style={{ transitionDelay: `${i * 25}ms` }} />)}
      </div>
      <input className='mx-range' type='range' min={5000} max={100000} step={5000} value={goal} onChange={(event) => setGoal(Number(event.target.value))} aria-label='Hedef tutarı' />
      <div className='mx-goal-foot'>
        <div><small>Bu ay artacak</small><b>{formatCurrency(saved, symbol)}</b></div>
        <div><small>Hedefe</small><b>{months ? `${months} ay` : '—'}</b></div>
      </div>
    </>
  );
};

/* ============ Own ideas ============ */

/* 44 Person race */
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

/* 46 No-spend streak */
const Streaks: React.FC<{ expenses: Expense[]; days: DayTotal[]; categories: CategoryTotal[] }> = ({ expenses, days, categories }) => {
  // The current streak comes from the selected range; the record looks at all time once it has loaded.
  const history = useLabHistory<HTMLDivElement>();
  const end = days[days.length - 1]?.date ?? '';
  const allDays = useMemo(
    () => (history.status === 'ready' && end ? dailyTotals(history.expenses.filter((item) => item.date <= end), end) : null),
    [history.status, history.expenses, end],
  );
  const streakFor = (list: DayTotal[], predicate: (date: string) => boolean) => {
    let current = 0;
    let best = 0;
    list.forEach((day) => {
      if (predicate(day.date)) {
        current += 1;
        best = Math.max(best, current);
      } else current = 0;
    });
    return { current, best };
  };
  const dates = groupBy(expenses, (item) => item.date);
  const allDates = useMemo(() => (allDays ? groupBy(history.expenses, (item) => item.date) : null), [allDays, history.expenses]);
  const row = (label: string, emoji: string, free: (list: Expense[] | undefined) => boolean) => {
    const now = streakFor(days, (date) => free(dates.get(date)));
    const record = allDays && allDates ? streakFor(allDays, (date) => free(allDates.get(date))).best : now.best;
    return { label, emoji, current: now.current, best: Math.max(record, now.best) };
  };
  const rows = [
    row('Harcamasız gün', '💸', (list) => !list),
    ...categories.slice(0, 3).map((category) =>
      row(`${category.name}sız gün`, '🎯', (list) => !(list || []).some((item) => item.categoryId === category.id))),
  ];
  return (
    <div className='mx-streaks' ref={history.ref}>
      {rows.map((row) => (
        <div key={row.label} className='mx-streak' data-hot={row.current >= 2}>
          <span className='mx-flame'>{row.current >= 2 ? '🔥' : row.emoji}</span>
          <div>
            <b>{row.current} gün</b>
            <small>{row.label} serisi</small>
          </div>
          <em>Rekor {row.best}</em>
        </div>
      ))}
    </div>
  );
};

/* 47 Payee bubbles (tiny physics) */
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

/* 50 Spending weather */
const Weather: React.FC<{ expenses: Expense[]; days: DayTotal[]; monthlyBudget: number | null; daysInMonth: number; symbol: string }> = ({ expenses, days, monthlyBudget, daysInMonth, symbol }) => {
  const today = days[days.length - 1];
  const avg = sum(days.map((day) => day.total)) / Math.max(days.length, 1);
  const allowance = monthlyBudget ? monthlyBudget / daysInMonth : avg;
  const ratio = (today?.total ?? 0) / (allowance || 1);
  const top = [...groupBy(expenses.filter((item) => item.date === today?.date), (item) => item.categoryName).entries()].sort((a, b) => sum(b[1].map((i) => i.amount)) - sum(a[1].map((i) => i.amount)))[0]?.[0];
  const sky = ratio === 0
    ? { icon: '☀️', title: 'Güneşli', text: 'Bugün hiç harcama yok. Cüzdan güneşleniyor.' }
    : ratio < 0.6
    ? { icon: '🌤️', title: 'Az bulutlu', text: `Hafif ${top ? top.toLocaleLowerCase('tr-TR') : 'harcama'} esintisi bekleniyor.` }
    : ratio < 1.1
    ? { icon: '⛅', title: 'Parçalı harcamalı', text: `Gün boyu ${top ? top.toLocaleLowerCase('tr-TR') : 'harcama'} bulutları, ama limit sınırında.` }
    : ratio < 2
    ? { icon: '🌧️', title: 'Sağanak', text: `${top ?? 'Harcama'} sağanağı günlük hakkı aştı. Şemsiye önerilir.` }
    : { icon: '⛈️', title: 'Fırtına', text: `Büyük ${top ? top.toLocaleLowerCase('tr-TR') : 'harcama'} fırtınası. Yarın sakinlik bekleniyor.` };
  const week = days.slice(-5).map((day) => {
    const r = day.total / (allowance || 1);
    return { date: day.date, icon: r === 0 ? '☀️' : r < 0.6 ? '🌤️' : r < 1.1 ? '⛅' : r < 2 ? '🌧️' : '⛈️', total: day.total };
  });
  return (
    <div className='mx-weather' data-sky={ratio === 0 ? 'sun' : ratio < 1.1 ? 'cloud' : 'rain'}>
      <div className='mx-weather-now'>
        <span className='mx-weather-icon'>{sky.icon}</span>
        <div>
          <small>{today ? dayLabel(today.date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Bugün'}</small>
          <strong>{sky.title}</strong>
          <p>{sky.text}</p>
        </div>
      </div>
      <div className='mx-weather-week'>
        {week.map((day) => (
          <div key={day.date}>
            <small>{dayLabel(day.date, { weekday: 'short' })}</small>
            <span>{day.icon}</span>
            <b>{compact(day.total, symbol)}</b>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============ section ============ */

export const moreCards = (
  { expenses, days, categories, previousByCategory, monthlyBudget, daysInMonth, symbol }: MoreLabProps,
): LabCard[] => (
  [
    <Card index={25} title='Aile avatarları' source='EasyUI · Avatar Stack' idea='Kişi seçicinin yerine: üzerine gelinen kişi öne çıkar, payı ve tutarı görünür.'>
      <PeopleStack expenses={expenses} symbol={symbol} />
    </Card>,
    <Card index={26} title='Spot arama' source='EasyUI · Spotlight Search / Command Menu' idea='⌘K ile tüm işlemlerde anlık arama. Sadece sayı yazınca o tutarın üstündeki işlemleri gösterir.'>
      <SpotlightSearch expenses={expenses} symbol={symbol} />
    </Card>,
    <Card index={28} title='Kategori klasörleri' source='EasyUI · macOS Folder Cards' idea='Her kategori bir klasör; açınca en büyük işlemler kâğıt gibi dışarı çıkar.'>
      <FolderCards expenses={expenses} categories={categories} symbol={symbol} />
    </Card>,
    <Card index={29} title='Ayın zaman çizelgesi' source='EasyUI · Interactive Timeline' idea='Ayın önemli anları: bütçenin yarısı, en büyük fiş, ilk harcamasız gün, yeni yerler. Taksitler için de uyar.'>
      <MonthTimeline expenses={expenses} days={days} monthlyBudget={monthlyBudget} symbol={symbol} />
    </Card>,
    <Card index={30} title='Kategori yörüngesi' source='EasyUI · Circular Orbit' idea='Kategoriler toplamın etrafında dönen gezegenler; büyüklük tutara göre. Üzerine gelince durur.'>
      <CategoryOrbit categories={categories} symbol={symbol} />
    </Card>,
    <Card index={31} title='Hafta koridoru' source='EasyUI · Depth Corridor' idea='Haftalar 3D derinlikte üst üste; kaydırdıkça geçmişe yürürsün.'>
      <WeekCorridor days={days} symbol={symbol} />
    </Card>,
    <Card index={33} title='Akıllı karşılaştırma' source='EasyUI · Smart Comparison' idea='Önceki dönemle kategori kategori; anahtar açıkken sadece belirgin değişenler.'>
      <SmartCompare categories={categories} previous={previousByCategory} symbol={symbol} />
    </Card>,
    <Card index={34} title='Düşünen küre' source='EasyUI · Thinking Orb' idea='AI özeti hazırlanırken dönen parçacık küresi ve adım adım durum metni.'>
      <ThinkingOrb />
    </Card>,
    <Card index={37} title='Kayan takvim' source='EasyUI · Calendar' idea='Tarih aralığı seçerken bant imleci izler; seçilen aralığın toplamı anında görünür.'>
      <GlideCalendar days={days} symbol={symbol} />
    </Card>,
    <Card index={39} title='Para akışı' source='Mebius · Finance Overview (akış)' idea='Hangi karttan hangi kategoriye ne kadar aktı? Bir düğüme gelince yalnız onun akışları kalır.'>
      <Sankey expenses={expenses} categories={categories} symbol={symbol} />
    </Card>,
    <Card index={42} title='Satıcı peteği' source='Mebius · Budget overview (altıgen)' idea='Her altıgen bir satıcı; renk kategori, koyuluk tutar.'>
      <HexMap expenses={expenses} symbol={symbol} />
    </Card>,
    <Card index={43} title='Birikim hedefi' source='Mebius · Saving progress / Sales Target' idea='Bütçeden artan paranın bir hedefe katkısı. Hedefi kaydırıcıyla değiştir.'>
      <SavingsGoal days={days} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} symbol={symbol} />
    </Card>,
    <Card index={44} title='Aile yarışı' source='Kendi fikrim' idea='Ay boyunca kim ne kadar harcadı, gün gün yarış olarak oynatılır.'>
      <PersonRace expenses={expenses} days={days} symbol={symbol} />
    </Card>,
    <Card index={45} title='Tahmin konisi' source='Kendi fikrim' idea='Ay sonu tahmini tek sayı yerine genişleyen bir aralık; günlük dalgalanmadan hesaplanır.'>
      <ForecastCone days={days} daysInMonth={daysInMonth} monthlyBudget={monthlyBudget} symbol={symbol} />
    </Card>,
    <Card index={46} title='Seriler' source='Kendi fikrim' period={'Seri: dönem · Rekor: tümü'} idea='Duolingo tarzı: harcamasız ve “restoransız” gün serileri, en iyi rekorla.'>
      <Streaks expenses={expenses} days={days} categories={categories} />
    </Card>,
    <Card index={47} title='Satıcı baloncukları' source='Kendi fikrim' idea='Her satıcı bir baloncuk; birbirini iterek yerleşir.'>
      <Bubbles expenses={expenses} symbol={symbol} />
    </Card>,
    <Card index={49} title='Ağaç haritası' source='Kendi fikrim' idea='Kategoriler alan olarak; dokununca kategorinin içindeki satıcılara yakınlaşır.'>
      <Treemap expenses={expenses} categories={categories} symbol={symbol} />
    </Card>,
    <Card index={50} title='Harcama hava durumu' source='Kendi fikrim' idea='Günün harcamasını hava durumu diliyle anlatan esprili kart ve 5 günlük “tahmin”.'>
      <Weather expenses={expenses} days={days} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} symbol={symbol} />
    </Card>,
  ]
);
