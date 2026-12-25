import { ShoppingBasket, Utensils, ShoppingBag, CarFront, House, Shapes } from 'lucide-react'
import type { Entry, Plan, Prefs, Report } from './types'

export const people = ['Ailem', 'Fatih', 'Şengül', 'Barış']
// The report selection is independent of the authenticated profile.
export const initialReportPerson = (profile = 0) => (profile === 1 ? 0 : profile)
export const accounts = ['Kredi kartı', 'Banka kartı', 'Nakit']
export const cats = [
  { name: 'Market', icon: ShoppingBasket },
  { name: 'Yeme içme', icon: Utensils },
  { name: 'Alışveriş', icon: ShoppingBag },
  { name: 'Ulaşım', icon: CarFront },
  { name: 'Ev ve faturalar', icon: House },
  { name: 'Diğer', icon: Shapes },
].map((c, i) => ({ ...c, color: 'var(--c' + i + ')' }))

const number = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 })
// cat is a stable summary group. category is the actual YNAB label.
export const categoryName = (row: Entry | Plan) =>
  ('parts' in row && row.parts?.map((p) => p.category).join(' · ')) || row.category || cats[row.cat].name

// A split remains one row. A category drill-down counts only its own share.
export function categoryRows(rows: Entry[], category?: string) {
  if (!category) return rows
  return rows.flatMap((row) => {
    if (!row.parts) return categoryName(row) === category ? [row] : []
    const part = row.parts.find((p) => p.category === category)
    return part ? [{ ...row, amount: part.amount, category, parts: undefined }] : []
  })
}
export function categoryBreakdown(rows: Entry[]) {
  const byName = new Map<string, { name: string; cat: number; count: number; cents: number }>()
  for (const row of rows) {
    for (const { category: name, amount } of row.parts ?? [
      { category: categoryName(row), amount: row.amount },
    ]) {
      const item = byName.get(name) ?? { name, cat: row.cat, count: 0, cents: 0 }
      item.count++
      item.cents += Math.round(amount * 100)
      byName.set(name, item)
    }
  }
  return [...byName.values()].sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name, 'tr'))
}
const precision = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
// A document always displays a single budget. LiveGate configures it once
// before mounting the app and reloads it when the family changes budget.
export let currencySymbol = '₺'
export function setCurrency(currency?: string) {
  currencySymbol = currency === 'QAR' ? 'QAR' : '₺'
}
export const money = (n: number, decimals = true) =>
  (n < 0 ? '−' : '') +
  (currencySymbol === 'QAR' ? 'QAR ' : '₺') +
  (decimals ? precision : number).format(Math.abs(n))
export const percent = (n: number) => '%' + number.format(Math.round(n * 1000) / 10)
// Compare integer cents so tiny differences and equal totals keep their true direction.
export function spendingChange(current: number, previous: number) {
  const base = Math.round(previous * 100)
  const delta = Math.round(current * 100) - base
  const change = base > 0 ? delta / base : null
  const rate =
    change === null ? null : delta && Math.abs(change) < 0.0005 ? '<%0,1' : percent(Math.abs(change))
  const amount = price(Math.abs(delta) / 100)
  const direction = delta > 0 ? 'arttı' : delta < 0 ? 'azaldı' : 'aynı kaldı'
  const label = delta === 0 ? 'Değişmedi' : amount + (rate ? ' (' + rate + ')' : '') + ' ' + direction
  return { difference: delta / 100, change, amount, rate, label }
}
export const sum = (rows: { amount: number }[]) =>
  Math.round(rows.reduce((v, r) => v + r.amount, 0) * 100) / 100
const serverDate = typeof document === 'undefined' ? undefined : document.documentElement.dataset.live
export const today = serverDate || '2026-12-19'
export const firstDay = today.slice(0, 4) + '-01-01'
export const toDate = (iso: string) => new Date(iso + 'T12:00:00')
export const isoDate = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
export const monthStart = (iso: string) => iso.slice(0, 7) + '-01'
export const plusMonth = (iso: string, delta: number) => {
  const d = toDate(monthStart(iso))
  const last = new Date(d.getFullYear(), d.getMonth() + delta + 1, 0).getDate()
  d.setMonth(d.getMonth() + delta, Math.min(last, +iso.slice(-2)))
  return isoDate(d)
}
export const addDays = (iso: string, n: number) => {
  const d = toDate(iso)
  d.setDate(d.getDate() + n)
  return isoDate(d)
}
export const days = (start: string, end: string) =>
  Math.round((toDate(end).getTime() - toDate(start).getTime()) / 86400000) + 1
