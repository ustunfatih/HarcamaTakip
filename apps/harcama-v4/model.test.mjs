// Run with Node 26: node --test apps/harcama-v4/model.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addDays,
  cats,
  categoryBreakdown,
  categoryName,
  categoryRows,
  chartBuckets,
  days,
  defaults,
  initialReportPerson,
  money,
  monthly,
  monthEnd,
  parsePrice,
  payments,
  people,
  plusMonth,
  price,
  report,
  setCurrency,
  spendingChange,
  statement,
  sum,
  timeline,
  today,
} from './model.ts'

const month = monthly(today)
test('Fark önce tutar sonra yüzde ile ve kuruş hassasiyetinde gösterilir', () => {
  assert.equal(spendingChange(35284.64, 39680).label, '₺4.395,36 (%11,1) azaldı')
  assert.equal(spendingChange(117.6, 100).label, '₺17,60 (%17,6) arttı')
  assert.equal(spendingChange(0, 123).label, '₺123,00 (%100) azaldı')
  assert.equal(spendingChange(0.1 + 0.2, 0.3).difference, 0)
  assert.equal(spendingChange(0.1 + 0.2, 0.3).rate, '%0')
  assert.equal(spendingChange(10000.01, 10000).rate, '<%0,1')
  assert.equal(spendingChange(75, 0).rate, null)
  assert.equal(spendingChange(75, 0).amount, '₺75,00')
  assert.equal(spendingChange(0, 0).rate, null)
})
test('QAR bütçesinde aynı farkın yalnız para birimi değişir', () => {
  setCurrency('QAR')
  try {
    assert.equal(spendingChange(225.5, 200).label, 'QAR 25,50 (%12,8) arttı')
  } finally {
    setCurrency('TRY')
  }
})
test('Fatih aile raporuyla, Şengül ve Barış kendi raporlarıyla başlar', () => {
  assert.equal(initialReportPerson(people.indexOf('Fatih')), 0)
  for (const name of ['Şengül', 'Barış']) {
    assert.equal(people[initialReportPerson(people.indexOf(name))], name)
  }
  assert.equal(initialReportPerson(), 0)
})
test('Kalan sayı nottan, tutar ve takvim yalnız gerçek planlı ödemelerden gelir', () => {
  const plan = {
    id: 'part',
    person: 1,
    cat: 2,
    name: 'Örnek',
    count: 12,
    start: today,
    amount: 42,
    scheduled: [{ id: 'installment-10', date: today, amount: 41.99, index: 10 }],
  }
  const result = timeline(plan)
  assert.equal(result.countLeft, 3)
  assert.equal(result.partial, true)
  assert.equal(result.remaining, 41.99)
  assert.equal(result.due.length, 1)
  const complete = timeline({ ...plan, count: 10 })
  assert.equal(complete.countLeft, 1)
  assert.equal(complete.partial, false)
})
const year = { kind: 'year', start: '2026-01-01', end: '2026-12-31' }
const custom = (start, end) => ({ kind: 'custom', start, end })
const cents = (n) => Math.round(n * 100)
const totalCents = (values) => values.reduce((total, value) => total + cents(value), 0)

test('Türkçe lira ve kuruş yazımı korunur', () => {
  assert.equal(price(1500), '₺1.500,00')
  assert.equal(price(1500.1), '₺1.500,10')
  assert.equal(money(-1500, true), '−₺1.500,00')
  assert.equal(parsePrice(' 1.245.090,30 ₺ '), 1245090.3)
  assert.equal(parsePrice('250.75'), 250.75)
  assert.equal(parsePrice('2.500'), 2500)
  for (const n of [0, 0.01, 4.5, 1234, 987654.32]) assert.equal(parsePrice(price(n)), n)
  for (const raw of ['', '₺', '-3', '1,222', '1.23,75', '2..0', '1e2', '2 TL']) {
    assert.ok(Number.isNaN(parsePrice(raw)), raw)
  }
  assert.equal(sum([{ amount: 0.1 }, { amount: 0.2 }]), 0.3)
})

