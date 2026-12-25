import { useEffect, useRef, useState, useLayoutEffect, type ReactNode } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Pencil, Plus, UsersRound } from 'lucide-react'
import {
  addDays,
  currencySymbol,
  categoryName,
  cats,
  dateLabel,
  monthStart,
  parsePrice,
  timeline,
  people,
  plusMonth,
  price as format,
  statement,
  lastDayCut,
  targetSum,
  updatedBudget,
  sum,
  today,
  toDate,
} from './model'
import type { Ctx, Entry, Plan } from './types'
import { Avatar, Card, Seg } from './ui'
import { Merchant } from './Activity'
import './planning.css'

type Props = { a: Ctx }
const personIds = people.map((_, p) => p).slice(1)
const monthName = (iso: string, short = false) =>
  toDate(iso).toLocaleDateString('tr-TR', short ? { month: 'short' } : { month: 'long', year: 'numeric' })
const ratio = (n: number, limit: number) => (limit > 0 ? Math.min(1, n / limit) : 0)
const cents = (value: number) => Math.round(value * 100) / 100
const tone = (color: string) => ({ '--pl-color': color }) as CSSProperties

function Track({ value, limit, color }: { value: number; limit: number; color: string }) {
  return (
    <span aria-hidden="true" className="pl-track" style={tone(color)}>
      <span style={{ width: ratio(value, limit) * 100 + '%' }} />
    </span>
  )
}

function CategoryIcon({ id }: { id: number }) {
  const { icon: Icon, color } = cats[id]
  return (
    <span className="pl-icon" style={tone(color)}>
      <Icon size={20} />
    </span>
  )
}

function Balance({ a }: Props) {
  const { d } = a
  const pending = d.pending.length > 0 && (
    <button className="pl-notice" onClick={() => a.go('plans')}>
      <CalendarDays size={18} />
      <span>Bekleyen taksitler</span>
      <b>{format(sum(d.pending))}</b>
      <ChevronRight size={16} />
    </button>
  )
  if (!d.budget)
    return (
      <Card className="pl-balance stack">
        <h2>Bütçe durumu</h2>
        <div className="pl-gauge-info">
          <span className="muted">Bu dönemde harcanan</span>
          <strong>{format(d.total)}</strong>
          <p className="muted">
            {a.person
              ? 'Kalan tutarı ve günlük payı görmek için aylık bütçe belirle.'
              : 'Her kişiye bir aylık bütçe belirlediğinde aile toplamını ve kalan tutarı görebilirsin.'}
          </p>
        </div>
        <button className="btn primary" onClick={() => a.open('limits')}>
          <Plus size={17} />
          Bütçe belirle
        </button>
        {pending}
      </Card>
    )
  const progress = ratio(d.total, d.budget)
  const overdue = d.left < 0
  const used = Math.round((100 * d.total) / d.budget)
  return (
    <Card className="pl-balance">
      <div className="between">
        <h2>Bütçe durumu</h2>
        <button className="iconbtn" onClick={() => a.open('limits')} aria-label="Bütçe ayarları">
          <Pencil size={17} />
        </button>
      </div>
      <div className="pl-gauge-wrap" style={tone(overdue ? 'var(--red)' : 'var(--accent)')}>
        <div className="pl-gauge">
          <svg viewBox="0 0 128 128" aria-hidden="true">
            <circle cx="64" cy="64" r="55" stroke="var(--soft)" />
            {progress > 0 && (
              <circle
                cx="64"
                cy="64"
                r="55"
                pathLength="100"
                stroke="var(--pl-color)"
                strokeDasharray={progress * 100 + ' 100'}
                strokeLinecap="round"
                transform="rotate(-90 64 64)"
              />
            )}
          </svg>
          {used >= 1000 ? (
            <div>Bütçe aşıldı</div>
          ) : (
            <div>
              <strong>%{used}</strong>
              <span>harcandı</span>
            </div>
          )}
        </div>
        <div className="pl-gauge-info">
          <span className="muted">{overdue ? 'Bütçe aşımı' : 'Kalan bütçe'}</span>
          <strong className={overdue ? 'pl-alert' : ''}>{format(Math.abs(d.left))}</strong>
          <span className="muted">Harcanan / Bütçe</span>
          <b>
            {format(d.total)} <span className="muted">/ {format(d.budget)}</span>
          </b>
        </div>
      </div>
      {pending}
    </Card>
  )
}