export const monthEnd = (iso: string) => addDays(plusMonth(monthStart(iso), 1), -1)
export const dateLabel = (iso: string, year = false) =>
  toDate(iso).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
  })
export const monthLabel = (iso: string, year = true) =>
  toDate(iso).toLocaleDateString('tr-TR', { month: 'long', year: year ? 'numeric' : undefined })

// The note can describe more payments than MCP has scheduled. Only use actual
// dates and amounts for the calendar, even with a recurring YNAB transaction.
export function timeline(plan: Plan) {
  const imported = Array.isArray(plan.scheduled)
  const all = payments([plan]).sort((l, r) => l.date.localeCompare(r.date))
  const due = all.filter((t) => (imported ? t.date >= today : t.date > today))
  const next = plan.scheduled?.find((item) => item.id === due[0]?.id)
  const countLeft = next ? plan.count - next.index + 1 : due.length
  return { plan, imported, all, due, remaining: sum(due), countLeft, partial: countLeft > due.length }
}

export function payments(plans: Plan[]): Entry[] {
  return plans.flatMap<Entry>((p) => {
    if (p.scheduled)
      return p.scheduled.map((r) => ({
        id: r.id,
        name: p.name,
        cat: p.cat,
        category: p.category,
        person: p.person,
        date: r.date,
        amount: r.amount,
        planId: p.id,
        note: r.index + '/' + p.count + '. taksit',
        account: p.account || accounts[0],
        scheduled: true,
      }))
    return Array.from({ length: p.count }, (_, i) => ({
      id: p.id + '-' + i,
      name: p.name,
      cat: p.cat,
      person: p.person,
      date: plusMonth(p.start, i),
      amount: p.amount,
      planId: p.id,
      note: i + 1 + '/' + p.count + '. taksit',
      account: p.account || accounts[0],
    }))
  })
}

// Fixed fixture date keeps comparisons and upcoming payments reproducible.
const plans: Plan[] = [
  { id: 's1', name: 'Dizüstü bilgisayar', cat: 2, person: 1, amount: 2520, start: '2026-09-06', count: 9 },
  { id: 's2', name: 'Çamaşır makinesi', cat: 4, person: 2, amount: 1420, start: '2026-10-21', count: 6 },
  { id: 's3', name: 'Telefon', cat: 2, person: 3, amount: 1860, start: '2026-07-24', count: 12 },
  { id: 's4', name: 'Konut sigortası', cat: 4, person: 1, amount: 880, start: '2026-11-28', count: 12 },
  { id: 's5', name: 'Çalışma koltuğu', cat: 4, person: 3, amount: 740, start: '2027-01-10', count: 4 },
]