test('Dönem sınırları iki günü de içerir ve artık yılları hesaba katar', () => {
  assert.equal(days(today, today), 1)
  assert.equal(days('2024-02-28', '2024-03-01'), 3)
  assert.equal(monthEnd('2024-02-14'), '2024-02-29')
  assert.equal(plusMonth('2026-03-31', -1), '2026-02-28')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.deepEqual(month, { kind: 'month', start: '2026-12-01', end: '2026-12-31' })
})

test('Aile, kişiler, kategoriler ve işlem listesi aynı kuruş toplamını verir', () => {
  const periods = [month, monthly('2026-02-01'), year, custom('2026-10-30', '2026-11-02')]
  for (const period of periods) {
    const family = report(defaults, 0, period)
    const members = people.slice(1).map((_, i) => report(defaults, i + 1, period))
    for (const field of ['budget', 'total', 'before', 'left']) {
      assert.equal(totalCents(members.map((m) => m[field])), cents(family[field]), field)
    }
    members.forEach((member, i) => {
      assert.equal(member.total, family.shares[i + 1])
      for (const list of ['rows', 'prev', 'pending']) {
        assert.deepEqual(
          member[list],
          family[list].filter((row) => row.person === i + 1),
        )
      }
    })
    assert.equal(new Set(family.rows.map((row) => row.id)).size, family.rows.length)
    assert.equal(totalCents(family.rows.map((row) => row.amount)), cents(family.total))
    assert.equal(totalCents(family.totals), cents(family.total))
    assert.equal(cents(family.left), cents(family.budget) - cents(family.total))
    cats.forEach((_, i) => {
      assert.equal(family.totals[i], sum(family.rows.filter((row) => row.cat === i)))
    })
  }
})

test('Devam eden ay ve yıl bugüne kadar aynı günlerle karşılaştırılır', () => {
  const dec = report(defaults, 0, month)
  assert.equal(dec.until, today)
  assert.equal(dec.total, 35284.64)
  assert.equal(dec.before, 39680)
  assert.equal(dec.budget, 65000)
  assert.equal(dec.previousStart, '2026-11-01')
  assert.ok(dec.prev.every((row) => row.date >= '2026-11-01' && row.date <= '2026-11-19'))
  assert.ok(dec.prev.some((row) => row.date === '2026-11-19'))
  const annual = report(defaults, 0, year)
  assert.equal(annual.budget, 12 * dec.budget)
  assert.equal(annual.previousStart, '2025-01-01')
  assert.ok(annual.prev.every((row) => row.date >= '2025-01-01' && row.date <= '2025-12-19'))
})

test('Özel aralık bir önceki eşit uzunlukta aralıkla karşılaştırılır', () => {
  const r = report(defaults, 0, custom('2026-11-29', '2026-12-02'))
  assert.equal(r.previousStart, '2026-11-25')
  assert.deepEqual(
    [...new Set(r.rows.map((row) => row.date))],
    ['2026-12-02', '2026-12-01', '2026-11-30', '2026-11-29'],
  )
  assert.ok(r.prev.every((row) => row.date >= '2026-11-25' && row.date < '2026-11-29'))
  assert.equal(r.daysLeft, 0)
  assert.equal(r.daily, 0)
  assert.deepEqual(r.pending, [])
})

test('Ekstre kesim günü kapanan döneme, ertesi gün yeni döneme aittir', () => {
  assert.deepEqual(statement(19), { kind: 'statement', start: '2026-11-20', end: today })
  assert.deepEqual(statement(18), { kind: 'statement', start: today, end: '2027-01-18' })
  const r = report(defaults, 1, statement(10))
  assert.equal(r.start, '2026-12-11')
  assert.equal(r.end, '2027-01-10')
  assert.equal(r.budget, defaults.limits[1])
  assert.deepEqual(
    r.pending.map((row) => row.date),
    ['2026-12-28', '2027-01-06'],
  )
})