function Members({ a }: Props) {
  const { d, prefs, person } = a
  return (
    <Card className="pl-members">
      <h2>{person ? 'Kişisel bütçe' : 'Aile bütçesi'}</h2>
      {(person ? [person] : personIds).map((p) => {
        const spent = d.shares[p]
        const limit = cents(prefs.limits[p] * d.months)
        return (
          <button key={p} className="pl-list-row" onClick={() => a.open('limits', p)}>
            <Avatar person={p} size={40} />
            <span className="pl-expand">
              <span className="pl-pair">
                <b>{people[p]}</b>
                <span className="pl-amount">
                  {format(spent)} {limit > 0 && <span className="muted">/ {format(limit)}</span>}
                </span>
              </span>
              {limit > 0 ? (
                <Track value={spent} limit={limit} color={spent > limit ? 'var(--red)' : 'var(--accent)'} />
              ) : (
                <span className="pl-sub">Bütçe belirle</span>
              )}
            </span>
            <Pencil className="muted" size={15} />
          </button>
        )
      })}
      {person > 0 && (
        <button className="pl-list-row" onClick={() => a.open('limits', person)}>
          <span className="pl-icon">
            <CalendarDays size={20} />
          </span>
          <span className="pl-expand">
            <b>Ekstre kesimi</b>
            <span className="pl-sub">
              {prefs.cuts[person] === lastDayCut
                ? 'Her ayın son günü'
                : 'Her ayın ' + prefs.cuts[person] + '. günü'}
            </span>
          </span>
          <Pencil className="muted" size={15} />
        </button>
      )}
    </Card>
  )
}

function CategoryTargets({ a }: Props) {
  const { d, prefs, person } = a
  const ids = person ? [person] : personIds
  return (
    <Card className="pl-goals">
      <div className="between">
        <h2>Kategori hedefleri</h2>
        <button
          className="iconbtn"
          aria-label="Kategori hedeflerini düzenle"
          onClick={() => a.open('limits', person)}
        >
          <Pencil size={17} />
        </button>
      </div>
      <div className="pl-sub">
        {a.live && !person
          ? 'Bir kategoriye herkes için hedef girince aile toplamı görünür.'
          : 'Harcanan tutar / Dönem hedefi'}
      </div>
      <div className="pl-goal-list">
        {cats.map(({ name, color }, c) => {
          const incomplete = a.live && ids.some((p) => !prefs.targets[p][c])
          const target = incomplete
            ? 0
            : cents(ids.reduce((acc, p) => acc + prefs.targets[p][c], 0) * d.months)
          const amount = d.totals[c]
          const over = target > 0 && amount > target
          return (
            <button key={c} className="pl-list-row" onClick={() => a.go('activity', { cat: c })}>
              <CategoryIcon id={c} />
              <span className="pl-expand">
                <span className="pl-pair">
                  <b>{name}</b>
                  <span className="pl-amount">
                    {format(amount)} <span className="muted">/ {target ? format(target) : 'Hedef yok'}</span>
                  </span>
                </span>
                {target > 0 && <Track value={amount} limit={target} color={color} />}
                {over && <span className="pl-sub pl-alert">Hedef {format(amount - target)} aşıldı</span>}
              </span>
              <ChevronRight className="muted" size={17} />
            </button>
          )
        })}
      </div>
    </Card>
  )
}

export function Budget({ a }: Props) {
  return (
    <div className="pl-grid pl-budget">
      <Balance a={a} />
      <CategoryTargets a={a} />
      <Members a={a} />
    </div>
  )
}

