import { useState, useId, useRef, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  ChevronRight,
  CalendarDays,
  Wallet,
  ChartNoAxesCombined,
  Pin,
  PinOff,
  Sun,
  ChevronLeft,
  Users,
  ShoppingBag,
  ChartPie,
  ChartColumn,
  ChartColumnIncreasing,
  Flag,
  ChartSpline,
  ArrowLeftRight,
} from 'lucide-react'
import { DailyFlow, FamilyRace, ForecastCone, SmartComparison } from './LabCharts'
import { Difference, PeriodDifference } from './Difference'
import { StoryStrip } from './Stories'
import { Avatar, Card, Seg } from './ui'
import { GlassBank, Guilloche, Petals } from './GlassBank'
import { Merchant } from './Activity'
import {
  addDays,
  cats,
  chartBuckets,
  categoryName,
  categoryBreakdown,
  dateLabel,
  days,
  money,
  payments,
  monthLabel,
  monthStart,
  monthEnd,
  people,
  percent,
  plusMonth,
  price,
  sum,
  spendingChange,
  toDate,
  today,
} from './model'
import type { Ctx } from './types'
import './insights.css'

function Head({ title, action, children }: { title: string; action?: () => void; children?: ReactNode }) {
  return (
    <div className="between widget-head">
      <h2>{title}</h2>
      {action ? (
        <button className="link" onClick={action}>
          {children}
          <ChevronRight size={16} />
        </button>
      ) : (
        children
      )}
    </div>
  )
}
function Amount({ value }: { value: number }) {
  const [main, minor] = money(value, true).split(',')
  return (
    <span className={'big-amount' + (main.length > 8 ? ' long' : '')}>
      {main}
      <span>,{minor}</span>
    </span>
  )
}
function Curve({ a, bars, unit }: { a: Ctx; bars: boolean; unit: number }) {
  const { d } = a
  const id = useId()
  const [active, show] = useState(-1)
  const [compare, setCompare] = useState(true)
  const ref = useRef<HTMLDivElement>(null)
  const { dates, count, series, other, wide, previousDays, axisMax } = chartBuckets(d, bars)
  const x = (i: number) => 100 * (bars ? (i + 0.5) / count : count === 1 ? 0.5 : i / (count - 1))
  const y = (v: number) => 100 - (v / axisMax) * 100
  const major = (i: number) => (wide ? dateLabel(dates[i]).split(' ')[1] : dateLabel(dates[i]))
  // Cubic Hermite curves. The slope goes to zero on both sides of a plateau.
  function path(samples: number[]) {
    const points = samples.map(y)
    const slopes = points.map((v, i) => {
      const left = v - points[i - 1],
        right = points[i + 1] - v
      return i === 0
        ? right
        : i === points.length - 1
          ? left
          : left * right <= 0
            ? 0
            : (2 * left * right) / (left + right)
    })
    return points
      .map((v, i) => {
        if (!i) return 'M' + x(i) + ' ' + v
        const w = (x(i) - x(i - 1)) / 3
        return (
          'C' +
          [x(i - 1) + w, points[i - 1] + slopes[i - 1] / 3, x(i) - w, v - slopes[i] / 3, x(i), v].join(' ')
        )
      })
      .join(' ')
  }
  const focusIndex = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect()
    const t = (clientX - rect.left) / rect.width
    show(Math.max(0, Math.min(count - 1, bars ? Math.floor(t * count) : Math.round(t * (count - 1)))))
  }
  const labels = (size: number) =>
    Array.from({ length: Math.min(count, size) }, (_, i) =>
      Math.round((i * (count - 1)) / Math.max(1, Math.min(count, size) - 1)),
    )
  const label = d.previousMonth ? monthLabel(d.start, false) : d.label
  const last = series.length - 1
  const point = active >= 0 ? Math.min(active, count - 1) : last
  const marker = Math.min(point, last)
  const currentValue = point <= last ? price(series[point]) : 'Gelecek gün'
  const prevLabel = d.comparison
  function comparisonText() {
    if (!compare || point >= other.length) return ''
    if (!d.previousMonth) return prevLabel + ' · ' + price(other[point])
    const day = Math.min(point + 1, previousDays)
    const range = point === count - 1 && previousDays > count ? count + '–' + previousDays : day
    return range + ' ' + prevLabel + ' · ' + price(other[point])
  }
  const previousValue = comparisonText()
  const delta = previousValue && point <= last ? spendingChange(series[point], other[point]) : null
  const axis = (value: number) =>
    value >= 1000000
      ? money(value / 1000000, false) + ' mn'
      : value >= 1000
        ? money(value / 1000, false) + ' bin'
        : money(value, false)
  return (
    <>
      <div className="plotframe">
        <div
          className="plot"
          ref={ref}
          role="slider"
          tabIndex={0}
          aria-label="Harcama grafiği"
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={point + 1}
          aria-valuetext={[major(point), currentValue, previousValue, delta?.label]
            .filter(Boolean)
            .join(' · ')}
          onPointerMove={(e) => focusIndex(e.clientX)}
          onPointerDown={(e) => focusIndex(e.clientX)}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') show(-1)
          }}
          onBlur={() => show(-1)}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
              e.preventDefault()
              show(
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? count - 1
                    : e.key === 'ArrowLeft'
                      ? Math.max(point - 1, 0)
                      : Math.min(count - 1, point + 1),
              )
            }
            if (e.key === 'Escape') show(-1)
          }}
        >
          {[4, 3, 2, 1, 0].map((i) => (
            <div key={i} className="gridline" style={{ bottom: i * 25 + '%' }}>
              <span>{axis((axisMax * i) / 4)}</span>
            </div>
          ))}
          {bars ? (
            <div className="histogram" data-compare={compare}>
              {dates.map((date, i) => (
                <div className="column" key={date} data-active={i === active}>
                  {compare && i < other.length && <i style={{ height: 100 - y(other[i]) + '%' }} />}
                  {i <= last && <b style={{ height: 100 - y(series[i]) + '%' }} />}
                </div>
              ))}
            </div>
          ) : (
            <>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="curve">
                <defs>
                  <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="var(--chart)" stopOpacity=".25" />
                    <stop offset="1" stopColor="var(--chart)" stopOpacity=".012" />
                  </linearGradient>
                </defs>
                <path
                  d={path(series) + ' L' + x(last) + ' 100 L' + x(0) + ' 100 Z'}
                  fill={'url(#' + id + ')'}
                />
                {compare && (
                  <path
                    d={path(other)}
                    fill="none"
                    stroke="var(--prev)"
                    strokeWidth="2.6"
                    strokeDasharray="5 7"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                <path
                  d={path(series)}
                  fill="none"
                  stroke="var(--chart)"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="end-dot" style={{ left: x(marker) + '%', top: y(series[marker]) + '%' }} />
            </>
          )}
          {[7, 4].map((n, i) => (
            <div className={i ? 'xlabels short' : 'xlabels long'} key={n}>
              {labels(n).map((j) => (
                <span style={{ left: x(j) + '%' }} key={j}>
                  {major(j)}
                </span>
              ))}
            </div>
          ))}
          {active >= 0 && (
            <>
              <div className="cross" style={{ left: x(point) + '%' }} />
              <div className="tip" style={x(point) < 50 ? { right: 0 } : { left: 0 }}>
                <strong>{major(point)}</strong>
                <span>{currentValue}</span>
                {previousValue && <small>{previousValue}</small>}
                {delta && <Difference delta={delta} unit={unit} />}
              </div>
            </>
          )}
        </div>
      </div>
      <div className={'legend' + (bars ? ' bars' : '')}>
        <span>
          <i />
          {label}
        </span>
        <button
          onClick={() => setCompare(!compare)}
          aria-pressed={compare}
          aria-label={prevLabel + (compare ? ' karşılaştırması' : ' karşılaştırmasını göster')}
        >
          {compare && <i />}
          {prevLabel}
          {!compare && <span>Göster</span>}
        </button>
      </div>
    </>
  )
}