test('Ay sonu taksiti kısa aydan sonra asıl gününe döner', () => {
  const plan = { ...defaults.plans[0], start: '2026-12-31', count: 4, amount: 90.75 }
  const rows = payments([plan])
  assert.deepEqual(
    rows.map((row) => row.date),
    ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31'],
  )
  assert.equal(new Set(rows.map((row) => row.id)).size, plan.count)
  assert.ok(rows.every((row) => row.planId === plan.id && row.person === plan.person && row.cat === plan.cat))
  assert.equal(sum(rows), 363)
})

test('Bugünkü taksit ödenmiştir, gelecek taksitler günlük paydan bir kez ayrılır', () => {
  const plan = (id, start, amount) => ({ ...defaults.plans[0], id, start, count: 1, amount })
  const prefs = {
    ...defaults,
    entries: [],
    limits: [0, 1000, 0, 0],
    plans: [
      plan('son', '2026-12-31', 50),
      plan('bugün', today, 80),
      plan('yeni', '2027-01-01', 500),
      plan('yarın', '2026-12-20', 100),
    ],
  }
  const r = report(prefs, 1, month)
  assert.equal(r.total, 80)
  assert.equal(r.left, 920)
  assert.deepEqual(
    r.pending.map((row) => row.planId),
    ['yarın', 'son'],
  )
  assert.equal(r.daily, Math.floor(770 / r.daysLeft))
  assert.equal(report({ ...prefs, limits: [0, 100, 0, 0] }, 1, month).daily, 0)
  const empty = report(prefs, 2, month)
  assert.equal(empty.total, 0)
  assert.equal(empty.daily, 0)
  assert.deepEqual(empty.pending, [])
})

test('Yıl değiştiğinde özel aralık bütçesi ve geçersiz tutarlar', () => {
  const r = report(defaults, 1, { kind: 'custom', start: '2025-12-30', end: '2026-01-02' })
  assert.equal(r.budget, defaults.limits[1] * 2)
  for (const amount of ['1₺2', '₺9₺', '9'.repeat(400)]) assert.ok(Number.isNaN(parsePrice(amount)))
})

test('Aylık grafikte eksen ve önceki ay son güne, güncel harcama bugüne kadar uzanır', () => {
  const d = report(defaults, 0, month)
  const november = report(defaults, 0, monthly('2026-11-01'))
  const byDay = chartBuckets(d, true)
  const cumulative = chartBuckets(d, false)
  for (const chart of [byDay, cumulative]) {
    assert.equal(chart.count, 31)
    assert.equal(chart.dates.at(-1), '2026-12-31')
    assert.equal(chart.dates[chart.series.length - 1], today)
    assert.equal(chart.series.length, 19)
    assert.equal(chart.series[19], undefined)
    assert.equal(chart.previousDays, 30)
  }
  assert.equal(byDay.other.length, 30)
  assert.equal(byDay.other[29], sum(november.rows.filter((r) => r.date === '2026-11-30')))
  assert.equal(cumulative.other.length, 31)
  assert.equal(cumulative.other[18], d.before)
  assert.equal(cumulative.other[29], november.total)
  assert.equal(cumulative.other[30], november.total)
  assert.ok(november.total > d.before)
})

test('Toplam grafiğinin ölçeği önceki ayın son gününü de kapsar, dönem farkı aynı günde kalır', () => {
  const entries = [
    ['2026-11-01', 100000],
    ['2026-11-30', 100000],
    ['2026-12-01', 70000],
    ['2026-12-12', 68000],
  ].map(([date, amount]) => ({ ...defaults.entries[0], date, amount }))
  const d = report({ ...defaults, entries, plans: [] }, 0, month)
  assert.equal(d.total, 138000)
  assert.equal(d.before, 100000)
  assert.equal(chartBuckets(d, false).axisMax, 200000)
  assert.equal(chartBuckets(d, true).axisMax, 100000)
  const higher = { ...d, rows: [...d.rows, { ...entries[3], amount: 62000.01 }] }
  assert.equal(chartBuckets(higher, false).axisMax, 220000)
})