function PlanChart({
  months,
  index,
  choose,
}: {
  months: { date: string; amount: number }[]
  index: number
  choose: (n: number) => void
}) {
  const max = Math.max(1, ...months.map((m) => m.amount))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const area = ref.current
    const bar = area?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if (
      area &&
      bar &&
      (bar.offsetLeft < area.scrollLeft ||
        bar.offsetLeft + bar.offsetWidth > area.scrollLeft + area.clientWidth)
    ) {
      area.scrollLeft = bar.offsetLeft + (bar.offsetWidth - area.clientWidth) / 2
    }
  }, [index, months.length])
  return (
    <div className="pl-chart" ref={ref} role="group" aria-label="Aylara göre taksit toplamı">
      {months.map(({ date, amount }, i) => (
        <button
          key={date}
          aria-pressed={i === index}
          onClick={() => choose(i)}
          title={monthName(date) + ' · ' + format(amount)}
          aria-label={monthName(date) + ', ' + format(amount)}
        >
          <span className="pl-column">
            {amount > 0 && <span style={{ height: (amount / max) * 100 + '%' }} />}
          </span>
          {monthName(date, true)}
        </button>
      ))}
    </div>
  )
}

function PaymentStatus({ date }: { date: string }) {
  return date <= today ? (
    <span className="pl-paid">
      <Check size={14} />
      Ödendi
    </span>
  ) : (
    <span className="pl-sub">Bekliyor</span>
  )
}

type Timelines = Props & { list: ReturnType<typeof timeline>[] }

function Source() {
  return <span className="pl-source">YNAB</span>
}

function FiveRows({ label, children }: { label: string; children: ReactNode[] }) {
  const box = useRef<HTMLDivElement>(null)
  const scrollable = children.length > 5
  useLayoutEffect(() => {
    const el = box.current!
    if (!scrollable) {
      el.style.removeProperty('max-height')
      return
    }
    const rows = Array.from(el.children).slice(0, 5)
    const measure = () => {
      el.style.maxHeight =
        Math.ceil(rows.reduce((n, row) => n + row.getBoundingClientRect().height, 0)) + 'px'
    }
    measure()
    const observer = new ResizeObserver(measure)
    rows.forEach((row) => observer.observe(row))
    return () => observer.disconnect()
  }, [children, scrollable])
  return (
    <div
      className="pl-scroll"
      ref={box}
      role="region"
      aria-label={label}
      tabIndex={scrollable ? 0 : undefined}
    >
      {children}
    </div>
  )
}

