import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Printer, RotateCcw } from 'lucide-react';
import type { ComparisonDataPoint } from '../../types';
import { formatCurrency } from '../../utils';
import { Card, compact, dayLabel, weekdayIndex, type DayTotal, type Expense } from './ChartLab';
import './easy-lab.css';

/*
 * Beta-only: interaction ideas taken from easyui.site components and rebuilt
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
  healthRows: { name: string; spent: number; target: number }[];
  symbol: string;
}

const pct = (value: number) => `%${Math.round(value)}`;
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------- shared bits ---------- */

/** Digits roll to their new value column by column (EasyUI: Animated Number). */
const RollingNumber: React.FC<{ value: number; symbol?: string }> = ({ value, symbol = '' }) => {
  const text = `${symbol}${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.round(value))}`;
  return (
    <span className='ez-roll' aria-label={text}>
      {[...text].map((char, i) =>
        /\d/.test(char)
          ? (
            <span key={`${text.length - i}`} className='ez-roll-col' aria-hidden='true'>
              <span style={{ transform: `translateY(-${Number(char) * 10}%)` }}>
                {'0123456789'.split('').map((digit) => <i key={digit}>{digit}</i>)}
              </span>
            </span>
          )
          : <span key={`${text.length - i}-s`} aria-hidden='true'>{char}</span>
      )}
    </span>
  );
};

const SCRAMBLE = '0123456789₺#%&*@$';

/** Scrambled glyphs settle into the real text from left to right (EasyUI: Text Scramble Decoder). */
const ScrambleText: React.FC<{ text: string; run: number; speed?: number }> = ({ text, run, speed = 28 }) => {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(text);
      return undefined;
    }
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      const settled = Math.floor(frame / 2);
      setShown([...text].map((char, i) =>
        i < settled || char === ' ' ? char : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)]
      ).join(''));
      if (settled >= text.length) window.clearInterval(timer);
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, run, speed]);
  return <span aria-label={text}>{shown}</span>;
};

const Sparkline: React.FC<{ values: number[] }> = ({ values }) => {
  const max = Math.max(...values, 1);
  const points = values.map((value, i) => `${(i / Math.max(values.length - 1, 1)) * 100},${30 - (value / max) * 28}`);
  return (
    <svg className='ez-spark' viewBox='0 0 100 32' preserveAspectRatio='none' aria-hidden='true'>
      <polyline points={`0,32 ${points.join(' ')} 100,32`} className='ez-spark-fill' />
      <polyline points={points.join(' ')} className='ez-spark-line' />
    </svg>
  );
};

/* ---------- 09 Dynamic island ---------- */

const DynamicIsland: React.FC<{ expenses: Expense[]; days: DayTotal[]; allowance: number | null; symbol: string }> = (
  { expenses, days, allowance, symbol },
) => {
  const [state, setState] = useState<0 | 1 | 2>(0);
  const today = [...days].reverse().find((day) => day.total > 0) ?? days[days.length - 1];
  const items = expenses.filter((item) => item.date === today?.date).sort((a, b) => b.amount - a.amount);
  const left = allowance !== null && today ? allowance - today.total : null;
  return (
    <div className='ez-island-stage'>
      <button
        type='button'
        className='ez-island'
        data-state={state}
        onClick={() => setState((value) => ((value + 1) % 3) as 0 | 1 | 2)}
        aria-label='Günün özeti; büyütmek için dokun'
      >
        <span className='ez-island-row'>
          <span className='ez-island-dot' data-over={left !== null && left < 0} />
          <b>{today ? dayLabel(today.date, { weekday: 'short', day: 'numeric' }) : 'Bugün'}</b>
          <span className='ez-island-amount'>{formatCurrency(today?.total ?? 0, symbol)}</span>
        </span>
        <span className='ez-island-more'>
          {left !== null
            ? <small>{left >= 0 ? `Günlük hakkından ${formatCurrency(left, symbol)} kaldı` : `Günlük hakkı ${formatCurrency(-left, symbol)} aştın`}</small>
            : <small>{items.length} işlem</small>}
          {state === 2
            ? (
              <ul>
                {items.slice(0, 4).map((item, i) => (
                  <li key={i}>
                    <span>{item.payee}</span>
                    <em>{formatCurrency(item.amount, symbol)}</em>
                  </li>
                ))}
              </ul>
            )
            : null}
        </span>
      </button>
      <p className='lab-hint'>Dokun: küçük → özet → işlemler</p>
    </div>
  );
};

/* ---------- 10 Story ---------- */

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

