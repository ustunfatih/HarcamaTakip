import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chapters } from './story-data.ts'
import { defaults, monthly, report, today, price } from './model.ts'

const purchase = (date, amount, cat = 0, person = 1, name = 'Mağaza') => ({
  date,
  amount,
  cat,
  person,
  name,
  note: 'Özel açıklama',
})
const rows = [
  purchase('2026-12-03', 20),
  purchase('2026-12-03', 40, 2),
  purchase('2026-12-02', 50, 0, 1, 'Market'),
  purchase('2026-11-09', 100),
  purchase('2026-12-01', 200, 3, 2, 'Başka kişi'),
]
const prefs = { ...defaults, entries: rows, plans: [], limits: [0, 100, 0, 0] }
const slides = (settings = prefs, person = 1) => chapters(report(settings, person, monthly(today), true))

test('Hikâye seçilen kişinin toplamını, önceki dönem farkını ve doğru filtreleri taşır', () => {
  const list = slides()
  assert.deepEqual(
    list.map((s) => s.art),
    ['total', 'share', 'peak', 'shop', 'budget'],
  )
  assert.equal(list[0].value, price(110))
  assert.match(list[0].text, /₺10,00 \(%10\) arttı/)
  assert.equal(list[1].ratio, 70 / 110)
  assert.deepEqual(list[1].filter, { cat: 0 })
  assert.deepEqual(list[2].filter, { date: '2026-12-03' })
  assert.ok(list[2].text.includes(price(60)))
  assert.deepEqual(list[3].filter, { query: 'Mağaza' })
  assert.equal(list[4].ratio, 1.1)
  assert.match(list[4].text, /aşıldı/)
  assert.doesNotMatch(JSON.stringify(list), /Özel açıklama|Başka kişi/)
})
test('Ailede bütçe eksikse harcama olmayan günler de ortalamaya dahil edilir', () => {
  const list = slides(prefs, 0)
  assert.equal(list[0].value, price(310))
  assert.equal(list.at(-1).art, 'average')
  assert.equal(list.at(-1).value, price(310 / 19))
  assert.equal(list.find((s) => s.art === 'peak').day, '2026-12-01')
})
test('Tek seferlik satıcı için sadakat kartı ve olmayan önceki dönem için oran gösterilmez', () => {
  const list = slides({ ...prefs, entries: [rows[0]] })
  assert.ok(!list.some((s) => s.art === 'shop'))
  assert.doesNotMatch(list[0].text, /%|önceki/)
})
test('Boş dönemde hikâye gizlenir, yalnız planlı işlem varsa bekleyenler kartı açılır', () => {
  const empty = { ...prefs, entries: [] }
  assert.deepEqual(slides(empty), [])
  const scheduled = [
    { id: 'p1', date: today, amount: 14.99, index: 2 },
    { id: 'p2', date: '2027-01-19', amount: 15.01, index: 3 },
  ]
  const plans = [
    { id: 'plan', amount: 15, name: 'Ödeme', cat: 0, person: 1, count: 3, start: today, scheduled },
  ]
  const list = slides({ ...empty, plans })
  assert.deepEqual(
    list.map((s) => s.art),
    ['next'],
  )
  assert.equal(list[0].value, price(14.99))
  assert.equal(list[0].page, 'plans')
  assert.deepEqual(slides({ ...empty, plans }, 2), [])
})