function Schedule({ a, list }: Timelines) {
  const [horizon, setHorizon] = useState(0)
  // Keep YNAB's payments due today visible, even on the last day of the month.
  const start = monthStart(a.live ? today : a.d.until)
  const ledger = list.flatMap(({ imported, due, all }) => (a.live || imported ? due : all))
  const months = Array.from({ length: horizon ? 12 : 6 }, (_, i) => {
    const date = plusMonth(start, i)
    const rows = ledger
      .filter((t) => t.date.startsWith(date.slice(0, 7)))
      .sort((l, r) => l.date.localeCompare(r.date))
    return { date, rows, amount: sum(rows) }
  })
  const [index, choose] = useState(() =>
    a.live
      ? Math.max(
          0,
          months.findIndex((m) => m.rows.length),
        )
      : 0,
  )
  const selected = months[index]
  const pending = selected.rows.filter((t) => t.scheduled || t.date > today)
  return (
    <>
      <Card className="pl-forecast">
        <div className="pl-pair">
          <h2>{a.live ? 'Gelecek ödemeler' : 'Ödeme takvimi'}</h2>
          <Seg
            label="Takvim uzunluğu"
            items={['6 ay', '12 ay']}
            value={horizon}
            onChange={(n) => {
              setHorizon(n)
              if (!n && index >= 6) choose(0)
            }}
          />
        </div>
        <div className="pl-total-line" aria-live="polite">
          <strong>{format(selected.amount)}</strong>
          <span className="muted">{monthName(selected.date)}</span>
        </div>
        <PlanChart months={months} index={index} choose={choose} />
        <div className="pl-pair pl-chart-sum">
          <span className="muted">
            {months.length} aylık {a.live ? 'tahmin' : 'taksit toplamı'}
          </span>
          <b>{format(sum(months))}</b>
        </div>
      </Card>
      <Card className="pl-month">
        <div className="pl-pair">
          <h2>{monthName(selected.date)}</h2>
          <div className="row">
            <button
              className="iconbtn"
              disabled={!index}
              aria-label="Önceki ödeme ayı"
              onClick={() => choose(index - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              className="iconbtn"
              disabled={index === months.length - 1}
              aria-label="Sonraki ödeme ayı"
              onClick={() => choose(index + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        {selected.rows.length > 0 ? (
          <>
            <div className="pl-sub">
              {pending.length ? format(sum(pending)) + ' ödeme kaldı' : 'Tüm taksitler ödendi'}
            </div>
            <FiveRows key={selected.date} label={monthName(selected.date) + ' taksitleri'}>
              {selected.rows.map((t) => (
                <PaymentRow key={t.id} a={a} t={t} />
              ))}
            </FiveRows>
          </>
        ) : (
          <div className="pl-empty">
            <CalendarDays size={28} />
            Bu ay taksit yok.
          </div>
        )}
      </Card>
    </>
  )
}

function PaymentRow({ a, t }: Props & { t: Entry }) {
  return (
    <button className="pl-list-row" onClick={() => a.open('plan', t.planId)}>
      <span className="pl-date">
        <b>{Number(t.date.slice(-2))}</b>
        {monthName(t.date, true)}
      </span>
      <span className="pl-expand">
        <b>{t.name}</b>
        <span className="pl-meta">
          {t.scheduled && <Source />}
          <span>{people[t.person]}</span>
        </span>
        {(a.live || t.scheduled) && <span className="pl-sub">{t.note}</span>}
      </span>
      <span className="pl-right">
        <b>{format(t.amount)}</b>
        {t.scheduled || a.live ? (
          <span className="pl-sub">{t.date === today ? 'Bugün' : 'Planlandı'}</span>
        ) : (
          <PaymentStatus date={t.date} />
        )}
      </span>
      <ChevronRight className="muted" size={16} />
    </button>
  )
}

function PlanList({ a, list }: Timelines) {
  const total = list.reduce((n, item) => n + item.remaining, 0)
  return (
    <Card className="pl-plan-list">
      <h2>Taksit planları</h2>
      <div className="pl-sub">
        {a.live
          ? 'Planlı ödemeler toplamı · ' + format(total)
          : 'Bugün itibarıyla ' + format(total) + ' kaldı'}
      </div>
      {list.length ? (
        <FiveRows key={a.person} label="Taksit planları">
          {list.map(({ plan: p, imported, due, remaining, countLeft, partial }) => (
            <button className="pl-list-row" key={p.id} onClick={() => a.open('plan', p.id)}>
              <Merchant entry={p} />
              <span className="pl-expand">
                <span className="pl-pair">
                  <b>{p.name}</b>
                  {a.live || imported ? (
                    <b>{format(remaining)}</b>
                  ) : (
                    <b>
                      {format(p.amount)} <span className="muted">/ ay</span>
                    </b>
                  )}
                </span>
                {a.live || imported ? (
                  <>
                    <span className="pl-meta">
                      {imported && <Source />}
                      <span>
                        {people[p.person]}
                        {p.account && ' · ' + p.account}
                      </span>
                    </span>
                    <span className="pl-pair pl-sub">
                      {due.length ? (
                        <>
                          <span>
                            {dateLabel(due[0].date)} · {due[0].note}
                          </span>
                          <span>{countLeft} taksit kaldı</span>
                        </>
                      ) : (
                        <span>Bekleyen taksit yok</span>
                      )}
                    </span>
                    {partial && (
                      <span className="pl-sub">Tutar, tarihi belli olan {due.length} ödemeyi kapsıyor.</span>
                    )}
                  </>
                ) : (
                  <>
                    <Track
                      value={p.count - due.length}
                      limit={p.count}
                      color={!due.length ? 'var(--green)' : 'var(--accent)'}
                    />
                    <span className="pl-pair pl-sub">
                      <span>{people[p.person]}</span>
                      <span>
                        {!due.length ? 'Tamamlandı' : p.count - due.length + ' / ' + p.count + ' ödendi'}
                      </span>
                    </span>
                  </>
                )}
              </span>
              <ChevronRight size={17} className="muted" />
            </button>
          ))}
        </FiveRows>
      ) : (
        <div className="pl-empty">
          Henüz taksit planı yok.
          <button className="btn" onClick={() => a.open('newPlan')}>
            <Plus size={18} />
            Taksit ekle
          </button>
        </div>
      )}
    </Card>
  )
}

export function Plans({ a }: Props) {
  const list = a.prefs.plans
    .filter((p) => !a.person || p.person === a.person)
    .map(timeline)
    .sort((l, r) => r.remaining - l.remaining)
  if (a.live && !list.length)
    return (
      <Card>
        <div className="pl-empty" style={{ textAlign: 'center' }}>
          <CalendarDays size={32} />
          <h2>Henüz taksit planı yok</h2>
          <p>
            YNAB’da aile rengiyle işaretlenmiş planlı ödemelerin notunda 3/12 gibi bir taksit bilgisi varsa
            burada görünür.
          </p>
          <button className="link" onClick={() => a.open('sync')}>
            Son aktarımı kontrol et
          </button>
          <button className="btn primary" onClick={() => a.open('newPlan')}>
            <Plus size={18} />
            Taksit ekle
          </button>
        </div>
      </Card>
    )
  return (
    <div className="pl-grid pl-plans">
      <Schedule key={a.d.end + '-' + a.person} a={a} list={list} />
      <PlanList a={a} list={list} />
    </div>
  )
}

function Details({ a, plan: p }: Props & { plan: Plan }) {
  const [confirm, setConfirm] = useState(false)
  const { all, imported, due, remaining, countLeft, partial } = timeline(p)
  const forecast = a.live || imported
  const paid = all.length - due.length
  return (
    <div className="pl-form stack">
      <div className="row">
        <Merchant entry={p} />
        <div className="pl-expand">
          <h2>{p.name}</h2>
          <div className="pl-sub">
            {people[p.person]} · {categoryName(p)}
          </div>
          {imported && (
            <div className="pl-meta">
              <Source />
              <span>{p.account}</span>
            </div>
          )}
        </div>
      </div>
      <div className="pl-summary">
        {!forecast && (
          <div className="pl-pair">
            <span>Toplam tutar</span>
            <b>{format(sum(all))}</b>
          </div>
        )}
        <div className="pl-pair">
          <span>{partial ? 'Tarihi belli ödemeler' : forecast ? 'Ödenecek toplam' : 'Kalan tutar'}</span>
          <b>{format(remaining)}</b>
        </div>
        {forecast ? (
          <>
            <div className="pl-pair">
              <span>Kalan taksit</span>
              <b>{countLeft}</b>
            </div>
            {due.length > 0 && (
              <div className="pl-pair">
                <span>Sıradaki ödeme</span>
                <b>{due[0].note}</b>
              </div>
            )}
          </>
        ) : (
          <>
            <Track value={paid} limit={p.count} color={paid === p.count ? 'var(--green)' : 'var(--accent)'} />
            <div className="pl-sub">
              {paid} / {p.count} taksit ödendi
            </div>
          </>
        )}
      </div>
      <div>
        <b>{forecast && !due.length ? 'Bekleyen taksit yok' : 'Ödeme günleri'}</b>
        {partial && (
          <p className="pl-sub">
            YNAB’da kalan {countLeft} taksitten {due.length} tanesi planlı. Yalnızca bu ödemeleri topladık.
          </p>
        )}
        <FiveRows label="Ödeme günleri">
          {(forecast ? due : all).map((t) => (
            <div className="pl-due" key={t.id}>
              <span>
                {dateLabel(t.date, true)}
                {forecast && <span className="pl-sub">{t.note}</span>}
              </span>
              <span className="pl-right">
                {format(t.amount)}
                {!forecast && <PaymentStatus date={t.date} />}
              </span>
            </div>
          ))}
        </FiveRows>
      </div>
      {imported && <p className="pl-sub">Bu taksit planını YNAB üzerinden düzenleyebilirsin.</p>}
      {!imported &&
        (a.live || !paid) &&
        (confirm ? (
          <div className="stack">
            <span>Bu plan ve bekleyen tüm taksitleri kaldırılsın mı?</span>
            <div className="pl-pair">
              <button className="btn" onClick={() => setConfirm(false)}>
                Vazgeç
              </button>
              <button
                className="btn danger"
                onClick={() => {
                  a.save({ plans: a.prefs.plans.filter((plan) => plan.id !== p.id) })
                  a.close()
                  a.toast('Plan kaldırıldı')
                }}
              >
                Planı kaldır
              </button>
            </div>
          </div>
        ) : (
          <button className="btn wide" onClick={() => setConfirm(true)}>
            Planı kaldır
          </button>
        ))}
    </div>
  )
}

const decimalInput = (n: number) => String(n).replace('.', ',')
const validMoney = (n: number) => n > 0 && n < 10000000

function Limits({ a, initial }: Props & { initial: number }) {
  const firstMissing = a.live && personIds.find((p) => !a.prefs.limits[p])
  const [person, setPerson] = useState(initial || a.person || firstMissing || a.profile || 1)
  const display = (n: number) => (a.live && n === 0 ? '' : decimalInput(n))
  const [rawLimits, setLimits] = useState(() => a.prefs.limits.map(display))
  const [rawTargets, setTargets] = useState(() => a.prefs.targets.map((row) => row.map(display)))
  const manual = useRef(rawTargets.map((row, p) => targetSum(row) > 0 && a.prefs.limits[p] > targetSum(row)))
  const lastValid = useRef(rawTargets.slice())
  function changeTarget(index: number, value: string) {
    const row = rawTargets[person].map((old, i) => (i === index ? value : old))
    setTargets(rawTargets.map((old, p) => (p === person ? row : old)))
    if (!Number.isFinite(targetSum(row))) return
    const limit = updatedBudget(lastValid.current[person], row, rawLimits[person], manual.current[person])
    lastValid.current[person] = row
    setLimits(rawLimits.map((old, p) => (p === person ? limit : old)))
  }
  const [cuts, setCuts] = useState(a.prefs.cuts)
  const [error, fail] = useState('')
  const limits = rawLimits.map((v) => (a.live && !v.trim() ? 0 : parsePrice(v)))
  const targets = rawTargets.map((row) => row.map((v) => (v.trim() ? parsePrice(v) : 0)))
  const missing = personIds.filter((p) => limits[p] === 0)
  const familyTotal = missing.length ? 0 : personIds.reduce((n, p) => n + limits[p], 0)
  const remainder = cents(limits[person] - targets[person].reduce((n, v) => n + v, 0))
  const cycle = statement(cuts[person])
  function submit(e: FormEvent) {
    e.preventDefault()
    for (const p of personIds) {
      if (!validMoney(limits[p]) && !(a.live && limits[p] === 0)) {
        setPerson(p)
        return fail(
          'Aylık bütçe için ' +
            (a.live ? '0' : '0,01') +
            ' ile 9.999.999,99 ' +
            currencySymbol +
            ' arası bir tutar gir.',
        )
      }
      const bad = targets[p].findIndex((v) => v !== 0 && !validMoney(v))
      if (bad !== -1) {
        setPerson(p)
        return fail(cats[bad].name + ' için geçerli bir tutar gir veya alanı boş bırak.')
      }
      if (
        targetSum(rawTargets[p]) > limits[p] &&
        (rawLimits[p] !== display(a.prefs.limits[p]) ||
          rawTargets[p].some((v, i) => v !== display(a.prefs.targets[p][i])))
      ) {
        setPerson(p)
        return fail('Aylık bütçe kategori hedeflerinin toplamından az olamaz.')
      }
    }
    a.save({ limits, targets, cuts })
    a.close()
    a.toast('Bütçe ve ekstre ayarları kaydedildi')
  }
  return (
    <div className="pl-form stack">
      {a.live && (
        <p className="muted">Bütçeler ve hedefler yalnızca senin planında kullanılır. YNAB’a gönderilmez.</p>
      )}
      <Seg
        items={people.slice(1)}
        value={person - 1}
        label="Bütçesi düzenlenecek kişi"
        onChange={(i) => {
          setPerson(i + 1)
          fail('')
        }}
      />
      <form className="stack" onSubmit={submit} onChange={() => fail('')}>
        <div className="pl-inputs">
          <label className="field">
            Aylık bütçe ({currencySymbol})
            <input
              inputMode="decimal"
              maxLength={14}
              value={rawLimits[person]}
              placeholder={a.live ? 'Bütçe yok' : undefined}
              required={!a.live}
              onChange={(e) => {
                manual.current[person] = true
                setLimits(rawLimits.map((v, p) => (p === person ? e.target.value : v)))
              }}
            />
          </label>
          <label className="field">
            Ekstre kesim günü
            <select
              value={cuts[person]}
              onChange={(e) => setCuts(cuts.map((v, p) => (p === person ? +e.target.value : v)))}
            >
              {Array.from({ length: 28 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
              <option value={lastDayCut}>Ayın son günü</option>
            </select>
          </label>
        </div>
        <span className="pl-cycle muted">
          Ekstre dönemi · {dateLabel(cycle.start)} – {dateLabel(cycle.end, true)}
        </span>
        <div>
          <b>Aylık kategori hedefleri ({currencySymbol})</b>
          <span className="pl-sub">
            Hedefler toplanıp aylık bütçeye yazılır. Yukarıdan bütçeni artırabilirsin.
          </span>
          <div className="pl-inputs pl-targets">
            {cats.map((cat, c) => (
              <label key={c} className="field">
                <span>
                  <span className="pl-bullet" style={{ background: cat.color }} />
                  {cat.name}
                </span>
                <input
                  inputMode="decimal"
                  maxLength={14}
                  value={rawTargets[person][c]}
                  placeholder="Hedef yok"
                  onChange={(e) => changeTarget(c, e.target.value)}
                />
              </label>
            ))}
          </div>
          {limits[person] > 0 && Number.isFinite(remainder) && (
            <span className={'pl-sub' + (remainder < 0 ? ' pl-alert' : '')}>
              {remainder === 0
                ? 'Bütçenin tamamı kategorilere ayrıldı.'
                : remainder < 0
                  ? 'Hedefler aylık bütçeyi ' + format(-remainder) + ' aşıyor.'
                  : format(remainder) + ' henüz bir kategoriye ayrılmadı.'}
            </span>
          )}
        </div>
        <div className="pl-notice">
          <UsersRound size={18} />
          <span>
            Aylık aile bütçesi
            {a.live && missing.length > 0 && (
              <span className="pl-sub">Bütçe bekleniyor · {missing.map((p) => people[p]).join(', ')}</span>
            )}
          </span>
          <b>{familyTotal > 0 && Number.isFinite(familyTotal) ? format(familyTotal) : '—'}</b>
        </div>
        {error && (
          <span role="alert" className="pl-alert">
            {error}
          </span>
        )}
        <button type="submit" className="btn primary wide">
          Kaydet
        </button>
      </form>
    </div>
  )
}

function NewPlan({ a }: Props) {
  const [accountId, chooseAccount] = useState(a.selectedAccounts?.[0]?.id)
  const account = a.selectedAccounts?.find((item) => item.id === accountId)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [count, setCount] = useState('6')
  const [person, setPerson] = useState(a.person || a.profile || 1)
  const [cat, setCat] = useState(2)
  const first = addDays(today, 1)
  const [start, setStart] = useState(first)
  const [error, fail] = useState('')
  const monthly = parsePrice(amount)
  const validCount = Number.isInteger(+count) && +count >= 2 && +count <= 120
  const dateOK = start >= first && start.length === 10
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return fail('Taksit planına bir ad ver.')
    if (a.selectedAccounts && !account) return fail('Önce Ayarlar’dan bir hesap seçilmeli.')
    if (!validMoney(monthly))
      return fail('Aylık taksit için 0,01 ile 9.999.999,99 ' + currencySymbol + ' arası bir tutar gir.')
    if (!validCount) return fail('2 ile 120 arasında bir taksit sayısı gir.')
    if (!dateOK) return fail('İlk ödeme için ileri bir tarih seç.')
    const plan = {
      id: 'local-plan-' + Date.now(),
      ...(account ? { accountId: account.id, account: account.name } : {}),
      name: name.trim(),
      start,
      amount: monthly,
      count: +count,
      person,
      cat,
    }
    a.save({ plans: [...a.prefs.plans, plan] })
    a.close()
    if (a.d.end < today) a.changeMonth(today)
    if (a.person && a.person !== person) a.selectPerson(person)
    a.toast('Taksit planı eklendi')
  }
  return (
    <form className="pl-form stack" onSubmit={submit} onChange={() => fail('')}>
      {a.live && (
        <p className="muted">
          YNAB’da zaten bulunan taksitleri tekrar eklemene gerek yok. Elle eklediğin plan yalnızca gelecek
          ödemeleri hesaplar ve YNAB’a gönderilmez.
        </p>
      )}
      <label className="field">
        Plan adı
        <input
          required
          maxLength={60}
          value={name}
          placeholder="Örn. Buzdolabı"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {a.selectedAccounts && (
        <label className="field">
          Hesap
          <select required value={accountId} onChange={(e) => chooseAccount(e.target.value)}>
            {a.selectedAccounts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="pl-inputs">
        <label className="field">
          Aylık taksit ({currencySymbol})
          <input
            required
            inputMode="decimal"
            maxLength={14}
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="field">
          Taksit sayısı
          <input
            type="number"
            required
            inputMode="numeric"
            min="2"
            max="120"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </label>
        <label className="field">
          Kişi
          <select value={person} onChange={(e) => setPerson(+e.target.value)}>
            {personIds.map((p) => (
              <option value={p} key={p}>
                {people[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Kategori
          <select value={cat} onChange={(e) => setCat(+e.target.value)}>
            {cats.map((c, i) => (
              <option value={i} key={i}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        İlk ödeme tarihi
        <input type="date" required min={first} value={start} onChange={(e) => setStart(e.target.value)} />
        <span className="pl-sub">Kısa aylarda ödeme ayın son gününe denk gelir.</span>
      </label>
      <div className="pl-summary">
        <div className="pl-pair">
          <span>Toplam tutar</span>
          <b>{validMoney(monthly) && validCount ? format(monthly * +count) : '—'}</b>
        </div>
        <div className="pl-pair">
          <span>Son ödeme</span>
          <b>{dateOK && validCount ? dateLabel(plusMonth(start, +count - 1), true) : '—'}</b>
        </div>
      </div>
      {error && (
        <span role="alert" className="pl-alert">
          {error}
        </span>
      )}
      <button type="submit" className="btn primary wide">
        Taksit ekle
      </button>
    </form>
  )
}

export function PlanPanel({ a, mode, payload }: Props & { mode: string; payload?: unknown }) {
  if (mode === 'limits')
    return <Limits a={a} initial={typeof payload === 'number' && personIds.includes(payload) ? payload : 0} />
  if (mode === 'newPlan') return <NewPlan a={a} />
  const plan = a.prefs.plans.find((p) => p.id === payload)
  return plan ? <Details a={a} plan={plan} /> : <p>Bu plan bulunamadı.</p>
}