const StatTiles: React.FC<{ expenses: Expense[]; days: DayTotal[]; symbol: string }> = ({ expenses, days, symbol }) => {
  const [range, setRange] = useState<'7' | 'all'>('all');
  const shown = range === '7' ? days.slice(-7) : days;
  const prev = range === '7' ? days.slice(-14, -7) : [];
  const from = shown[0]?.date ?? '';
  const scoped = expenses.filter((item) => item.date >= from);
  const total = shown.reduce((sum, day) => sum + day.total, 0);
  const prevTotal = prev.reduce((sum, day) => sum + day.total, 0);
  const weekend = shown.filter((day) => weekdayIndex(day.date) >= 5).reduce((sum, day) => sum + day.total, 0);
  const biggest = scoped.reduce((max, item) => Math.max(max, item.amount), 0);
  const tiles = [
    { label: 'Günlük ortalama', value: total / Math.max(shown.length, 1), money: true, delta: prev.length ? ((total - prevTotal) / (prevTotal || 1)) * 100 : null },
    { label: 'İşlem sayısı', value: scoped.length, money: false, delta: null },
    { label: 'En büyük harcama', value: biggest, money: true, delta: null },
    { label: 'Hafta sonu payı', value: (weekend / (total || 1)) * 100, money: false, suffix: '%', delta: null },
  ];
  return (
    <>
      <div className='lab-segmented'>
        <button type='button' aria-pressed={range === '7'} onClick={() => setRange('7')}>Son 7 gün</button>
        <button type='button' aria-pressed={range === 'all'} onClick={() => setRange('all')}>Tüm dönem</button>
      </div>
      <div className='ez-stats'>
        {tiles.map((tile, i) => (
          <div key={tile.label} className='ez-stat'>
            <small>{tile.label}</small>
            <strong>
              {tile.suffix ? <span>%</span> : null}
              <RollingNumber value={tile.value} symbol={tile.money ? symbol : ''} />
            </strong>
            {tile.delta !== null
              ? <span className='ez-delta' data-up={tile.delta > 0}>{tile.delta > 0 ? '▲' : '▼'} {pct(Math.abs(tile.delta))}</span>
              : null}
            {i === 0 ? <Sparkline values={shown.map((day) => day.total)} /> : null}
          </div>
        ))}
      </div>
    </>
  );
};

/* ---------- 12 Receipt printer ---------- */

const ReceiptPrinter: React.FC<{ categories: CategoryTotal[]; expenses: Expense[]; days: DayTotal[]; symbol: string }> = (
  { categories, expenses, days, symbol },
) => {
  const [run, setRun] = useState(0);
  const total = categories.reduce((sum, item) => sum + item.total, 0);
  const rows = [...categories.slice(0, 6)];
  const rest = categories.slice(6).reduce((sum, item) => sum + item.total, 0);
  const pad = (left: string, right: string, width = 30) =>
    `${left.slice(0, width - right.length - 1)}${'.'.repeat(Math.max(width - Math.min(left.length, width - right.length - 1) - right.length, 1))}${right}`;
  return (
    <div className='ez-printer'>
      <div className='ez-printer-head'>
        <span className='ez-printer-led' />
        <span>HT-3 · FİŞ</span>
        <button type='button' onClick={() => setRun(run + 1)} aria-label='Fişi yeniden yazdır'>
          <Printer size={14} /> Yazdır
        </button>
      </div>
      <div className='ez-printer-slot' />
      <div className='ez-paper-wrap'>
        <pre className='ez-paper' key={run}>
          {`      HARCAMATAKİP\n   ${days[0] ? dayLabel(days[0].date) : ''} – ${days.length ? dayLabel(days[days.length - 1].date) : ''}\n${'-'.repeat(30)}\n`}
          {rows.map((row) => `${pad(row.name.toUpperCase(), formatCurrency(row.total, symbol))}\n`).join('')}
          {rest > 0 ? `${pad('DİĞER', formatCurrency(rest, symbol))}\n` : ''}
          {`${'-'.repeat(30)}\n${pad('İŞLEM', String(expenses.length))}\n${pad('TOPLAM', formatCurrency(total, symbol))}\n${'='.repeat(30)}\n   ▌▌▐▌▐▐▌▌▐▌▐▌▌▐▐▌▐▌▌▐\n     TEŞEKKÜRLER :)`}
        </pre>
      </div>
    </div>
  );
};

/* ---------- 13 Wallet pouch ---------- */

const WALLET_TONES = ['var(--theme-accent)', 'var(--theme-accent-2)', 'var(--ledger-pos)', 'var(--ledger-neg)', 'var(--ledger-ink-2)'];

const WalletPouch: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const [hidden, setHidden] = useState(false);
  const [lifted, setLifted] = useState<number | null>(null);
  const accounts = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((item) => map.set(item.account, (map.get(item.account) || 0) + item.amount));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [expenses]);
  const total = accounts.reduce((sum, [, value]) => sum + value, 0);
  return (
    <div className='ez-wallet'>
      <div className='ez-wallet-cards'>
        {accounts.map(([name, value], i) => (
          <button
            key={name}
            type='button'
            className='ez-wallet-card'
            data-lifted={lifted === i}
            style={{ '--card': WALLET_TONES[i % WALLET_TONES.length], '--i': i } as React.CSSProperties}
            onMouseEnter={() => setLifted(i)}
            onMouseLeave={() => setLifted(null)}
            onClick={() => setLifted(lifted === i ? null : i)}
          >
            <b>{name}</b>
            <span data-hidden={hidden}>{formatCurrency(value, symbol)}</span>
          </button>
        ))}
      </div>
      <div className='ez-pouch'>
        <small>Hesaplardan çıkan</small>
        <strong data-hidden={hidden}>{formatCurrency(total, symbol)}</strong>
        <button type='button' onClick={() => setHidden(!hidden)} aria-label={hidden ? 'Tutarları göster' : 'Tutarları gizle'}>
          {hidden ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      </div>
    </div>
  );
};

