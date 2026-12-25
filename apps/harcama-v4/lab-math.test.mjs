import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareCategories, familyFrames, flowStats, forecastBand } from './lab-math.ts'
import { defaults, monthly, report, statement, today } from './model.ts'

const row = (date, amount, person = 1, cat = 0) => ({ date, person, amount, cat })
const noBudget = { ...defaults, limits: [0, 0, 0, 0], plans: [] }

test('Günlük akış en son 21 günü sıfır harcanan günlerle birlikte sayar', () => {
  const prefs = {
    ...noBudget,
    entries: [
      row('2026-11-02', 700),
      row('2026-11-10', 100),
      row('2026-11-30', 109.99),
      row('2026-11-30', 0.01),
    ],
  }
  const d = report(prefs, 0, monthly('2026-11-01'), true)
  const { shown, limit, above } = flowStats(d)
  assert.equal(shown.length, 21)
  assert.equal(shown[0].date, '2026-11-10')
  assert.equal(shown[1].amount, 0)
  assert.equal(shown.at(-1).amount, 110)
  assert.equal(limit, 10)
  assert.equal(above, 2)
})

test('Bütçeli kıyas, ayın geçen günlerine değil dönem uzunluğuna göre yapılır', () => {
  const d = report(defaults, 0, monthly(today))
  assert.equal(flowStats(d).limit, Math.round((d.budget * 100) / 31) / 100)
  const cycle = report(defaults, 1, statement(10))
  assert.equal(flowStats(cycle).limit, Math.round((defaults.limits[1] * 100) / 31) / 100)
})

test('Kişisel görünümde aile yarışı seçili aralıkta herkesi ve taksitleri tek kez içerir', () => {
  const prefs = {
    ...defaults,
    entries: [
      row('2026-11-30', 900),
      row('2026-12-01', 2),
      row('2026-12-02', 5, 2),
      row('2026-12-03', 3, 3),
      row('2026-12-20', 200),
    ],
    plans: [{ ...defaults.plans[0], amount: 1.2, count: 2, start: '2026-12-02' }],
  }
  for (const live of [true, false]) {
    const d = report(prefs, 1, monthly(today), live)
    const frames = familyFrames(d, prefs, live)
    assert.equal(frames[0].date, '2026-12-01')
    assert.deepEqual(
      frames[0].ranking.map((p) => p.total),
      [2, 0, 0],
    )
    assert.equal(frames.at(-1).date, today)
    assert.equal(frames.at(-1).ranking[0].id, 2)
    assert.equal(frames.at(-1).ranking.find((r) => r.id === 1).total, live ? 2 : 3.2)
    const family = report(prefs, 0, monthly(today), live)
    for (const member of frames.at(-1).ranking) assert.equal(member.total, family.shares[member.id])
  }
})

test('Akıllı karşılaştırma %15 sınırını iki yönde, yeni ve biten kategorileri de hesaba katar', () => {
  const prefs = {
    ...noBudget,
    entries: [
      ...[0, 1, 2, 3].map((c) => row('2026-11-01', 100, 1, c)),
      row('2026-12-01', 115),
      row('2026-12-01', 85, 1, 1),
      row('2026-12-01', 114.99, 1, 2),
      row('2026-12-01', 10, 1, 4),
    ],
  }
  const rows = compareCategories(report(prefs, 0, monthly(today)))
  assert.deepEqual(
    rows.map((r) => r.id),
    [3, 0, 1, 2, 4],
  )
  assert.deepEqual(
    rows.filter((r) => r.marked).map((r) => r.id),
    [3, 0, 1, 4],
  )
  assert.equal(rows[0].change, -1)
  assert.equal(rows.at(-1).change, null)
})

test('Tahmin konisi yalnızca hesaplama gününe kadarki verileri kullanır', () => {
  const prefs = { ...noBudget, entries: [row('2026-12-01', 200), row('2026-12-10', 1000)] }
  const d = report(prefs, 0, monthly(today))
  const initial = forecastBand(d)
  assert.equal(initial.asOf, today)
  assert.equal(initial.fan.length, 13)
  const replay = forecastBand(d, 2)
  assert.deepEqual(replay.actual, [200, 200])
  assert.equal(replay.fan[0].mean, 200)
  assert.equal(replay.fan.at(-1).mean, 3100)
  assert.ok(replay.fan.every((p) => p.low >= 200 && p.low <= p.mean && p.high >= p.mean))
  assert.ok(replay.fan[2].high - replay.fan[2].mean > replay.fan[1].high - replay.fan[1].mean)
})

test('Kapanmış dönem geçmişten oynatılır, tek günlük dönem tahmin üretmez', () => {
  const d = report(defaults, 0, monthly('2026-11-01'))
  assert.equal(forecastBand(d).asOf, '2026-11-15')
  const one = report(defaults, 0, { kind: 'custom', start: today, end: today })
  assert.equal(forecastBand(one), null)
  assert.equal(flowStats(one).shown.length, 1)
  assert.equal(familyFrames(one, defaults, false).length, 1)
})
