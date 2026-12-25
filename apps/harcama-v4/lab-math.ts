import { addDays, cats, days, payments, people, spendingChange, sum } from './model.ts'
import type { Entry, Prefs, Report } from './types'

type Day = { date: string; amount: number }
const cents = (n: number) => Math.round(n * 100)

// Include zero-spend days in both the average and the observed variation.
function series(rows: Entry[], start: string, until: string): Day[] {
  const amounts = new Map<string, number>()
  for (const row of rows) amounts.set(row.date, (amounts.get(row.date) || 0) + cents(row.amount))
  return Array.from({ length: days(start, until) }, (_, i) => {
    const date = addDays(start, i)
    return { date, amount: (amounts.get(date) || 0) / 100 }
  })
}

export function flowStats(d: Report) {
  const shown = series(d.rows, d.start, d.until).slice(-21)
  const reference = d.budget > 0 ? d.budget / days(d.start, d.end) : sum(shown) / Math.max(1, shown.length)
  const limit = cents(reference) / 100
  return { shown, limit, above: shown.filter((row) => row.amount > limit).length }
}

export function familyFrames(d: Report, prefs: Prefs, live: boolean) {
  // A personal filter should not change the race. Use its dates but all three ledgers.
  const rows = live
    ? prefs.entries
    : [...prefs.entries, ...payments(prefs.plans).filter((row) => !row.scheduled)]
  const members = people.slice(1).map((_, i) => {
    const id = i + 1
    const daily = series(
      rows.filter((row) => row.person === id),
      d.start,
      d.until,
    )
    let total = 0
    return daily.map(({ date, amount }) => {
      total += cents(amount)
      return { id, date, total: total / 100 }
    })
  })
  return members[0].map(({ date }, i) => ({
    date,
    ranking: members.map((member) => member[i]).sort((a, b) => b.total - a.total || a.id - b.id),
  }))
}

export function compareCategories(d: Report) {
  return cats
    .map((_, id) => {
      const previous = sum(d.prev.filter((row) => row.cat === id))
      const current = d.totals[id]
      const delta = spendingChange(current, previous)
      return {
        id,
        previous,
        current,
        ...delta,
        marked: Math.abs(cents(delta.difference)) * 100 >= cents(previous) * 15,
      }
    })
    .filter((row) => row.current || row.previous)
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference))
}

// Historical periods can be replayed from an earlier cutoff. No subsequent
// spending contributes to the estimate. The fan is descriptive, not a guarantee.
export function forecastBand(d: Report, cutoff?: number) {
  const totalDays = days(d.start, d.end)
  const observed = series(d.rows, d.start, d.until)
  const last = Math.min(observed.length, totalDays - 1)
  if (last < 2) return null
  const initial = observed.length < totalDays ? last : Math.ceil(totalDays / 2)
  const count = Math.min(last, Math.max(2, cutoff ?? initial))
  const sample = observed.slice(0, count)
  let running = 0
  const actual = sample.map(({ amount }) => (running += cents(amount)) / 100)
  const spent = running / 100
  const avg = spent / count
  const variance = sample.reduce((acc, row) => acc + (row.amount - avg) ** 2, 0) / (count - 1)
  const fan = Array.from({ length: totalDays - count + 1 }, (_, k) => {
    const mean = spent + k * avg
    const width = 1.28 * Math.sqrt(k * variance)
    return { mean, low: Math.max(spent, mean - width), high: mean + width }
  })
  return { totalDays, count, last, actual, fan, asOf: sample[count - 1].date }
}