/* ---------- 14 Departure board ---------- */

const DepartureBoard: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const [run, setRun] = useState(0);
  const rows = [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount).slice(0, 6);
  return (
    <div className='ez-board'>
      <div className='ez-board-head'>
        <span>SON HARCAMALAR</span>
        <button type='button' onClick={() => setRun(run + 1)} aria-label='Panoyu yenile'><RotateCcw size={13} /></button>
      </div>
      <div className='ez-board-rows'>
        {rows.map((item, i) => {
          const date = item.date.slice(8, 10) + '.' + item.date.slice(5, 7);
          const name = item.payee.toLocaleUpperCase('tr-TR').slice(0, 12).padEnd(12, ' ');
          const amount = compact(item.amount, '₺').padStart(6, ' ');
          return (
            <div key={i} className='ez-board-row'>
              <span><ScrambleText text={date} run={run} speed={30 + i * 6} /></span>
              <span><ScrambleText text={name} run={run} speed={24 + i * 6} /></span>
              <span><ScrambleText text={amount.replace('₺', symbol)} run={run} speed={36 + i * 6} /></span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- 15 Money funnel ---------- */

const MoneyFunnel: React.FC<{ expenses: Expense[]; categories: CategoryTotal[]; symbol: string }> = ({ expenses, categories, symbol }) => {
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const top = categories[0];
  const payees = new Map<string, number>();
  expenses.filter((item) => item.categoryId === top?.id).forEach((item) => payees.set(item.payee, (payees.get(item.payee) || 0) + item.amount));
  const topPayee = [...payees.entries()].sort((a, b) => b[1] - a[1])[0];
  const biggest = expenses.filter((item) => item.payee === topPayee?.[0] && item.categoryId === top?.id).sort((a, b) => b.amount - a.amount)[0];
  const stages = [
    { label: 'Toplam harcama', value: total },
    top ? { label: top.name, value: top.total } : null,
    topPayee ? { label: topPayee[0], value: topPayee[1] } : null,
    biggest ? { label: `En büyük fiş · ${dayLabel(biggest.date)}`, value: biggest.amount } : null,
  ].filter(Boolean) as { label: string; value: number }[];
  return (
    <div className='ez-funnel'>
      {stages.map((stage, i) => {
        const width = Math.max((stage.value / (total || 1)) * 100, 6);
        const next = stages[i + 1];
        return (
          <React.Fragment key={stage.label}>
            <div className='ez-funnel-stage'>
              <div className='ez-funnel-label'>
                <span>{stage.label}</span>
                <b>{formatCurrency(stage.value, symbol)}</b>
              </div>
              <div className='ez-funnel-bar' style={{ width: `${width}%`, opacity: 1 - i * 0.16 }} />
            </div>
            {next
              ? (
                <div className='ez-funnel-bridge'>
                  <svg viewBox='0 0 100 20' preserveAspectRatio='none' aria-hidden='true'>
                    <path
                      d={`M${50 - width / 2},0 C${50 - width / 2},10 ${50 - Math.max((next.value / (total || 1)) * 50, 3)},10 ${50 - Math.max((next.value / (total || 1)) * 50, 3)},20 L${50 + Math.max((next.value / (total || 1)) * 50, 3)},20 C${50 + Math.max((next.value / (total || 1)) * 50, 3)},10 ${50 + width / 2},10 ${50 + width / 2},0 Z`}
                    />
                  </svg>
                  <span>−{pct((1 - next.value / (stage.value || 1)) * 100)}</span>
                </div>
              )
              : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/* ---------- 16 Half-ring gauge ---------- */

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

/* ---------- 17 Contribution heatmap ---------- */

const Heatmap: React.FC<{ days: DayTotal[]; symbol: string }> = ({ days, symbol }) => {
  const [focus, setFocus] = useState<DayTotal | null>(null);
  const sorted = days.map((day) => day.total).filter((value) => value > 0).sort((a, b) => a - b);
  const q = (p: number) => sorted[Math.floor((sorted.length - 1) * p)] ?? 0;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = (value: number) => (value <= 0 ? 0 : value <= cuts[0] ? 1 : value <= cuts[1] ? 2 : value <= cuts[2] ? 3 : 4);
  const lead = days.length ? weekdayIndex(days[0].date) : 0;
  const cells: (DayTotal | null)[] = [...Array(lead).fill(null), ...days];
  const weeks = Math.ceil(cells.length / 7);
  return (
    <>
      <div className='ez-heat'>
        <div className='ez-heat-days'>{['Pzt', '', 'Çar', '', 'Cum', '', 'Paz'].map((label, i) => <small key={i}>{label}</small>)}</div>
        <div className='ez-heat-grid' style={{ gridTemplateColumns: `repeat(${weeks}, 26px)` }} onMouseLeave={() => setFocus(null)}>
          {cells.map((day, i) => day
            ? (
              <button
                key={day.date}
                type='button'
                data-level={level(day.total)}
                data-focus={focus?.date === day.date}
                style={{ gridRow: (i % 7) + 1, gridColumn: Math.floor(i / 7) + 1 }}
                onMouseEnter={() => setFocus(day)}
                onFocus={() => setFocus(day)}
                aria-label={`${dayLabel(day.date)}: ${formatCurrency(day.total, symbol)}`}
              />
            )
            : <span key={`pad-${i}`} style={{ gridRow: (i % 7) + 1, gridColumn: 1 }} />)}
        </div>
      </div>
      <div className='ez-heat-foot'>
        <span>{focus ? `${dayLabel(focus.date, { weekday: 'long', day: 'numeric', month: 'short' })} · ${formatCurrency(focus.total, symbol)}` : 'Bir güne gel, tutarı gör.'}</span>
        <span className='ez-heat-scale'>Az {[0, 1, 2, 3, 4].map((n) => <i key={n} data-level={n} />)} Çok</span>
      </div>
    </>
  );
};

/* ---------- 18 Scrub area chart ---------- */

const smoothPath = (points: [number, number][]) => {
  if (points.length < 2) return '';
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[Math.max(i - 1, 0)];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const [x3, y3] = points[Math.min(i + 2, points.length - 1)];
    d += ` C${x1 + (x2 - x0) / 6},${y1 + (y2 - y0) / 6} ${x2 - (x3 - x1) / 6},${y2 - (y3 - y1) / 6} ${x2},${y2}`;
  }
  return d;
};

const ScrubArea: React.FC<{ comparison: ComparisonDataPoint[]; symbol: string }> = ({ comparison, symbol }) => {
  const [mode, setMode] = useState('cum');
  const [scrub, setScrub] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement | null>(null);
  if (!comparison.length) return <p className='lab-empty'>Karşılaştırma verisi yok.</p>;
  let runCur = 0;
  let runPrev = 0;
  const rows = comparison.map((point) => {
    runPrev += point.previous;
    if (point.current !== null) runCur += point.current;
    return {
      label: point.label,
      current: point.current === null ? null : mode === 'cum' ? runCur : point.current,
      previous: mode === 'cum' ? runPrev : point.previous,
    };
  });
  const max = Math.max(...rows.map((row) => Math.max(row.current ?? 0, row.previous)), 1);
  const x = (i: number) => (i / Math.max(rows.length - 1, 1)) * 300;
  const y = (value: number) => 120 - (value / max) * 110;
  const cur = rows.map((row, i) => [x(i), y(row.current ?? 0), row.current] as const).filter((p) => p[2] !== null).map((p) => [p[0], p[1]] as [number, number]);
  const prev = rows.map((row, i) => [x(i), y(row.previous)] as [number, number]);
  const lastCur = cur.length - 1;
  const at = scrub ?? lastCur;
  const row = rows[at];
  const onMove = (event: React.PointerEvent) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setScrub(Math.max(0, Math.min(rows.length - 1, Math.round(((event.clientX - box.left) / box.width) * (rows.length - 1)))));
  };
  return (
    <>
      <div className='lab-hero-row'>
        <div>
          <small>{row?.label}</small>
          <strong className='lab-hero'>{formatCurrency(row?.current ?? 0, symbol)}</strong>
        </div>
        <div className='lab-hero-side'>
          <small>Önceki dönem</small>
          <strong>{formatCurrency(row?.previous ?? 0, symbol)}</strong>
        </div>
      </div>
      <div className='lab-segmented'>
        <button type='button' aria-pressed={mode === 'cum'} onClick={() => setMode('cum')}>Birikimli</button>
        <button type='button' aria-pressed={mode === 'day'} onClick={() => setMode('day')}>Günlük</button>
      </div>
      <svg
        ref={ref}
        className='ez-area'
        viewBox='0 0 300 124'
        preserveAspectRatio='none'
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setScrub(null)}
        role='img'
        aria-label='Bu dönem ve önceki dönem harcama eğrisi'
      >
        <defs>
          <linearGradient id='ez-area-grad' x1='0' x2='0' y1='0' y2='1'>
            <stop offset='0%' stopColor='var(--theme-accent)' stopOpacity='0.35' />
            <stop offset='100%' stopColor='var(--theme-accent)' stopOpacity='0' />
          </linearGradient>
        </defs>
        <path d={smoothPath(prev)} className='ez-area-prev' />
        {cur.length > 1 ? <path d={`${smoothPath(cur)} L${cur[lastCur][0]},124 L0,124 Z`} className='ez-area-fill' /> : null}
        <path d={smoothPath(cur)} className='ez-area-line' />
        {row ? <line x1={x(at)} x2={x(at)} y1='0' y2='124' className='ez-area-scrub' /> : null}
        {row?.current !== null && row ? <circle cx={x(at)} cy={y(row.current ?? 0)} r='4' className='ez-area-dot' /> : null}
      </svg>
    </>
  );
};

/* ---------- 19 Insight stack ---------- */

const InsightStack: React.FC<{ expenses: Expense[]; days: DayTotal[]; categories: CategoryTotal[]; allowance: number | null; symbol: string }> = (
  { expenses, days, categories, allowance, symbol },
) => {
  const insights = useMemo(() => {
    const total = expenses.reduce((sum, item) => sum + item.amount, 0);
    const weekend = days.filter((day) => weekdayIndex(day.date) >= 5);
    const weekday = days.filter((day) => weekdayIndex(day.date) < 5);
    const avg = (list: DayTotal[]) => list.reduce((sum, day) => sum + day.total, 0) / Math.max(list.length, 1);
    const biggest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
    const zero = days.filter((day) => day.total === 0).length;
    const list = [
      weekend.length && weekday.length
        ? { icon: '🛍️', title: 'Hafta sonu etkisi', text: `Hafta sonu günde ${formatCurrency(avg(weekend), symbol)}, hafta içi ${formatCurrency(avg(weekday), symbol)} harcıyorsun.` }
        : null,
      biggest ? { icon: '🧾', title: 'En büyük fiş', text: `${biggest.payee} · ${formatCurrency(biggest.amount, symbol)} (${dayLabel(biggest.date)})` } : null,
      categories[0] ? { icon: '📊', title: `${categories[0].name} önde`, text: `Toplamın ${pct((categories[0].total / (total || 1)) * 100)} kadarı tek kategoride.` } : null,
      allowance ? { icon: '🎯', title: 'Günlük hak', text: `${days.filter((day) => day.total > allowance).length} gün günlük hakkını aştın.` } : null,
      { icon: '🌿', title: 'Harcamasız günler', text: zero ? `${zero} gün hiç harcama yapmadın.` : 'Bu dönem harcamasız gün yok.' },
    ];
    return list.filter(Boolean) as { icon: string; title: string; text: string }[];
  }, [expenses, days, categories, allowance, symbol]);
  const [gone, setGone] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState<{ id: number; start: number; dx: number } | null>(null);
  const live = insights.map((item, id) => ({ ...item, id })).filter((item) => !gone.includes(item.id));
  return (
    <>
      <div className='ez-stack' data-open={open} style={{ height: open ? live.length * 78 + 8 : 110 }}>
        {live.map((item, depth) => {
          const dx = drag?.id === item.id ? drag.dx : 0;
          return (
            <div
              key={item.id}
              className='ez-note'
              data-dragging={drag?.id === item.id}
              style={{
                zIndex: 10 - depth,
                transform: open
                  ? `translate(${dx}px, ${depth * 78}px)`
                  : `translate(${dx}px, ${Math.min(depth, 2) * 12}px) scale(${1 - Math.min(depth, 2) * 0.05})`,
                opacity: !open && depth > 2 ? 0 : 1 - Math.min(Math.abs(dx) / 260, 0.8),
              }}
              onPointerDown={(event) => {
                (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
                setDrag({ id: item.id, start: event.clientX, dx: 0 });
              }}
              onPointerMove={(event) => drag?.id === item.id && setDrag({ ...drag, dx: event.clientX - drag.start })}
              onPointerUp={() => {
                if (drag && Math.abs(drag.dx) > 90) setGone([...gone, item.id]);
                setDrag(null);
              }}
            >
              <span className='ez-note-icon'>{item.icon}</span>
              <div>
                <b>{item.title}</b>
                <p>{item.text}</p>
              </div>
            </div>
          );
        })}
        {!live.length ? <p className='lab-empty'>Hepsi okundu.</p> : null}
      </div>
      <div className='ez-row-actions'>
        <button type='button' className='ez-link' onClick={() => setOpen(!open)}>{open ? 'Topla' : `${live.length} içgörünün hepsini aç`}</button>
        <button type='button' className='ez-link' onClick={() => setGone([])}>Sıfırla</button>
      </div>
      <p className='lab-hint'>Kartı yana kaydırarak kapat.</p>
    </>
  );
};

/* ---------- 20 Spend dial ---------- */

const SpendDial: React.FC<{ days: DayTotal[]; monthlyBudget: number | null; daysInMonth: number; symbol: string }> = (
  { days, monthlyBudget, daysInMonth, symbol },
) => {
  const [amount, setAmount] = useState(1500);
  const dragging = useRef(false);
  const max = 10_000;
  const angle = (amount / max) * 300 - 150;
  const spent = days.reduce((sum, day) => sum + day.total, 0);
  const remainingDays = Math.max(daysInMonth - days.length + 1, 1);
  const budget = monthlyBudget ?? spent * (daysInMonth / Math.max(days.length, 1));
  const before = (budget - spent) / remainingDays;
  const after = (budget - spent - amount) / remainingDays;
  const update = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const deg = (Math.atan2(event.clientX - (box.left + box.width / 2), -(event.clientY - (box.top + box.height / 2))) * 180) / Math.PI;
    const clamped = Math.max(-150, Math.min(150, deg));
    setAmount(Math.round((((clamped + 150) / 300) * max) / 100) * 100);
  };
  return (
    <div className='ez-dial-wrap'>
      <div
        className='ez-dial'
        role='slider'
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={amount}
        aria-label='Planlanan harcama'
        onPointerDown={(event) => {
          dragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          update(event);
        }}
        onPointerMove={(event) => dragging.current && update(event)}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowUp') setAmount(Math.min(max, amount + 100));
          if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') setAmount(Math.max(0, amount - 100));
        }}
      >
        <svg viewBox='0 0 120 120' aria-hidden='true'>
          <circle cx='60' cy='60' r='50' className='ez-dial-track' pathLength={360} />
          <circle cx='60' cy='60' r='50' className='ez-dial-fill' pathLength={360} style={{ strokeDasharray: `${((amount / max) * 300).toFixed(1)} 360` }} />
        </svg>
        <div className='ez-dial-knob' style={{ transform: `rotate(${angle}deg)` }}><i /></div>
        <div className='ez-dial-value'>
          <small>Alırsam</small>
          <strong>{formatCurrency(amount, symbol)}</strong>
        </div>
      </div>
      <div className='ez-dial-result'>
        <div>
          <small>Şu an günlük hakkın</small>
          <b>{formatCurrency(Math.max(before, 0), symbol)}</b>
        </div>
        <span>→</span>
        <div>
          <small>Sonra</small>
          <b data-over={after < 0}>{after < 0 ? `−${formatCurrency(-after, symbol)}` : formatCurrency(after, symbol)}</b>
        </div>
      </div>
      {!monthlyBudget ? <p className='lab-hint'>Bütçe tanımlı değil; şu anki temponun ay sonu toplamı limit sayıldı.</p> : null}
    </div>
  );
};

/* ---------- 21 Envelopes ---------- */

const Envelopes: React.FC<{ rows: { name: string; spent: number; target: number }[]; categories: CategoryTotal[]; symbol: string }> = (
  { rows, categories, symbol },
) => {
  const [open, setOpen] = useState<string | null>(null);
  const list = rows.length
    ? rows.slice(0, 6)
    : categories.slice(0, 6).map((item) => ({ name: item.name, spent: item.total, target: 0 }));
  return (
    <>
      <div className='ez-envelopes'>
        {list.map((row) => {
          const left = row.target - row.spent;
          return (
            <button
              key={row.name}
              type='button'
              className='ez-envelope'
              data-open={open === row.name}
              onClick={() => setOpen(open === row.name ? null : row.name)}
              aria-expanded={open === row.name}
            >
              <span className='ez-letter'>
                <small>{row.target ? (left >= 0 ? 'Kalan' : 'Aşım') : 'Harcanan'}</small>
                <b data-over={row.target > 0 && left < 0}>{formatCurrency(row.target ? Math.abs(left) : row.spent, symbol)}</b>
              </span>
              <span className='ez-envelope-back' />
              <span className='ez-envelope-front'><em>{row.name}</em></span>
              <span className='ez-envelope-flap' />
            </button>
          );
        })}
      </div>
      <p className='lab-hint'>Zarfa dokun, içindeki para çıksın.</p>
    </>
  );
};

/* ---------- 22 Tilt card ---------- */

const TiltCard: React.FC<{ expenses: Expense[]; symbol: string }> = ({ expenses, symbol }) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0, gx: 50, gy: 50 });
  const top = useMemo(() => {
    const map = new Map<string, { total: number; count: number; category: string }>();
    expenses.forEach((item) => {
      const row = map.get(item.payee) || { total: 0, count: 0, category: item.categoryName };
      row.total += item.amount;
      row.count += 1;
      map.set(item.payee, row);
    });
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total)[0];
  }, [expenses]);
  if (!top) return <p className='lab-empty'>Henüz işlem yok.</p>;
  return (
    <div className='ez-tilt-stage'>
      <div
        className='ez-tilt'
        style={{
          transform: `rotateX(${tilt.y}deg) rotateY(${tilt.x}deg)`,
          '--gx': `${tilt.gx}%`,
          '--gy': `${tilt.gy}%`,
        } as React.CSSProperties}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const px = (event.clientX - box.left) / box.width;
          const py = (event.clientY - box.top) / box.height;
          setTilt({ x: (px - 0.5) * 22, y: (0.5 - py) * 22, gx: px * 100, gy: py * 100 });
        }}
        onPointerLeave={() => setTilt({ x: 0, y: 0, gx: 50, gy: 50 })}
      >
        <small>AYIN SATICISI</small>
        <strong>{top[0]}</strong>
        <span className='ez-tilt-cat'>{top[1].category}</span>
        <div className='ez-tilt-stats'>
          <div><small>Toplam</small><b>{formatCurrency(top[1].total, symbol)}</b></div>
          <div><small>Ziyaret</small><b>{top[1].count}</b></div>
          <div><small>Ortalama</small><b>{formatCurrency(top[1].total / top[1].count, symbol)}</b></div>
        </div>
        <span className='ez-tilt-glare' />
      </div>
    </div>
  );
};

/* ---------- 23 Drag to confirm + confetti ---------- */

const CONFETTI_COLORS = ['var(--theme-accent)', 'var(--theme-accent-2)', 'var(--ledger-pos)', 'var(--ledger-neg)', 'var(--ledger-warn)'];

const CloseMonth: React.FC<{ underBudget: boolean | null }> = ({ underBudget }) => {
  const [x, setX] = useState(0);
  const [done, setDone] = useState(false);
  const track = useRef<HTMLDivElement | null>(null);
  const start = useRef<number | null>(null);
  const limit = () => (track.current ? track.current.clientWidth - 52 : 200);
  const pieces = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
    left: 10 + Math.random() * 80,
    delay: Math.random() * 0.25,
    drift: (Math.random() - 0.5) * 160,
    spin: Math.random() * 720,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  })), [done]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className='ez-confirm-wrap'>
      {done
        ? (
          <div className='ez-confetti' aria-hidden='true'>
            {pieces.map((piece, i) => (
              <i
                key={i}
                style={{
                  left: `${piece.left}%`,
                  background: piece.color,
                  animationDelay: `${piece.delay}s`,
                  '--drift': `${piece.drift}px`,
                  '--spin': `${piece.spin}deg`,
                } as React.CSSProperties}
              />
            ))}
          </div>
        )
        : null}
      <div className='ez-confirm' ref={track} data-done={done} style={{ '--fill': `${x + 52}px` } as React.CSSProperties}>
        <span className='ez-confirm-fill' />
        <span className='ez-confirm-text'>{done ? 'Ay kapatıldı 🎉' : 'Ayı kapatmak için kaydır →'}</span>
        <button
          type='button'
          className='ez-confirm-thumb'
          style={{ transform: `translateX(${done ? limit() : x}px)`, transition: start.current === null ? undefined : 'none' }}
          aria-label='Ayı kapat'
          onPointerDown={(event) => {
            if (done) return;
            start.current = event.clientX - x;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (start.current === null) return;
            setX(Math.max(0, Math.min(limit(), event.clientX - start.current)));
          }}
          onPointerUp={() => {
            start.current = null;
            if (x >= limit() - 6) setDone(true);
            else setX(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') setDone(true);
          }}
        >
          →
        </button>
      </div>
      <div className='ez-row-actions'>
        <p className='lab-hint'>
          {done
            ? underBudget === false ? 'Bu ay bütçe aşıldı, yine de kutlayalım. (Demo: hiçbir şey kaydedilmedi.)' : 'Bütçede kaldın! (Demo: hiçbir şey kaydedilmedi.)'
            : 'Yanlışlıkla dokunmaya karşı: sona kadar sürüklemek gerekir.'}
        </p>
        {done ? <button type='button' className='ez-link' onClick={() => { setDone(false); setX(0); }}>Tekrar</button> : null}
      </div>
    </div>
  );
};