const shops = [
  ['Migros', 'CarrefourSA', 'Semt pazarı', 'Macrocenter', 'Şok'],
  ['Kahve Dünyası', 'Minoa', 'Simit Sarayı', 'Köfteci Yusuf', 'Kronotrop'],
  ['Trendyol', 'Boyner', 'İKEA', 'Decathlon', 'D&R'],
  ['Shell', 'İstanbulkart', 'Taksi', 'Petrol Ofisi', 'Metro'],
  ['Elektrik', 'İSKİ', 'İGDAŞ', 'Ev interneti', 'Apartman aidatı'],
  ['Spotify', 'Sinema', 'Eczane', 'Netflix', 'Spor salonu'],
]
type Sample = [number, number, number, number, number]
const december: Sample[] = [
  [1, 2, 0, 2, 545],
  [1, 3, 3, 1, 250],
  [2, 1, 1, 1, 720],
  [2, 2, 4, 3, 690],
  [2, 3, 5, 3, 240],
  [3, 2, 0, 0, 2495],
  [3, 1, 3, 3, 1730],
  [4, 1, 1, 4, 195],
  [4, 2, 1, 2, 120],
  [5, 3, 2, 4, 380],
  [6, 3, 0, 1, 1480],
  [6, 1, 4, 4, 1800],
  [7, 2, 0, 2, 460],
  [7, 3, 3, 1, 280],
  [8, 1, 1, 0, 145],
  [9, 2, 4, 2, 1240],
  [9, 3, 1, 3, 880],
  [10, 1, 1, 2, 225],
  [10, 3, 5, 1, 440],
  [11, 1, 0, 3, 2470],
  [11, 3, 2, 3, 1800],
  [11, 2, 5, 2, 740],
  [12, 3, 1, 3, 570],
  [13, 1, 3, 4, 96],
  [13, 2, 0, 4, 323],
  [14, 3, 1, 1, 130],
  [14, 1, 5, 4, 790],
  [15, 2, 0, 1, 2110],
  [15, 1, 2, 1, 2410],
  [15, 3, 4, 1, 465],
  [16, 1, 4, 0, 1150],
  [16, 3, 1, 3, 780],
  [17, 2, 0, 2, 385],
  [17, 3, 1, 0, 215],
  [18, 1, 3, 0, 1800],
  [18, 3, 2, 0, 1249.9],
  [19, 1, 5, 0, 99.99],
  [19, 2, 0, 0, 865.75],
]
function fixture() {
  const rows: Entry[] = []
  function add(month: string, [day, person, cat, shop, amount]: Sample) {
    rows.push({
      id: 'sample-' + rows.length,
      name: shops[cat][shop],
      date: month + '-' + String(day).padStart(2, '0'),
      person,
      cat,
      amount,
      account: accounts[shop === 2 && cat === 0 ? 2 : rows.length % 3 === 0 ? 1 : 0],
    })
  }
  for (let i = -24; i < 0; i++) {
    const month = plusMonth(today, i).slice(0, 7)
    for (let day = 1; day <= +monthEnd(month + '-01').slice(-2); day++) {
      const seed = day * 13 - i * 5
      const cat = (day * 7 + Math.floor(day / 3) - i) % 6
      const v =
        i === -1
          ? [
              1150, 1870, 2160, 320, 2750, 450, 360, 3800, 1660, 180, 2050, 2310, 1090, 960, 2050, 1470, 720,
              2640, 950,
            ][day - 1]
          : 0
      add(month, [
        day,
        1 + (seed % 3),
        cat,
        seed % 5,
        v || [2370, 620, 1480, 180, 1680, 595, 470, 810, 2010, 290, 1450][seed % 11],
      ])
      if (seed % 5 !== 0)
        add(month, [day, 1 + ((seed + 1) % 3), (cat + 2) % 6, (seed + 3) % 5, 120 + ((seed * 17) % 780)])
    }
  }
  december.forEach((s) => add('2026-12', s))
  return rows.reverse()
}
export const defaults: Prefs = {
  entries: serverDate ? [] : fixture(),
  plans: serverDate ? [] : plans,
  limits: [0, 28000, 20000, 17000],
  cuts: [0, 10, 15, 20],
  targets: [
    [],
    [5500, 5000, 6500, 3800, 4600, 2600],
    [6600, 2800, 2900, 1500, 4300, 1900],
    [3500, 3100, 4400, 2300, 2100, 1600],
  ],
  theme: 'powder',
  font: 'Sora',
  large: false,
  quiet: false,
  sound: false,
  pin: '',
  avatar: [0, 15, 11, 1],
  gameLine: '',
}