export function Trend({ a, initial = 0 }: { a: Ctx; initial?: number }) {
  const [style, setStyle] = useState(initial)
  const { d } = a
  const [unit, setUnit] = useState(0)
  return (
    <Card className="trend">
      <div className="between">
        <h2>Toplam harcama</h2>
        <Seg
          label="Grafik türü"
          items={['Toplam', d.months >= 3 && days(d.start, d.until) > 62 ? 'Aylık' : 'Günlük']}
          value={style}
          onChange={setStyle}
        />
      </div>
      <Amount value={d.total} />
      <PeriodDifference
        current={d.total}
        previous={d.before}
        period={d.comparison}
        days={d.previousMonth && d.until < d.end ? Number(d.previousEnd.slice(-2)) : undefined}
        unit={unit}
        setUnit={setUnit}
        onDetails={() => a.open('compare')}
      />
      <Curve key={[a.person, d.start, d.end, d.until, style].join('/')} a={a} bars={!!style} unit={unit} />
    </Card>
  )
}

function Remaining({ a }: { a: Ctx }) {
  const { d } = a
  const hasBudget = d.budget > 0
  const hasDailyShare = hasBudget && d.daysLeft > 0
  const elapsed = days(d.start, d.until)
  const average = elapsed ? Math.round(d.total / elapsed) : 0
  const perEntry = d.rows.length ? d.total / d.rows.length : 0
  return (
    <div className="remaining">
      <div className="sky-art" aria-hidden="true">
        {a.prefs.theme === 'powder' ? <Petals /> : <Guilloche />}
        <GlassBank />
      </div>
      <div className="wallet-title">
        {hasBudget ? <Wallet size={21} /> : <ShoppingBag size={21} />}
        {!hasBudget ? 'İşlem başına' : d.left < 0 ? 'Bütçe aşımı' : 'Kalan bütçe'}
      </div>
      <Amount value={hasBudget ? Math.abs(d.left) : perEntry} />
      <button className="hero-detail" onClick={() => (hasBudget ? a.go('budget') : a.open('limits'))}>
        {hasBudget ? 'Bütçeye git' : 'Bütçe belirle'} <ArrowRight size={16} />
      </button>
      <div className="progress-group">
        {hasBudget ? (
          <>
            <div className="between">
              <span>{price(d.budget)} bütçe</span>
              <b>{percent(d.total / d.budget)} kullanıldı</b>
            </div>
            <div className="hero-meter">
              <div style={{ width: Math.min(100, (d.total / d.budget) * 100) + '%' }} />
            </div>
          </>
        ) : (
          <p>
            {a.person
              ? 'Aylık bütçe belirleyince kalan tutarı burada görebilirsin.'
              : 'Aile bütçesini görmek için herkesin aylık bütçesini belirle.'}
          </p>
        )}
      </div>
      <button className="perday" onClick={() => a.open('daily')}>
        <span className="coin">{hasDailyShare ? <Sun /> : <CalendarDays />}</span>
        <span className="grow">
          {hasDailyShare ? 'Günlük harcama payı' : 'Günlük ortalama'}
          <small>
            {hasDailyShare
              ? 'Bugün dahil ' + d.daysLeft + ' gün kaldı'
              : elapsed + ' gün · ' + d.rows.length + ' işlem'}
          </small>
        </span>
        <strong>{money(hasDailyShare ? d.daily : average)}</strong>
        <ChevronRight size={17} />
      </button>
    </div>
  )
}

