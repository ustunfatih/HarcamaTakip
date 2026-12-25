import { createHash } from 'node:crypto'

// This single family setting lives with the authenticated state. Hourly MCP
// refreshes replace only the spending data and cannot overwrite the choice.
export function savedSource(db) {
  return JSON.parse(db.prepare('SELECT selection FROM family WHERE id=1').get()?.selection || 'null')
}

export function storeSource(db, selection) {
  db.prepare('INSERT OR REPLACE INTO family (id,selection) VALUES (1,?)').run(JSON.stringify(selection))
}

const bonus = '🟩 Bonus'
const catalogs = (data) => [data, ...(data?.alternatives || [])].filter((item) => item?.source)

function select(data, candidate) {
  if (!candidate || !Array.isArray(candidate.accountIds) || !candidate.accountIds.length) return
  const item = catalogs(data).find(({ source }) => source.id === candidate.planId)
  if (!item || candidate.accountIds.length > item.source.accounts.length) return
  const requested = new Set(candidate.accountIds)
  const accounts = item.source.accounts.filter(({ id }) => requested.has(id))
  if (accounts.length !== candidate.accountIds.length || requested.size !== accounts.length) return
  return { item, accounts, selection: { planId: item.source.id, accountIds: accounts.map(({ id }) => id) } }
}

export function changeSource(db, data, profile, candidate) {
  if (profile !== 1) return 403
  const next = select(data, candidate)
  if (!next) return 400
  storeSource(db, next.selection)
  return 200
}

export function familyView(db, data, profile) {
  if (!data?.source) {
    // Older signed snapshots have no catalog. Only the exact known card is safe.
    return {
      session: {},
      expenses: () => ({
        from: data?.from,
        until: data?.until,
        updatedAt: data?.updatedAt ?? null,
        entries: (data?.entries || []).filter((row) => row.account === bonus),
        installments: data?.installments?.filter((row) => row.account === bonus),
      }),
    }
  }
  const cards = data.source.accounts.filter((a) => a.type === 'creditCard' && a.name === bonus)
  const defaultSelection =
    cards.length === 1 ? { planId: data.source.id, accountIds: [cards[0].id] } : undefined
  const saved = savedSource(db)
  const current = select(data, saved ?? defaultSelection)
  // A renamed, closed or missing account must never expand the requested scope.
  // The owner can always select a new valid set, even if the default is unavailable.
  const item = current?.item ?? data
  const accounts = current?.accounts ?? []
  const selection = current?.selection ?? { planId: item.source.id, accountIds: [] }
  const sourceKey = createHash('sha256').update(JSON.stringify(selection)).digest('hex').slice(0, 24)
  const canEdit = profile === 1
  return {
    session: { sourceKey },
    budget: item === data ? undefined : item.source.id,
    accounts,
    defaultAccountId: defaultSelection?.accountIds[0],
    expenses() {
      const names = new Set(accounts.map((account) => account.name))
      const included = (row) => names.has(row.account)
      const budgets = canEdit ? catalogs(data).map(({ source }) => source) : [{ ...item.source, accounts }]
      return {
        from: item.from,
        until: item.until,
        updatedAt: data.updatedAt,
        sourceKey,
        sources: { budgets, selection, canEdit, ...(canEdit ? { defaultSelection } : {}) },
        entries: item.entries.filter(included),
        installments: item.installments.filter(included),
      }
    },
  }
}