test('Kısa ayın son sütununda eski ayın kalan günleri toplanır, yüzde hesabı değişmez', () => {
  for (const [year, last] of [
    [2024, 29],
    [2026, 28],
  ]) {
    const entries = [27, 28, 29, 30, 31].map((day) => ({
      ...defaults.entries[0],
      date: year + '-01-' + day,
      amount: day,
    }))
    const d = report({ ...defaults, entries, plans: [] }, 0, monthly(year + '-02-01'))
    const byDay = chartBuckets(d, true)
    const cumulative = chartBuckets(d, false)
    assert.equal(byDay.previousDays, 31)
    assert.equal(byDay.count, last)
    assert.equal(byDay.other.length, last)
    assert.equal(byDay.other.at(-2), last - 1)
    assert.equal(byDay.other.at(-1), sum(entries.slice(last - 27)))
    assert.equal(cumulative.other.at(-1), sum(entries))
    assert.ok(cumulative.axisMax >= sum(entries))
    assert.equal(d.before, sum(entries.slice(0, last - 26)))
  }
})

test('Aylık grafik boş günlerde yalnız geçmiş ve bugünkü sıfırları gösterir', () => {
  const d = report({ ...defaults, entries: [], plans: [] }, 0, month)
  for (const daily of [true, false]) {
    const chart = chartBuckets(d, daily)
    assert.ok(chart.axisMax > 0)
    assert.deepEqual(chart.series, Array(19).fill(0))
    assert.deepEqual(chart.other, Array(daily ? 30 : 31).fill(0))
    assert.deepEqual(chartBuckets({ ...d, until: d.start }, daily).series, [0])
    assert.equal(chartBuckets({ ...d, until: d.end }, daily).series.length, 31)
  }
})

test('Günlük ve birikimli grafikler iki dönemin de toplamını korur', () => {
  const cases = [
    month,
    year,
    statement(15),
    custom('2026-02-24', '2026-08-07'),
    ...Array.from({ length: 11 }, (_, i) => monthly(plusMonth(today, -i - 1))),
  ]
  for (const period of cases) {
    for (const p of [0, 1, 2, 3]) {
      const d = report(defaults, p, period)
      const byDay = chartBuckets(d, true)
      const cumulative = chartBuckets(d, false)
      const previous =
        period.kind === 'month' ? report(defaults, p, monthly(d.previousStart)).total : d.before
      assert.equal(cumulative.series.at(-1), d.total)
      assert.equal(cumulative.other.at(-1), previous)
      assert.equal(totalCents(byDay.series), cents(d.total))
      assert.equal(totalCents(byDay.other), cents(previous))
    }
  }
})

test('Canlı harcamalara simülasyon eklenmez ve eksik aile limiti bütçe aşımı sayılmaz', () => {
  const prefs = { ...defaults, entries: [], limits: [0, 0, 1200, 1500] }
  const result = report(prefs, 0, month, true)
  assert.equal(result.budget, 0)
  assert.equal(result.total, 0)
  assert.equal(result.before, 0)
  assert.ok(result.pending.every((t) => t.date > today))
  assert.ok(result.pending.length > 0)
})
test('YNAB taksitleri gerçek tarihlerde bir kez sayılır, bugünkü bekleyen satır korunur', () => {
  const plan = {
    id: 'scheduled',
    name: 'Örnek',
    cat: 1,
    person: 1,
    count: 12,
    start: today,
    amount: 100,
    scheduled: [
      { id: 'a', date: today, index: 10, amount: 100 },
      { id: 'b', date: '2027-01-21', index: 11, amount: 99.99 },
      { id: 'c', date: '2027-02-22', index: 12, amount: 100.01 },
    ],
  }
  const prefs = { ...defaults, entries: [], plans: [plan] }
  const result = report(prefs, 1, month, true)
  assert.equal(result.total, 0)
  assert.deepEqual(
    result.pending.map((r) => r.id),
    ['a'],
  )
  assert.equal(result.pending[0].note, '10/12. taksit')
  assert.equal(report(prefs, 2, month, true).pending.length, 0)
  assert.deepEqual(
    payments(prefs.plans).map((r) => [r.date, r.amount]),
    plan.scheduled.map((r) => [r.date, r.amount]),
  )
})

