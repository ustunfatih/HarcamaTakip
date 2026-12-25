import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronRight, CircleHelp, Pause, Play, RotateCcw, Users } from 'lucide-react'
import { Difference, UnitSwitch } from './Difference'
import { Avatar, Card, Switch } from './ui'
import { cats, dateLabel, money, people, price } from './model'
import { compareCategories, familyFrames, flowStats, forecastBand } from './lab-math'
import type { Ctx } from './types'
import './lab-charts.css'

type Props = { a: Ctx }
const scope = ({ d, person }: Ctx) => [d.start, d.until, d.end, person].join('/')
const range = (start: string, end: string, year = false) =>
  start === end ? dateLabel(start, year) : dateLabel(start) + ' – ' + dateLabel(end, year)

function EmptyChart({ a, text }: Props & { text: string }) {
  return (
    <div className="empty-message">
      {text}
      <button className="link" onClick={() => a.open('period')}>
        Dönemi değiştir
      </button>
    </div>
  )
}

export function DailyFlow({ a }: Props) {
  return (
    <Card className="lab4">
      <Flow key={scope(a)} a={a} />
    </Card>
  )
}

function Flow({ a }: Props) {
  const [index, setIndex] = useState<number>()
  const { shown, limit, above } = useMemo(() => flowStats(a.d), [a.d])
  const last = shown.length - 1
  const day = shown[index ?? last]
  const planned = a.d.budget > 0
  if (!day || !a.d.rows.length)
    return (
      <>
        <h2>Günlük akış</h2>
        <EmptyChart a={a} text="Bu dönemde harcama yok." />
      </>
    )
  const max = Math.max(limit, ...shown.map((row) => row.amount), 0.01)
  const diff = Math.round((day.amount - limit) * 100) / 100
  const title = planned ? 'Günlük bütçe' : 'Günlük ortalama'
  const summary =
    diff === 0
      ? planned
        ? 'Bütçeye eşit'
        : 'Ortalamaya eşit'
      : price(Math.abs(diff)) + (diff > 0 ? ' üstünde' : ' altında')
  return (
    <>
      <div className="lab4-head">
        <h2>Günlük akış</h2>
        <small>{range(shown[0].date, shown[last].date)}</small>
      </div>
      <div className="lab4-metrics">
        <div>
          <small>{title}</small>
          <strong>{price(limit)}</strong>
        </div>
        <div>
          <small>{planned ? 'Bütçeyi aşan gün' : 'Ortalamanın üstü'}</small>
          <b>
            {above} / {shown.length} gün
          </b>
        </div>
      </div>
      <div className="lab4-flow" data-planned={planned}>
        {shown.map((item) => (
          <span key={item.date} data-active={item === day} data-over={item.amount > limit}>
            <i style={{ height: (limit / max) * 100 + '%' }} />
            <b style={{ height: (item.amount ? Math.max((item.amount / max) * 100, 2) : 0) + '%' }} />
          </span>
        ))}
        <em style={{ bottom: (limit / max) * 100 + '%' }} />
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={index ?? last}
          aria-label="Günlük harcama"
          aria-valuetext={dateLabel(day.date) + ', ' + price(day.amount) + ', ' + summary}
          disabled={!last}
          onChange={(e) => setIndex(+e.target.value)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return
            const rect = e.currentTarget.getBoundingClientRect()
            setIndex(
              Math.min(last, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * shown.length))),
            )
          }}
        />
      </div>
      <div className="lab4-key">
        <span>
          <i className="ghost" />
          {title}
        </span>
        <span>
          <i />
          Harcama
        </span>
        <span>
          <i className={planned ? 'over' : 'high'} />
          {planned ? 'Bütçe üstü' : 'Ortalama üstü'}
        </span>
      </div>
      <button className="choice lab4-day" onClick={() => a.go('activity', { date: day.date })}>
        <span className="grow">
          {dateLabel(day.date)}
          <small>{summary}</small>
        </span>
        <b>{price(day.amount)}</b>
        <ChevronRight size={18} />
      </button>
    </>
  )
}

export function FamilyRace({ a }: Props) {
  return (
    <Card className="lab4">
      <Race key={scope(a)} a={a} />
    </Card>
  )
}

