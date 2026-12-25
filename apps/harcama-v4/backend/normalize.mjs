import { createHash } from 'node:crypto'

const flags = new Set(['red', 'orange', 'yellow', 'green', 'blue', 'purple'])
const flagOf = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '')
const validId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9._:-]{0,127}$/i.test(id)

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000'))
    return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// MCP may omit the symbol (e.g. QAR). Only accept a symbol matching the verified plan.
export function outflow(raw, currency) {
  if (typeof raw !== 'string' || raw.length > 64) return null
  if (currency !== 'TRY' && currency !== 'QAR') return null
  const before = currency === 'TRY' ? /^(₺|TRY|TL)\s*-/i : /^(QAR)\s*-/i
  const symbol = currency === 'TRY' ? /^(?:₺|TRY|TL)\s*|\s*(?:₺|TRY|TL)$/i : /^QAR\s*|\s*QAR$/i
  let value = raw.trim().replace('−', '-').replace(before, '-$1')
  if (!value.startsWith('-')) return null
  value = value.slice(1).trim().replace(symbol, '')
  // Grouped amounts need an explicit fractional part, since "1.234" alone is ambiguous.
  if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(value)) value = value.replaceAll('.', '')
  if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/.test(value)) value = value.replaceAll(',', '')
  if (/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+[.,]\d{1,2}$/.test(value)) value = value.replace(/\s/g, '')
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value)) return null
  const [whole, fraction = ''] = value.split(/[.,]/)
  const cents = Number(whole + fraction.padEnd(2, '0'))
  return cents > 0 && Number.isSafeInteger(cents) && Math.round((cents / 100) * 100) === cents
    ? cents / 100
    : null
}

function words(text) {
  return typeof text === 'string'
    ? text
        .normalize('NFKD')
        .toLowerCase()
        .replace(/\p{M}/gu, '')
        .replaceAll('ı', 'i')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    : ''
}

// Order matches model.ts cats. Only map explicit category labels, never infer from private memos.
const groups = [
  /\b(market|supermarket|groceries|grocery|bakkal|manav|gida|pazar|mutfak)\b/,
  /\b(yeme icme|yemek|restoran|lokanta|kahve|kafe|cafe|restaurants?|dining|coffee|takeout|food delivery)\b/,
  /\b(alisveris|giyim|kiyafet|magaza|ayakkabi|shopping|clothing|clothes|apparel)\b/,
  /\b(ulasim|arac|araba|akaryakit|yakit|benzin|taksi|otopark|metro|transportation|transport|transit|parking|taxi|fuel|gasoline|car)\b/,
  /\b(ev|konut|kira|aidat|fatura(?:lar)?|elektrik|su|dogal gaz|dogalgaz|internet|telefon|home|housing|household|rent|mortgage|bills?|utilities|electricity|water|natural gas|phone)\b/,
]

export function label(value) {
  return typeof value === 'string'
    ? value
        .replace(/(?!\u200d)[\p{Cc}\p{Cf}]/gu, ' ')
        .trim()
        .slice(0, 100)
    : ''
}

export const entryId = (id) => 'ynab-' + createHash('sha256').update(id).digest('hex').slice(0, 32)
function entry(row, owners, ids, { currency = 'TRY', accountNames }) {
  if (accountNames && !accountNames.has(row.account_name)) return null
  const person = owners.get(flagOf(row.flag_color))
  if (!person || row.deleted || !validDate(row.date)) return null
  if (row.transfer_account_name != null || row.transfer_account_id != null) return null
  if (row.type != null && row.type !== 'transaction' && row.type !== 'split') return null
  // A flattened MCP result may contain a parent plus a partial list of its children.
  // Count the parent once. Only count a stand-alone child with its own matching flag.
  const parent = row.parent_transaction_id
  if (row.type === 'split' || parent != null) {
    if (!validId(parent) || ids.has(parent) || row.type === 'transaction') return null
  }
  const amount = outflow(row.amount, currency)
  if (amount === null) return null
  if (row.category_name != null && typeof row.category_name !== 'string') return null
  const category = words(row.category_name)
  if (
    /^(inflow|income|ready to assign|to be budgeted|gelir|gelirler|atamaya hazir|maas|salary)\b/.test(
      category,
    )
  )
    return null
  const internal =
    /^(transfer|virman|hesaplar arasi|credit card payments?|kredi karti odemesi|starting balance|baslangic bakiyesi)\b/
  if (internal.test(category) || internal.test(words(row.payee_name))) return null
  const cat = groups.findIndex((pattern) => pattern.test(category))
  return {
    id: entryId(row.id),
    name: label(row.payee_name) || 'Bilinmeyen satıcı',
    date: row.date,
    amount,
    person,
    cat: cat < 0 ? 5 : cat,
    category: label(row.category_name) || (row.splits?.length ? 'Bölünmüş işlem' : 'Kategorisiz'),
    account: label(row.account_name) || 'Diğer hesap',
  }
}

/** Accept the complete structuredContent.transactions array from one verified plan. */
export function normalize(transactions, members, options = {}) {
  if (!Array.isArray(transactions) || !Array.isArray(members)) return []
  const owners = new Map()
  for (const member of members) {
    const flag = flagOf(member?.flag)
    if (!flags.has(flag) || ![1, 2, 3].includes(member.person)) continue
    // A conflicting assignment must not expose one person's expenses under another.
    owners.set(flag, owners.has(flag) && owners.get(flag) !== member.person ? null : member.person)
  }
  const rows = transactions.filter((row) => validId(row?.id))
  const ids = new Set(rows.map((row) => row.id))
  const unique = new Map()
  for (const row of rows) {
    const next = entry(row, owners, ids, options)
    if (!unique.has(row.id)) unique.set(row.id, next)
    else if (JSON.stringify(unique.get(row.id)) !== JSON.stringify(next)) unique.set(row.id, null)
  }
  return [...unique.values()].filter(Boolean)
}