test('Bütçe değiştiğinde para biçimi ve girişleri de değişir', async () => {
  const { setCurrency } = await import('./model.ts')
  try {
    setCurrency('QAR')
    assert.equal(money(1200.5, true), 'QAR 1.200,50')
    assert.equal(parsePrice('QAR 12,20'), 12.2)
    assert.ok(!(parsePrice('₺12,20') > 0))
  } finally {
    setCurrency('TRY')
  }
  assert.equal(money(1200.5, true), '₺1.200,50')
})

test('Diğer grubunda gerçek isimler ve bölünmüş paylar korunur, filtre ana tutarı tekrarlamaz', () => {
  const rows = [
    { cat: 5, category: '📱 Uygulamalar', amount: 3.25 },
    {
      cat: 5,
      category: 'Bölünmüş işlem',
      amount: 10,
      parts: [
        { category: '📱 Uygulamalar', amount: 1.4 },
        { category: 'Sağlık', amount: 8.6 },
      ],
    },
    { cat: 5, category: 'Sağlık', amount: 2.5 },
  ]
  assert.equal(categoryName(rows[1]), '📱 Uygulamalar · Sağlık')
  assert.equal(categoryName({ cat: 0 }), 'Market')
  const list = categoryBreakdown(rows)
  assert.deepEqual(list, [
    { cat: 5, name: 'Sağlık', count: 2, cents: 1110 },
    { cat: 5, name: '📱 Uygulamalar', count: 2, cents: 465 },
  ])
  assert.equal(
    list.reduce((a, b) => a + b.cents, 0),
    sum(rows) * 100,
  )
  for (const { name, cents, count } of list) {
    const result = categoryRows(rows, name)
    assert.equal(sum(result), cents / 100)
    assert.equal(result.length, count)
    assert.ok(result.every((r) => categoryName(r) === name))
  }
  assert.equal(categoryRows(rows).length, 3)
  assert.equal(rows[1].amount, 10)
})

import { updatedBudget, lastDayCut } from './model.ts'
import { localBrand } from './merchant.ts'
test('Ayın son günü gerçek takvim ayını kullanır', () => {
  for (const [m, n] of [
    ['2028-02', 29],
    ['2026-02', 28],
    ['2026-04', 30],
    ['2026-12', 31],
  ]) {
    assert.deepEqual(statement(lastDayCut, m + '-15'), {
      kind: 'statement',
      start: m + '-01',
      end: m + '-' + n,
    })
  }
})
test('Aylık hedefler kuruşla toplanır, yalnız elle eklenen fark korunur', () => {
  assert.equal(updatedBudget(['', ''], ['123,40', '175,65'], '900', false), '299,05')
  assert.equal(updatedBudget(['100', '200'], ['120,1', '200'], '350,05', true), '370,15')
  assert.equal(updatedBudget(['100', '200'], ['', '200'], '300', true), '200')
  assert.equal(updatedBudget(['100'], ['?'], '100', true), '100')
})
test('Marka varyantları yerelde eşleşir, benzer adlar ve yerel satıcılar simgede kalır', () => {
  for (const [name, slug] of [
    ['Starbucks Coffee', 'starbucks'],
    ['ADİDAS', 'adidas'],
    ['Monoprix Qatar', 'monoprix'],
    ['Burger King', 'burgerking'],
    ['BİM', 'bim'],
    ['McDonald’s', 'mcdonalds'],
  ])
    assert.equal(localBrand(name)?.[0], slug)
  for (const name of ['Fırınca', 'Beyaz İnci', 'ADIDASX', 'Starbucksız'])
    assert.equal(localBrand(name), undefined)
})
