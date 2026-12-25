import { createHash } from 'node:crypto'
import { entryId, label, normalize, outflow } from './normalize.mjs'
import { scheduledPlans } from './installments.mjs'
import { members } from './config.mjs'

export function ledger(db) {
  db.exec('CREATE TABLE IF NOT EXISTS snapshots (plan TEXT PRIMARY KEY, data TEXT NOT NULL)')
  return {
    get: (planId) =>
      JSON.parse(db.prepare('SELECT data FROM snapshots WHERE plan=?').get(planId)?.data || 'null'),
    put: (planId, data) =>
      db
        .prepare('INSERT OR REPLACE INTO snapshots (plan,data) VALUES (?,?)')
        .run(planId, JSON.stringify(data)),
  }
}

function configuredPlan(plans, id, currency) {
  const matches = Array.isArray(plans) ? plans.filter((plan) => plan?.id === id) : []
  if (typeof id !== 'string' || !id.trim() || matches.length !== 1 || matches[0].currency !== currency)
    throw Error('Aile planı doğrulanamadı')
  return matches[0]
}

function opaqueId(...parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32)
}

async function directory(call, plan) {
  // MCP transaction rows carry a name, not an account ID. Never attribute a row
  // to an open account if a closed or second open account could share that label.
  const result = await call('list_accounts', { plan_id: plan.id, include_closed: true })
  const rows = result?.accounts
  if (!label(plan.name) || result?.has_more || !Array.isArray(rows)) throw Error('Hesap listesi alınamadı')
  const count = new Map()
  const ids = new Set()
  for (const row of rows) {
    const name = label(row?.name)
    if (!name || !label(row.id) || ids.has(row.id) || !label(row.type) || typeof row.closed !== 'boolean')
      throw Error('Hesap bilgisi doğrulanamadı')
    ids.add(row.id)
    count.set(name, (count.get(name) || 0) + 1)
  }
  const open = rows.filter((row) => !row.closed && count.get(label(row.name)) === 1)
  const source = {
    id: opaqueId(plan.id),
    name: label(plan.name),
    currency: plan.currency,
    accounts: open.map((row) => ({
      id: opaqueId(plan.id, row.id),
      name: label(row.name),
      type: label(row.type),
    })),
  }
  return { source, accountNames: new Set(open.map((row) => row.name)) }
}

async function readBudget(call, plan, today, previous) {
  const { source, accountNames } = await directory(call, plan)
  // A rename, closure or recycled label requires historical rows to be re-read.
  // Older snapshots without an account directory cannot establish identity.
  const old = previous?.source
  const unchanged =
    old?.id === source.id &&
    // Re-read history once when upgrading snapshots that kept only chart groups.
    previous.entries.every(
      (entry) => typeof entry.category === 'string' && entry.category && entry.category !== 'Split',
    ) &&
    old.currency === source.currency &&
    old.accounts.length === source.accounts.length &&
    old.accounts.every((a) => source.accounts.some((b) => a.id === b.id && a.name === b.name))
  const data = await readRows(call, plan.id, today, unchanged ? previous : null, {
    currency: plan.currency,
    accountNames,
  })
  return { ...data, source }
}

export async function readBudgets(call, planId, today, previous, secondaryPlanId) {
  const { plans } = await call('list_plans', {})
  const primary = configuredPlan(plans, planId, 'TRY')
  const secondary = secondaryPlanId ? configuredPlan(plans, secondaryPlanId, 'QAR') : null
  const data = await readBudget(call, primary, today, previous)
  const alternatives = secondary
    ? [await readBudget(call, secondary, today, previous?.alternatives?.[0])]
    : []
  return { ...data, alternatives, updatedAt: new Date().toISOString() }
}

export async function readPlan(call, planId, today, previous) {
  const { plans } = await call('list_plans', {})
  configuredPlan(plans, planId, 'TRY')
  return readRows(call, planId, today, previous)
}