const categoryColors = new Map(cats.map((cat, index) => [cat.name, index]))
export function Categories({ a }: { a: Ctx }) {
  const [selected, pick] = useState(-1)
  const { d } = a
  const parts = categoryBreakdown(d.rows).map(({ name, cents }, i) => {
    const base = 'var(--c' + (categoryColors.get(name) ?? i % 6) + ')'
    const shade = Math.floor(i / 6)
    const color = !shade
      ? base
      : 'color-mix(in srgb, ' +
        base +
        ', ' +
        (shade % 2 ? 'var(--ink)' : 'var(--solid)') +
        ' ' +
        (16 + (Math.floor((shade - 1) / 2) % 4) * 11) +
        '%)'
    const amount = cents / 100
    const share =
      !d.total || !amount ? '%0' : Math.abs(amount / d.total) < 0.001 ? '<%0,1' : percent(amount / d.total)
    return { name, amount, i, color, share }
  })
  const ringTotal = parts.reduce((n, c) => n + Math.max(0, c.amount), 0)
  let offset = 0
  const active = parts.find((c) => c.i === selected)
  return (
    <Card className="categories">
      <Head title="Kategoriler" action={() => a.open('categories')}>
        Tümü
      </Head>
      {parts.length ? (
        <div className="pie-layout">
          <div className="donut">
            <svg viewBox="0 0 240 240" aria-hidden="true">
              <circle r={95} cx={120} cy={120} fill="none" stroke="var(--soft)" strokeWidth={32} />
              {parts
                .filter((c) => c.amount > 0)
                .map((c) => {
                  const length = (100 * c.amount) / ringTotal
                  const gap = parts.length > 1 ? Math.min(0.65, length * 0.15) : 0
                  const at = offset
                  offset += length
                  const mid = ((at + length / 2) * Math.PI) / 50 - Math.PI / 2
                  return (
                    <circle
                      key={c.i}
                      r={95}
                      cx={120}
                      cy={120}
                      fill="none"
                      pathLength={100}
                      stroke={c.color}
                      strokeWidth={selected === c.i ? 42 : 34}
                      style={{
                        translate:
                          selected === c.i ? Math.cos(mid) * 5 + 'px ' + Math.sin(mid) * 5 + 'px' : '0px 0px',
                      }}
                      strokeDasharray={length - gap + ' ' + (100 - length + gap)}
                      strokeDashoffset={-at - gap / 2}
                      transform="rotate(-90 120 120)"
                      onMouseEnter={() => pick(c.i)}
                      onMouseLeave={() => pick(-1)}
                      onClick={() => a.go('activity', { category: c.name })}
                    />
                  )
                })}
            </svg>
            <div className="donut-copy">
              <b>{active ? active.share : d.rows.length}</b>
              <span>{active ? active.name : 'işlem'}</span>
            </div>
          </div>
          <div
            className="pie-list"
            key={[a.person, d.start, d.end].join('/')}
            role="region"
            aria-label="Kategori payları"
            tabIndex={parts.length > 5 ? 0 : undefined}
          >
            {parts.map((c) => (
              <button
                key={c.i}
                onMouseEnter={() => pick(c.i)}
                onMouseLeave={() => pick(-1)}
                onFocus={() => pick(c.i)}
                onBlur={() => pick(-1)}
                onClick={() => a.go('activity', { category: c.name })}
                title={c.name + ' (' + c.share + ')'}
              >
                <i style={{ background: c.color }} />
                <span className="grow">{c.name}</span>
                <em>({c.share})</em>
                <b>{price(c.amount)}</b>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Empty a={a} />
      )}
    </Card>
  )
}
function Empty({ a }: { a: Ctx }) {
  return (
    <div className="empty-message">
      <ShoppingBag />
      Bu seçimde harcama yok.
      <button className="link" onClick={() => a.open('period')}>
        Dönemi değiştir
      </button>
    </div>
  )
}
function Recent({ a }: { a: Ctx }) {
  return (
    <Card className="recent">
      <Head title="Son işlemler" action={() => a.go('activity')}>
        Tümü
      </Head>
      {a.d.rows.length ? (
        a.d.rows.slice(0, 4).map((r) => (
          <button className="list-row" onClick={() => a.open('entry', r.id)} key={r.id}>
            <Merchant entry={r} />
            <span className="grow">
              {r.name}
              <small>
                {categoryName(r)} · {r.date === today ? 'Bugün' : dateLabel(r.date)}
              </small>
            </span>
            {!a.person && <Avatar person={r.person} size={25} />}
            <strong>−{price(r.amount)}</strong>
          </button>
        ))
      ) : (
        <Empty a={a} />
      )}
    </Card>
  )
}
function Family({ a }: { a: Ctx }) {
  const { d, prefs } = a
  const hasTargets = !!a.person && prefs.targets[a.person].some((v) => v > 0)
  const title = !a.person ? 'Aile harcamaları' : hasTargets ? 'Kategorilere göre bütçe' : 'En çok harcananlar'
  return (
    <Card>
      <Head title={title} action={() => a.go('budget')}>
        Bütçe
      </Head>
      {a.person
        ? cats
            .map((_, i) => ({
              i,
              v: d.totals[i],
              limit: hasTargets ? prefs.targets[a.person][i] * d.months : d.total,
            }))
            .sort((a, b) => b.v - a.v)
            .slice(0, 3)
            .map(({ i, v, limit }) => (
              <button key={i} className="family-bar" onClick={() => a.go('activity', { cat: i })}>
                <span className="grow">
                  <span className="between">
                    {cats[i].name}
                    <b>{price(v)}</b>
                  </span>
                  {limit > 0 ? (
                    <span className="bar-track">
                      <i
                        style={{
                          width: Math.min(100, (v / limit) * 100) + '%',
                          background: cats[i].color,
                        }}
                      />
                    </span>
                  ) : (
                    <small>{hasTargets ? 'Hedef yok' : 'Harcama yok'}</small>
                  )}
                </span>
              </button>
            ))
        : people.slice(1).map((name, index) => {
            const i = index + 1
            return (
              <button className="family-bar" key={name} onClick={() => a.go('activity', { person: i })}>
                <Avatar person={i} size={40} />
                <span className="grow">
                  <span className="between">
                    {name}
                    <b>{price(d.shares[i])}</b>
                  </span>
                  <span className="bar-track">
                    <i
                      style={{
                        width: (d.total ? (100 * d.shares[i]) / d.total : 0) + '%',
                        background: 'var(--member-' + i + ')',
                      }}
                    />
                  </span>
                </span>
                <ChevronRight size={17} />
              </button>
            )
          })}
    </Card>
  )
}
function Upcoming({ a }: { a: Ctx }) {
  return (
    <Card>
      <Head title="Bekleyen taksitler" action={() => a.go('plans')}>
        Takvim
      </Head>
      {a.d.pending.length ? (
        a.d.pending.slice(0, 4).map((r) => (
          <button className="list-row" key={r.id} onClick={() => a.open('plan', r.planId)}>
            <span className="date-tile">
              {r.date.slice(-2)}
              <small>{dateLabel(r.date).split(' ')[1]}</small>
            </span>
            <span className="grow">
              {r.name}
              <small>
                {people[r.person]} · {r.note}
              </small>
            </span>
            <b>{price(r.amount)}</b>
          </button>
        ))
      ) : (
        <div className="empty-message">
          <CalendarDays />
          Bu dönemde bekleyen taksit yok.
          {a.live && (
            <button className="link" onClick={() => a.open('newPlan')}>
              Taksit ekle
            </button>
          )}
        </div>
      )}
    </Card>
  )
}

function Calendar({ a }: { a: Ctx }) {
  const { d } = a
  const [cursor, set] = useState(monthStart(d.until))
  const first = (toDate(cursor).getDay() + 6) % 7
  const list = Array.from({ length: days(cursor, monthEnd(cursor)) }, (_, i) => {
    const date = addDays(cursor, i)
    return { date, amount: sum(d.rows.filter((r) => r.date === date)) }
  })
  const top = Math.max(...list.map((x) => x.amount), 1)
  const [picked, focus] = useState('')
  const chosen = list.find((x) => x.date === picked) || list.find((x) => x.amount === top)
  return (
    <Card>
      <Head title={monthLabel(cursor)}>
        <div className="row">
          <button
            aria-label="Önceki ay"
            className="iconbtn"
            disabled={cursor <= d.start}
            onClick={() => set(plusMonth(cursor, -1))}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            aria-label="Sonraki ay"
            className="iconbtn"
            disabled={plusMonth(cursor, 1) > d.until}
            onClick={() => set(plusMonth(cursor, 1))}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </Head>
      <div className="month-grid">
        {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((x) => (
          <small key={x}>{x}</small>
        ))}
        {list.map(({ date, amount }, i) => {
          const inactive = date < d.start || date > d.until
          const shade = amount / top
          return (
            <button
              key={date}
              disabled={inactive}
              aria-label={dateLabel(date) + ' ' + price(amount)}
              aria-pressed={chosen?.date === date}
              style={{
                gridColumnStart: i === 0 ? first + 1 : undefined,
                background: inactive
                  ? 'transparent'
                  : 'color-mix(in srgb, var(--accent) ' + shade * 100 + '%, var(--soft))',
                color: shade > 0.65 ? 'var(--on-accent)' : undefined,
              }}
              onClick={() => focus(date)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      {chosen ? (
        <button className="choice" onClick={() => a.go('activity', { date: chosen.date })}>
          <span className="grow">{dateLabel(chosen.date)}</span>
          {price(chosen.amount)}
          <ChevronRight size={16} />
        </button>
      ) : (
        <small>Bu ayda harcama yok</small>
      )}
    </Card>
  )
}
function History({ a }: { a: Ctx }) {
  const end = a.d.until
  const periods = Array.from({ length: 6 }, (_, i) => plusMonth(end, i - 5))
  // Live expenses already include installments recorded in YNAB.
  const rows = a.live ? a.prefs.entries : [...a.prefs.entries, ...payments(a.prefs.plans)]
  const totalThrough = (m: string) =>
    sum(rows.filter((r) => (!a.person || r.person === a.person) && r.date >= monthStart(m) && r.date <= m))
  const amounts = periods.map(totalThrough)
  const max = Math.max(1, ...amounts)
  const [idx, choose] = useState(5)
  const [unit, setUnit] = useState(0)
  const previous = plusMonth(periods[idx], -1)
  return (
    <Card className="history-chart">
      <Head title="Son altı ay" />
      <p className="muted">Her ayın ilk {+end.slice(-2)} gününde yapılan harcamalar</p>
      <div className="months">
        {periods.map((m, i) => (
          <button
            key={m}
            onClick={() => choose(i)}
            aria-pressed={idx === i}
            aria-label={monthLabel(m) + ' ' + price(amounts[i])}
          >
            <b style={{ height: (amounts[i] / max) * 100 + '%' }} />
            <small>{dateLabel(m).split(' ')[1]}</small>
          </button>
        ))}
      </div>
      <div className="choice">
        <span className="grow">{monthLabel(periods[idx])}</span>
        {price(amounts[idx])}
      </div>
      <PeriodDifference
        current={amounts[idx]}
        previous={totalThrough(previous)}
        period={monthLabel(previous, false)}
        unit={unit}
        setUnit={setUnit}
      />
    </Card>
  )
}
const charts = [
  {
    id: 'flow',
    title: 'Günlük akış',
    icon: ChartColumnIncreasing,
    widget: DailyFlow,
    caption: 'Son 21 günü görebilirsin. Grafikte bir gün seçip aşağıdaki tutara dokunarak işlemleri aç.',
  },
  {
    id: 'race',
    title: 'Aile yarışı',
    icon: Flag,
    widget: FamilyRace,
    caption: 'Oynat’a dokunarak herkesin harcamalarının gün gün nasıl biriktiğini izle.',
  },
  {
    id: 'forecast',
    title: 'Tahmin konisi',
    icon: ChartSpline,
    widget: ForecastCone,
    caption: 'Hesaplama gününü değiştirerek dönem sonu tahmininin nasıl değiştiğini gör.',
  },
  {
    id: 'comparison',
    title: 'Akıllı karşılaştırma',
    icon: ArrowLeftRight,
    widget: SmartComparison,
    caption: 'Harcamaların en çok değiştiği kategorileri tutar ve yüzde farkıyla karşılaştır.',
  },
  {
    id: 'calendar',
    title: 'Harcama takvimi',
    icon: CalendarDays,
    widget: Calendar,
    caption: 'Renk belirginleştikçe harcama artar. Bir gün seçip işlemleri açabilirsin.',
  },
  {
    id: 'history',
    title: 'Altı aylık görünüm',
    icon: ChartColumn,
    widget: History,
    caption: 'Aynı tarihe kadar yapılan harcamaları karşılaştırmak için bir ay seç.',
  },
  {
    id: 'trend',
    title: 'Harcama eğrisi',
    icon: ChartNoAxesCombined,
    widget: Trend,
    caption:
      'Çizgi gün gün biriken harcamayı gösterir. Kesikli çizgiyi kapatmak için alttaki ay adına dokun.',
  },
  {
    id: 'cats',
    title: 'Kategori payları',
    icon: ChartPie,
    widget: Categories,
    caption: 'Daha büyük dilim daha çok harcama demek. Dilime dokununca işlemler açılır.',
  },
  {
    id: 'people',
    title: 'Bütçe dağılımı',
    icon: Users,
    widget: Family,
    caption: 'Aile görünümünde herkesin toplam içindeki payını, tek kişide kategori hedeflerini görürsün.',
  },
]
export function Lab({ a }: { a: Ctx }) {
  const [idx, set] = useState(
    Math.max(
      0,
      charts.findIndex((c) => c.id === a.prefs.pin),
    ),
  )
  const item = charts[idx],
    Widget = item.widget
  const pinned = a.prefs.pin === item.id
  return (
    <>
      <StoryStrip a={a} />
      <div className="lab-layout">
        <Card className="chart-options">
          <h2>Grafik seç</h2>
          {charts.map(({ icon: Icon, title, id }, i) => (
            <button className="choice" key={id} aria-pressed={i === idx} onClick={() => set(i)}>
              <Icon size={20} />
              {title}
              {a.prefs.pin === id && <Pin size={15} />}
            </button>
          ))}
        </Card>
        <div className="stack">
          <Widget a={a} />
          <div className="pin-controls">
            <p className="muted">{item.caption}</p>
            <button
              className="btn"
              onClick={() => {
                a.save({ pin: pinned ? '' : item.id })
                a.go('home')
                a.toast(pinned ? 'Özetten kaldırıldı' : 'Özette öne alındı')
              }}
            >
              {pinned ? <PinOff size={17} /> : <Pin size={17} />}
              {pinned ? 'Sabitlemeyi kaldır' : 'Özette öne al'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
export function StoryLink({ a }: { a: Ctx }) {
  return (
    <button className="storylink" onClick={() => a.open('story', 0)}>
      <span className="deck" aria-hidden="true">
        <i />
        <i />
        <i>
          <svg viewBox="0 0 16 16" width="13" height="13" fill="white">
            <path d="M4 2.4q0-1 1-.4l9 5.4q.9.6 0 1.2L5 14q-1 .6-1-.4Z" />
          </svg>
        </i>
      </span>
      Ayın hikâyesi
    </button>
  )
}
const cardChoices = [
  { key: 'recent', title: 'Son işlemler', widget: Recent },
  { key: 'categories', title: 'Kategoriler', widget: Categories },
  { key: 'family', title: 'Aile ve kişi dağılımı', widget: Family },
  { key: 'upcoming', title: 'Bekleyen taksitler', widget: Upcoming },
]
function arrangedCards(prefs: Ctx['prefs']) {
  const order = prefs.arrangement
  if (!order || order.length !== cardChoices.length || !cardChoices.every((c) => order.includes(c.key)))
    return cardChoices
  return [...cardChoices].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
}
export function ArrangeCards({ a }: { a: Ctx }) {
  const [items, set] = useState(() => arrangedCards(a.prefs))
  function move(i: number, dir: number) {
    const copy = items.slice()
    copy.splice(i + dir, 0, ...copy.splice(i, 1))
    set(copy)
  }
  return (
    <div className="stack">
      <p className="muted">Bütçe ve ana grafik üstte kalır. Altındaki kartları istediğin sıraya al.</p>
      <div aria-live="polite">
        {items.map((c, i) => (
          <div key={c.key} className="row order-item">
            <span className="muted">{i + 1}</span>
            <b className="grow">{c.title}</b>
            <button
              className="iconbtn"
              disabled={!i}
              aria-label={c.title + ' yukarı'}
              onClick={() => move(i, -1)}
            >
              <ArrowUp size={17} />
            </button>
            <button
              className="iconbtn"
              disabled={i === items.length - 1}
              aria-label={c.title + ' aşağı'}
              onClick={() => move(i, 1)}
            >
              <ArrowDown size={17} />
            </button>
          </div>
        ))}
      </div>
      <div className="between">
        <button className="link" onClick={() => set(cardChoices)}>
          Varsayılana dön
        </button>
        <button
          className="btn primary"
          onClick={() => {
            a.save({ arrangement: items.map((c) => c.key) })
            a.close()
            a.toast('Kart sırası güncellendi')
          }}
        >
          Uygula
        </button>
      </div>
    </div>
  )
}
export function ArrangeButton({ a }: { a: Ctx }) {
  return (
    <button
      className="btn order-btn"
      title="Kartları sırala"
      aria-label="Kartları sırala"
      onClick={() => a.open('arrange')}
    >
      <LayoutGrid size={18} />
    </button>
  )
}

export function Dashboard({ a }: { a: Ctx }) {
  const chosen = charts.find((c) => c.id === a.prefs.pin)
  const Primary = chosen?.widget || Trend
  const blocks = arrangedCards(a.prefs)
    .map((c) => c.widget)
    .filter((B) => B !== Primary)
  if (Primary !== Trend) blocks.unshift(Trend)
  return (
    <div className={Primary === Trend ? 'dashboard arranged' : 'dashboard'}>
      <Primary a={a} />
      <Remaining a={a} />
      {blocks.map((B) => (
        <B key={B.name} a={a} />
      ))}
    </div>
  )
}