export type Period = { kind: 'month' | 'custom' | 'statement' | 'year'; start: string; end: string }
export const monthly = (iso: string): Period => ({
  kind: 'month',
  start: monthStart(iso),
  end: monthEnd(iso),
})
export const lastDayCut = 31
export function statement(cut: number, on = today): Period {
  if (cut === lastDayCut) return { kind: 'statement', start: monthStart(on), end: monthEnd(on) }
  const thisCut = monthStart(on).slice(0, 8) + String(cut).padStart(2, '0')
  const end = thisCut >= on ? thisCut : plusMonth(thisCut, 1)
  return { kind: 'statement', start: addDays(plusMonth(end, -1), 1), end }
}
export function targetSum(fields: string[]) {
  return fields.reduce((n, s) => n + (s.trim() ? Math.round(parsePrice(s) * 100) : 0), 0) / 100
}
export function updatedBudget(previous: string[], next: string[], limit: string, manual: boolean) {
  const before = targetSum(previous),
    after = targetSum(next)
  if (!Number.isFinite(after)) return limit
  const extra =
    manual && Number.isFinite(before) && Number.isFinite(parsePrice(limit))
      ? Math.max(0, Math.round((parsePrice(limit) - before) * 100))
      : 0
  return String((Math.round(after * 100) + extra) / 100).replace('.', ',')
}
export function report(prefs: Prefs, p: number, period: Period, live = false): Report {
  const { start, end, kind } = period
  const until = end < today ? end : today
  const length = days(start, until)
  const previousStart =
    kind === 'custom' ? addDays(start, -length) : plusMonth(start, kind === 'year' ? -12 : -1)
  const previousEnd =
    kind === 'month'
      ? plusMonth(until, -1)
      : kind === 'custom'
        ? addDays(start, -1)
        : addDays(previousStart, length - 1)
  const match = (row: { person: number }) => !p || row.person === p
  const installments = payments(prefs.plans).filter(match)
  const all = [
    ...prefs.entries.filter(match),
    ...(live ? [] : installments.filter((r) => !r.scheduled)),
  ].filter((r) => r.date <= today)
  const rows = all
    .filter((r) => r.date >= start && r.date <= until)
    .sort((a, b) => b.date.localeCompare(a.date))
  // Charts use the full previous month. Totals and percentages still compare elapsed days.
  const previousRows = all.filter((r) => r.date >= previousStart && r.date < start)
  const prev = previousRows.filter((r) => r.date <= previousEnd)
  const pending = installments
    .filter((r) => (r.scheduled ? r.date >= today : r.date > today) && r.date >= start && r.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date))
  const months =
    kind === 'year'
      ? 12
      : kind === 'custom'
        ? (toDate(end).getFullYear() - toDate(start).getFullYear()) * 12 +
          toDate(end).getMonth() -
          toDate(start).getMonth() +
          1
        : 1
  const budget =
    live && !p && prefs.limits.slice(1).some((n) => !n)
      ? 0
      : months * (p ? prefs.limits[p] : prefs.limits.slice(1).reduce((s, a) => s + a, 0))
  const total = sum(rows),
    left = Math.round((budget - total) * 100) / 100
  const daysLeft = Math.max(0, days(today, end))
  const label =
    kind === 'month'
      ? monthLabel(start)
      : kind === 'year'
        ? start.slice(0, 4) + ' yılı'
        : dateLabel(start) + ' – ' + dateLabel(end)
  const comparison =
    kind === 'month'
      ? monthLabel(previousStart, false)
      : kind === 'year'
        ? previousStart.slice(0, 4)
        : 'Önceki dönem'
  return {
    rows,
    prev,
    previousMonth: kind === 'month' ? previousRows : undefined,
    total,
    before: sum(prev),
    budget,
    left,
    daily: daysLeft ? Math.max(0, Math.floor(Math.round((left - sum(pending)) * 100) / (daysLeft * 100))) : 0,
    pending,
    months,
    start,
    end,
    until,
    previousStart,
    previousEnd,
    daysLeft,
    label,
    comparison,
    totals: cats.map((_, i) => sum(rows.filter((r) => r.cat === i))),
    shares: people.map((_, i) => sum(rows.filter((r) => r.person === i))),
  }
}

// Align custom intervals by elapsed days, even if they cross different month boundaries.
export function chartBuckets(d: Report, daily: boolean) {
  const n = days(d.start, d.previousMonth ? d.end : d.until)
  const wide = n > 62
  const count = wide ? d.months : n
  const elapsed = d.previousMonth ? days(d.start, d.until) : count
  const previousDays = d.previousMonth ? days(d.previousStart, d.start) - 1 : count
  const dates = Array.from({ length: count }, (_, i) =>
    wide ? plusMonth(monthStart(d.start), i) : addDays(d.start, i),
  )
  function values(rows: Entry[], length: number, previous = false) {
    let total = 0
    const bins = new Map<string, number>()
    for (const row of rows) {
      const date = previous ? addDays(d.start, days(d.previousStart, row.date) - 1) : row.date
      // Keep matching day numbers aligned and group a longer month's extra days at the end.
      const key = wide ? monthStart(date) : date > d.end ? d.end : date
      bins.set(key, (bins.get(key) || 0) + Math.round(row.amount * 100))
    }
    return dates.slice(0, length).map((date) => {
      const value = bins.get(date) || 0
      total += value
      return (daily ? value : total) / 100
    })
  }
  const series = values(d.rows, elapsed)
  const other = values(d.previousMonth ?? d.prev, daily ? previousDays : count, true)
  // Keep the scale stable when the legend hides the previous period.
  // Round four equal intervals up to multiples of half a power of ten.
  const peak = Math.max(1, ...series, ...other)
  const base = 10 ** Math.floor(Math.log10(peak / 4))
  const axisMax = Math.ceil(peak / (2 * base)) * 2 * base
  return { dates, wide, count, previousDays, series, other, axisMax }
}

export const price = (amount: number) => money(amount)
export function parsePrice(raw: string) {
  const value = raw.trim().replace(currencySymbol === 'QAR' ? /^QAR\s*|\s*QAR$/i : /^₺\s*|\s*₺$/, '')
  const plain = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(value) ? value.replace(/\./g, '') : value
  const n = /^\d+([.,]\d{1,2})?$/.test(plain) ? Number(plain.replace(',', '.')) : NaN
  return Number.isFinite(n) ? n : NaN
}