// Unfiltered MCP rows say "Split". Only category-filtered reads expose the
// children. Keep one transaction and attach reconciled category amounts.
async function splitCategories(call, planId, rows, entries, currency, today, previous) {
  const parents = new Map(entries.filter((t) => t.category === 'Split').map((t) => [t.id, t]))
  if (!parents.size) return
  const pending = new Map()
  for (const row of rows) {
    if (row.category_name !== 'Split') continue
    const entry = parents.get(entryId(row.id))
    if (entry) {
      entry.category = 'Bölünmüş işlem'
      pending.set(row.id, { entry, parts: new Map(), seen: new Set() })
    }
  }
  if (!pending.size) return
  const { categories } = await call('list_current_month', { plan_id: planId, include_hidden: true })
  const month = today.slice(0, 7)
  const history = [...parents.values()].some((t) => !t.date.startsWith(month))
  const posted = new Map()
  const cents = (raw) => Math.round(100 * (outflow(raw, currency) ?? -(outflow('-' + raw, currency) || 0)))
  for (const row of rows) {
    if (row.date.startsWith(month))
      posted.set(row.category_name, (posted.get(row.category_name) || 0) + cents(row.amount))
  }
  // Previous matches and categories with unexplained activity are queried first.
  // Never use a difference in balances to infer an allocation.
  const known = new Set(
    previous?.entries.filter((t) => parents.has(t.id)).flatMap((t) => t.parts?.map((p) => p.category) || []),
  )
  const order = (c) =>
    known.has(c.category_name)
      ? 0
      : cents(c.activity) !== (posted.get(c.category_name) || 0)
        ? 1
        : c.hidden
          ? 3
          : 2
  const candidates = categories
    .flatMap((g) => g.categories.map((c) => ({ ...c, hidden: g.category_group_id === 'hidden' })))
    .filter((c) => c.id && !c.category_type && (history || order(c) < 2 || cents(c.activity)))
    .sort((a, b) => order(a) - order(b))
  for (const candidate of candidates) {
    if (!pending.size) break
    const dates = [...pending.values()].map((x) => x.entry.date).sort()
    const data = await call('list_transactions', {
      plan_id: planId,
      category_id: candidate.id,
      since_date: dates[0],
      until_date: dates.at(-1),
    })
    if (data.has_more !== false || !Array.isArray(data.transactions))
      throw Error('Bölünmüş işlem yanıtı eksik')
    for (const row of data.transactions) {
      const p = pending.get(row.parent_transaction_id)
      if (
        !p ||
        row.type !== 'split' ||
        row.deleted ||
        row.date !== p.entry.date ||
        label(row.account_name) !== p.entry.account ||
        !row.id ||
        p.seen.has(row.id)
      )
        continue
      const category = label(row.category_name)
      if (!category || category !== label(candidate.category_name) || row.transfer_account_name) continue
      p.seen.add(row.id)
      p.parts.set(category, (p.parts.get(category) || 0) + cents(row.amount))
    }
    for (const [id, { entry, parts }] of pending) {
      if ([...parts.values()].reduce((a, b) => a + b, 0) !== Math.round(entry.amount * 100)) continue
      entry.parts = [...parts].filter(([, n]) => n).map(([category, n]) => ({ category, amount: n / 100 }))
      pending.delete(id)
    }
  }
}

// MCP response windows are inclusive. Never replace a complete snapshot with a partial one.
async function readRows(call, planId, today, previous, options) {
  const first = Number(today.slice(0, 4)) - 1 + '-01-01'
  const from =
    previous?.from === first && previous.until <= today ? previous.until.slice(0, 7) + '-01' : first
  const old = from > first ? previous.entries.filter((t) => t.date < from) : []
  const nextDay = (date) => new Date(date).toISOString().slice(0, 10)
  async function query(since_date, until_date) {
    const data = await call('list_transactions', { plan_id: planId, since_date, until_date })
    if (!data || typeof data.has_more !== 'boolean' || !Array.isArray(data.transactions))
      throw Error('YNAB yanıtı eksik')
    if (data.has_more) {
      if (since_date === until_date) throw Error('YNAB gün içi işlem sınırı aşıldı')
      const mid = Math.floor((Date.parse(since_date) + Date.parse(until_date)) / (2 * 86400000)) * 86400000
      const a = await query(since_date, nextDay(mid))
      const b = await query(nextDay(mid + 86400000), until_date)
      return a.concat(b)
    }
    if (
      data.transactions.some(
        (t) =>
          typeof t?.id !== 'string' ||
          !t.id.trim() ||
          typeof t.amount !== 'string' ||
          !t.amount.trim() ||
          typeof t.date !== 'string' ||
          !Number.isFinite(Date.parse(t.date)) ||
          nextDay(t.date) !== t.date ||
          t.date < since_date ||
          t.date > until_date,
      )
    )
      throw Error('YNAB dönem uyuşmazlığı')
    return data.transactions
  }
  const rows = []
  for (let cursor = from; cursor <= today; ) {
    const date = new Date(cursor)
    date.setUTCMonth(date.getUTCMonth() + 3)
    const end = nextDay(date.getTime() - 86400000)
    rows.push(...(await query(cursor, end > today ? today : end)))
    cursor = nextDay(date)
  }
  const fresh = normalize(rows, members, options)
  if (options) await splitCategories(call, planId, rows, fresh, options.currency, today, previous)
  const seen = new Set(fresh.map((t) => t.id))
  const entries = [...old.filter((t) => !seen.has(t.id)), ...fresh]
  // The scheduled list is a full snapshot even when posted spending is incremental.
  const scheduled = await call('list_scheduled_transactions', { plan_id: planId })
  const next = scheduled?.scheduled_transactions
  if (
    !Array.isArray(next) ||
    scheduled.has_more ||
    next.some(
      (r) =>
        !r?.id ||
        typeof r.amount !== 'string' ||
        typeof r.date !== 'string' ||
        !Number.isFinite(Date.parse(r.date)) ||
        nextDay(r.date) !== r.date,
    )
  )
    throw Error('Planlı işlem yanıtı eksik')
  const installments = scheduledPlans(
    next.filter((r) => r.date >= today),
    members,
    options,
  )
  return { from: first, until: today, updatedAt: new Date().toISOString(), entries, installments }
}
