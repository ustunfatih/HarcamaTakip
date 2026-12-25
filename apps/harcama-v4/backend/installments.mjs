import { normalize } from './normalize.mjs'

function fold(text) {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replaceAll('ı', 'i')
    .replace(/\s+/g, ' ')
}

// A date (e.g. 12/09/2027) or a fraction in prose is not a marker.
function position(text) {
  const fraction = /^(?:taksit[: ]+)?(\d{1,3}) *\/ *(\d{1,3})(?:\.? *taksit)?$/.exec(text)
  let index, count
  if (fraction) {
    index = Number(fraction[1])
    count = Number(fraction[2])
  } else {
    const labels = text.replaceAll('taksit sayisi', 'taksit')
    const totals =
      /^(?:toplam(?: taksit)?|taksit)[ :=]+(\d{1,3})(?: taksit)?[ ,;/-]+kalan(?: taksit)?[ :=]+(\d{1,3})(?: taksit)?$/.exec(
        labels,
      )
    if (!totals) return null
    count = Number(totals[1])
    // The upcoming payment itself is one of the remaining installments.
    index = count - Number(totals[2]) + 1
  }
  return count >= 1 && count <= 120 && index >= 1 && index <= count ? { index, count } : null
}

function markerOf(memo) {
  if (typeof memo !== 'string') return null
  // Total and remaining counts may be on either side of a separator.
  const parts = fold(memo)
    .split('|')
    .map((part) => part.trim())
  const markers = parts
    .map(
      (part, i) =>
        position(part) || (parts[i + 1]?.startsWith('kalan') ? position(part + ', ' + parts[i + 1]) : null),
    )
    .filter(Boolean)
  return markers.length === 1 ? markers[0] : null
}

const transferLabel = /^(transfer|virman|hesaplar arasi|credit card payments?|kredi karti odemesi)\b/

function installment(row, members, options) {
  const marker = markerOf(row?.memo)
  if (!marker || row.parent_transaction_id != null || row.type === 'split') return null
  if (
    [
      row.payee_name,
      row.account_name,
      row.transfer_account_name,
      row.transfer_account_id,
      row.category_name,
    ].some((value) => value != null && typeof value !== 'string')
  )
    return null
  if (
    row.splits != null &&
    (!Array.isArray(row.splits) || row.splits.some((s) => !s || typeof s !== 'object'))
  )
    return null

  // Only an explicitly marked scheduled outflow may be a loan/card transfer. Keep
  // normalize's flag, date, income and negative-amount checks unchanged.
  const { transfer_account_name: dest, transfer_account_id: destId, ...payment } = row
  const payee = fold(row.payee_name || '')
  const transfer = dest || destId || transferLabel.test(payee)
  if (transfer) {
    if (!payee || transferLabel.test(payee) || payee === fold(dest || '')) payment.payee_name = 'Borç taksiti'
    if (transferLabel.test(fold(row.category_name || ''))) payment.category_name = undefined
  }
  const [entry] = normalize([payment], members, options)
  if (!entry) return null
  // The destination distinguishes two loans, but never goes into the returned plan.
  const key = JSON.stringify([
    entry.person,
    row.account_name,
    row.payee_name,
    row.category_name,
    dest,
    destId,
    marker.count,
  ])
  return { ...entry, ...marker, key }
}

function group(rows) {
  // Each imported row can have at most one predecessor and one successor. Prefer exact
  // price matches before proximity in time when purchases overlap at the same merchant.
  const matches = []
  for (const a of rows) {
    for (const b of rows) {
      if (b.index !== a.index + 1) continue
      const days = (Date.parse(b.date) - Date.parse(a.date)) / 86400000
      if (days < 24 || days > 38) continue
      const delta = Math.abs(Math.round(a.amount * 100) - Math.round(b.amount * 100))
      // A final installment may absorb the earlier installments' rounding in kuruş.
      if (delta > Math.min(99, Math.max(5, a.count - 1))) continue
      matches.push({ a, b, delta, distance: Math.abs(days - 30) })
    }
  }
  matches.sort((x, y) => x.delta - y.delta || x.distance - y.distance)
  const next = new Map()
  const linked = new Set()
  for (const { a, b } of matches) {
    if (next.has(a) || linked.has(b)) continue
    next.set(a, b)
    linked.add(b)
  }
  return rows
    .filter((r) => !linked.has(r))
    .map((first) => {
      const { name, account, cat, category, person, amount, date: start, count } = first
      const scheduled = []
      for (let row = first; row; row = next.get(row)) {
        const { id, date, amount, index } = row
        scheduled.push({ id, date, amount, index })
      }
      // The last scheduled payment stays in YNAB as earlier installments are posted.
      const id = 'plan-' + scheduled.at(-1).id
      return { id, name, account, cat, category, person, amount, start, count, scheduled }
    })
}

/** One occurrence per MCP row, even for a recurring schedule. No dates are projected. */
export function scheduledPlans(transactions, members, options) {
  if (!Array.isArray(transactions) || !Array.isArray(members)) return []
  const byId = new Map()
  for (const row of transactions) {
    if (typeof row?.id !== 'string') continue
    const value = installment(row, members, options)
    if (!byId.has(row.id)) byId.set(row.id, value)
    else if (JSON.stringify(byId.get(row.id)) !== JSON.stringify(value)) byId.set(row.id, null)
  }
  const groups = new Map()
  for (const row of byId.values()) {
    if (!row) continue
    if (!groups.has(row.key)) groups.set(row.key, [])
    groups.get(row.key).push(row)
  }
  return [...groups.values()]
    .flatMap((rows) => group(rows.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))))
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id))
}