/* ---------- 24 Privacy toggle ---------- */

const PrivacyToggle: React.FC<{ expenses: Expense[]; categories: CategoryTotal[]; symbol: string }> = ({ expenses, categories, symbol }) => {
  const [hidden, setHidden] = useState(true);
  const [run, setRun] = useState(0);
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const rows = [{ name: 'Toplam', value: total }, ...categories.slice(0, 3).map((item) => ({ name: item.name, value: item.total }))];
  return (
    <>
      <label className='ez-liquid'>
        <input
          type='checkbox'
          checked={!hidden}
          onChange={() => {
            setHidden(!hidden);
            setRun(run + 1);
          }}
        />
        <span className='ez-liquid-track'><span className='ez-liquid-thumb' /></span>
        <span>{hidden ? 'Tutarlar gizli' : 'Tutarlar açık'}</span>
      </label>
      <ul className='ez-privacy'>
        {rows.map((row) => {
          const text = formatCurrency(row.value, symbol);
          return (
            <li key={row.name}>
              <span>{row.name}</span>
              <b>{hidden ? '•'.repeat(Math.min(text.length, 8)) : <ScrambleText text={text} run={run} />}</b>
            </li>
          );
        })}
      </ul>
      <p className='lab-hint'>Ekran paylaşırken ya da toplu taşımada tek dokunuşla tutarları sakla.</p>
    </>
  );
};