function Race({ a }: Props) {
  const frames = useMemo(() => familyFrames(a.d, a.prefs, a.live), [a.d, a.prefs, a.live])
  const last = frames.length - 1
  const [index, setIndex] = useState(last)
  const [playing, setPlaying] = useState(false)
  const frame = frames[index]
  useEffect(() => {
    if (!playing) return
    if (index >= last) {
      setPlaying(false)
      return
    }
    const id = window.setTimeout(() => setIndex(index + 1), Math.min(330, Math.max(100, 14000 / last)))
    return () => window.clearTimeout(id)
  }, [playing, index, last])
  const head = (
    <div className="lab4-head">
      <h2>Aile yarışı</h2>
      <span className="lab4-all">
        <Users size={16} />
        Tüm aile
      </span>
    </div>
  )
  if (!frame || !frames[last].ranking[0].total)
    return (
      <>
        {head}
        <EmptyChart a={a} text="Bu dönemde aile harcaması yok." />
      </>
    )
  const max = frame.ranking[0].total || 1
  return (
    <>
      {head}
      <div className="lab4-race-date">{range(a.d.start, frame.date)}</div>
      <div className="lab4-race" role="list" aria-label="Biriken aile harcamaları">
        {frame.ranking.map(({ id, total }, rank) => (
          <div role="listitem" key={id} style={{ transform: 'translateY(' + rank * 100 + '%)' }}>
            <Avatar person={id} size={38} />
            <div className="grow">
              <div className="lab4-head">
                <span>{people[id]}</span>
                <b>{price(total)}</b>
              </div>
              <div className="lab4-track">
                <i
                  style={{
                    background: 'var(--member-' + id + ')',
                    transform: 'scaleX(' + total / max + ')',
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      {last > 0 && (
        <div className="lab4-controls">
          <button
            className="btn primary"
            onClick={() => {
              if (index === last) setIndex(0)
              setPlaying(index === last || !playing)
            }}
          >
            {index === last ? (
              <>
                <RotateCcw size={16} />
                Oynat
              </>
            ) : playing ? (
              <>
                <Pause size={16} />
                Duraklat
              </>
            ) : (
              <>
                <Play size={16} />
                Sürdür
              </>
            )}
          </button>
          <input
            className="lab4-range"
            type="range"
            min={0}
            max={last}
            value={index}
            aria-label="Aile yarışında gün seç"
            aria-valuetext={dateLabel(frame.date, true)}
            onChange={(e) => {
              setPlaying(false)
              setIndex(+e.target.value)
            }}
          />
          <b>{dateLabel(frame.date)}</b>
        </div>
      )}
    </>
  )
}

export function ForecastCone({ a }: Props) {
  return (
    <Card className="lab4">
      <Cone key={scope(a)} a={a} />
    </Card>
  )
}

function Cone({ a }: Props) {
  const { d } = a
  const [cutoff, choose] = useState<number>()
  const [showBudget, setBudget] = useState(true)
  const data = useMemo(() => forecastBand(d, cutoff), [d, cutoff])
  const heading = (
    <div className="lab4-head">
      <h2>Tahmin konisi</h2>
      <small>{d.daysLeft ? 'Dönem sonu' : 'Geçmişe bakış'}</small>
    </div>
  )
  if (!data || !d.rows.length)
    return (
      <>
        {heading}
        <EmptyChart
          a={a}
          text={
            !d.rows.length
              ? 'Bu dönemde harcama yok.'
              : 'Tahmin için en az iki gün geçmeli ve dönemde en az bir gün kalmalı.'
          }
        />
      </>
    )
  const { actual, fan, count, totalDays, asOf, last } = data
  const final = fan[fan.length - 1]
  const budget = showBudget ? d.budget : 0
  const max = Math.max(final.high, budget, 1)
  const x = (i: number) => (100 * i) / (totalDays - 1)
  const y = (v: number) => 98 - (92 * v) / max
  const path = (values: number[], start = 0) => values.map((v, i) => x(start + i) + ',' + y(v))
  const upper = path(
    fan.map((p) => p.high),
    count - 1,
  )
  const lower = path(
    fan.map((p) => p.low),
    count - 1,
  ).reverse()
  const estimate = money(Math.round(final.mean))
  const span = money(Math.round(final.low)) + ' – ' + money(Math.round(final.high))
  return (
    <>
      {heading}
      <div className="lab4-metrics">
        <div>
          <small>{dateLabel(d.end)} tahmini</small>
          <strong>{estimate}</strong>
        </div>
        <div>
          <small>Tahmini aralık</small>
          <b>{span}</b>
        </div>
      </div>
      <div className="lab4-cone">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={
            dateLabel(asOf) + ' itibarıyla dönem sonu tahmini ' + estimate + ', tahmini aralık ' + span
          }
        >
          <polygon points={[...upper, ...lower].join(' ')} />
          {!!budget && <line className="lab4-cap" x1={0} x2={100} y1={y(budget)} y2={y(budget)} />}
          <polyline points={path(actual).join(' ')} />
          <polyline
            className="lab4-projection"
            points={path(
              fan.map((p) => p.mean),
              count - 1,
            ).join(' ')}
          />
        </svg>
        <i className="lab4-point" style={{ left: x(count - 1) + '%', top: y(actual[count - 1]) + '%' }} />
      </div>
      <div className="lab4-axis">
        <small>{dateLabel(d.start)}</small>
        <small>{dateLabel(d.end)}</small>
      </div>
      <div className="lab4-key">
        <span>
          <i />
          Harcama
        </span>
        <span>
          <i className="projected" />
          Tahmin
        </span>
        {d.budget > 0 && (
          <button aria-pressed={showBudget} onClick={() => setBudget(!showBudget)}>
            <i className="budget" />
            Bütçe {price(d.budget)}
          </button>
        )}
      </div>
      <div className="lab4-controls">
        <span>Hesaplama günü</span>
        {last > 2 && (
          <input
            className="lab4-range"
            type="range"
            min={2}
            max={last}
            aria-label="Tahminin hesaplandığı gün"
            value={count}
            aria-valuetext={dateLabel(asOf, true)}
            onChange={(e) => choose(+e.target.value)}
          />
        )}
        <b>{dateLabel(asOf)}</b>
      </div>
      <details className="lab4-help">
        <summary>
          <CircleHelp size={16} />
          Tahmin nasıl hesaplanıyor?
        </summary>
        <p>
          İlk {count} günün günlük ortalamasını kalan {totalDays - count} güne uyguladık. Boyalı alan günlük
          harcamalarındaki değişime göre genişler. Gerçek tutar bu aralığın dışında kalabilir.
        </p>
        {d.daysLeft === 0 && <p>Dönem sonunda {price(d.total)} harcandı.</p>}
      </details>
    </>
  )
}

export function SmartComparison({ a }: Props) {
  const { d } = a
  const [marked, setMarked] = useState(true)
  const [unit, setUnit] = useState(0)
  const all = compareCategories(d)
  const rows = all.filter((row) => !marked || row.marked)
  const year = d.previousStart.slice(0, 4) !== d.start.slice(0, 4)
  const heading = <h2>Akıllı karşılaştırma</h2>
  if (!d.prev.length)
    return (
      <Card className="lab4">
        {heading}
        <EmptyChart a={a} text="Önceki dönemde karşılaştırılacak harcama yok." />
      </Card>
    )
  return (
    <Card className="lab4">
      <div className="lab4-head">
        {heading}
        {!!rows.length && <UnitSwitch unit={unit} setUnit={setUnit} />}
      </div>
      <div className="lab4-dates">
        <span>{range(d.previousStart, d.previousEnd, year)}</span>
        <ArrowRight size={15} />
        <span>{range(d.start, d.until, year)}</span>
      </div>
      <Switch label="En az %15 değişenler ve yeniler" on={marked} change={setMarked} />
      {rows.length ? (
        <>
          <div className="lab4-table lab4-labels" aria-hidden="true">
            <span>Kategori</span>
            <span>Önceki</span>
            <span>Bu dönem</span>
            <span>Fark</span>
          </div>
          {rows.map((row) => {
            const { id, previous, current } = row
            const category = cats[id]
            const content = (
              <>
                <span className="lab4-category">
                  <i style={{ background: category.color }} />
                  {category.name}
                </span>
                <span className="lab4-previous">{price(previous)}</span>
                <b className="lab4-current">
                  <ArrowRight size={13} />
                  {price(current)}
                </b>
                <Difference delta={row} unit={unit} />
              </>
            )
            const label =
              category.name +
              ', önceki dönem ' +
              price(previous) +
              ', bu dönem ' +
              price(current) +
              ', ' +
              (row.rate ? row.label : row.amount + ' yeni harcama')
            return current > 0 ? (
              <button
                key={id}
                className="lab4-table"
                aria-label={label}
                onClick={() => a.go('activity', { cat: id })}
              >
                {content}
              </button>
            ) : (
              <div key={id} className="lab4-table" role="group" aria-label={label}>
                {content}
              </div>
            )
          })}
        </>
      ) : (
        <div className="empty-message">
          Bu ölçüde değişen kategori yok.
          <button className="link" onClick={() => setMarked(false)}>
            Tümünü göster
          </button>
        </div>
      )}
    </Card>
  )
}