/* ---------- section ---------- */

export const EasyLab: React.FC<EasyLabProps> = (
  { expenses, days, categories, comparison, monthlyBudget, daysInMonth, healthRows, symbol },
) => {
  const allowance = monthlyBudget ? monthlyBudget / daysInMonth : null;
  const spent = expenses.reduce((sum, item) => sum + item.amount, 0);
  return (
    <div className='lab-grid'>
      <Card index={9} title='Dinamik ada' source='EasyUI · Dynamic Island' idea='Başlığın altında yüzen hap: bugünün tutarını gösterir, dokununca büyüyüp günün işlemlerini açar.'>
        <DynamicIsland expenses={expenses} days={days} allowance={allowance} symbol={symbol} />
      </Card>
      <Card index={10} title='Ayın hikâyesi' source='EasyUI · Story Card' idea='Instagram hikâyesi gibi otomatik ilerleyen özet. Ay sonunda “Wrapped” tarzı paylaşılabilir kart olabilir.'>
        <Story expenses={expenses} days={days} categories={categories} monthlyBudget={monthlyBudget} symbol={symbol} />
      </Card>
      <Card index={11} title='Kayan rakamlar' source='EasyUI · Animated Number + Stat Card' idea='Dönem değişince rakamlar tek tek yuvarlanır. Özet ekranındaki büyük toplam için de kullanılabilir.'>
        <StatTiles expenses={expenses} days={days} symbol={symbol} />
      </Card>
      <Card index={12} title='Fiş yazıcı' source='EasyUI · Payment Receipt Printer' idea='Dönem özeti termal fiş gibi yazıcıdan çıkar. Paylaşma ekranı için eğlenceli bir format.'>
        <ReceiptPrinter categories={categories} expenses={expenses} days={days} symbol={symbol} />
      </Card>
      <Card index={13} title='Cüzdan' source='EasyUI · Wallet Balance' idea='Her hesap/kart cüzdana sokulmuş bir kart; göz düğmesi tutarları gizler.'>
        <WalletPouch expenses={expenses} symbol={symbol} />
      </Card>
      <Card index={14} title='Kalkış panosu' source='EasyUI · Airport Matrix Clock + Text Scramble' idea='Son harcamalar havalimanı panosu gibi akar. Yeni veri gelince harfler karışıp yerine oturur.'>
        <DepartureBoard expenses={expenses} symbol={symbol} />
      </Card>
      <Card index={15} title='Paranın yolu' source='EasyUI · Funnel Chart' idea='Toplamdan en büyük kategoriye, oradan en çok gidilen yere ve en büyük fişe inen huni.'>
        <MoneyFunnel expenses={expenses} categories={categories} symbol={symbol} />
      </Card>
      <Card index={16} title='Yarım halka' source='EasyUI · Donut Chart (gauge)' idea='Bütçe göstergesi: halka kategorilerden oluşur, alttaki çiplerle kategori açılıp kapanır.'>
        <HalfRing categories={categories} monthlyBudget={monthlyBudget} symbol={symbol} />
      </Card>
      <Card index={17} title='Katkı takvimi' source='EasyUI · Activity Heatmap' idea='GitHub tarzı takvim: koyu kare = çok harcanan gün. Uzun dönemlerde alışkanlıkları gösterir.'>
        <Heatmap days={days} symbol={symbol} />
      </Card>
      <Card index={18} title='Sürüklenen eğri' source='EasyUI · Interactive Area Chart' idea='Parmağınla eğri üzerinde gez; üstteki rakamlar o güne göre değişir. Birikimli/günlük arasında eğri şekil değiştirir.'>
        <ScrubArea comparison={comparison} symbol={symbol} />
      </Card>
      <Card index={19} title='İçgörü yığını' source='EasyUI · Notification Stack' idea='Otomatik içgörüler üst üste kart; okuyunca kaydırıp kapatırsın.'>
        <InsightStack expenses={expenses} days={days} categories={categories} allowance={allowance} symbol={symbol} />
      </Card>
      <Card index={20} title='Harcama kadranı' source='EasyUI · Torque Dial' idea='“Bunu alsam ne olur?” Kadranı çevir, kalan günlerdeki günlük hakkın anında değişsin.'>
        <SpendDial days={days} monthlyBudget={monthlyBudget} daysInMonth={daysInMonth} symbol={symbol} />
      </Card>
      <Card index={21} title='Zarflar' source='EasyUI · Package Box / Photo Box' idea='YNAB’ın zarf yöntemine selam: her kategori bir zarf, açınca kalan para çıkar.'>
        <Envelopes rows={healthRows} categories={categories} symbol={symbol} />
      </Card>
      <Card index={22} title='Ayın satıcısı' source='EasyUI · Reveal Card / Spotlight Card' idea='İmlece göre eğilen, ışık yansıtan koleksiyon kartı. En çok para bırakılan yer.'>
        <TiltCard expenses={expenses} symbol={symbol} />
      </Card>
      <Card index={23} title='Ayı kapat' source='EasyUI · Drag to Confirm + Rocket Party Popper' idea='Önemli işlemler için kaydırarak onay; bütçede kalınca konfeti.'>
        <CloseMonth underBudget={monthlyBudget ? spent <= monthlyBudget : null} />
      </Card>
      <Card index={24} title='Gizlilik anahtarı' source='EasyUI · Liquid Toggle + Text Scramble' idea='Tek dokunuşla tüm tutarları gizle; açınca rakamlar karışıp yerine oturur.'>
        <PrivacyToggle expenses={expenses} categories={categories} symbol={symbol} />
      </Card>
    </div>
  );
};
