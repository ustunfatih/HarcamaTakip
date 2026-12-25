const money = (n) => Number.isFinite(n) && n >= 0 && n <= 9999999.99
const between = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
const arr = (a, len, test) => Array.isArray(a) && a.length === len && a.every(test)
const short = (s) => typeof s === 'string' && s.length <= 100

// Only allow personal settings and simulations. There is no spending or YNAB write endpoint.
const fields = {
  theme: (s) => ['sky', 'ink', 'pop', 'forest', 'powder', 'porcelain', 'night', 'lagoon'].includes(s),
  font: (s) => ['Bricolage Grotesque', 'Sora', 'Manrope', 'Onest', 'Allo'].includes(s),
  quiet: (v) => typeof v === 'boolean',
  large: (v) => typeof v === 'boolean',
  sound: (v) => typeof v === 'boolean',
  avatar: (v) => arr(v, 4, (n) => between(n, 0, 19)),
  arrangement: (v) =>
    arr(v, 4, (key) => ['recent', 'categories', 'family', 'upcoming'].includes(key)) && new Set(v).size === 4,
  pin: short,
  gameLine: short,
  limits: (v) => arr(v, 4, money),
  cuts: (v) => arr(v, 4, (n, i) => (i === 0 ? n === 0 : between(n, 1, 28) || n === 31)),
  targets: (v) => arr(v, 4, (a, i) => arr(a, i === 0 ? 0 : 6, money)),
  plans: (v) =>
    Array.isArray(v) &&
    v.length <= 150 &&
    v.every(
      (p) =>
        p &&
        !Object.hasOwn(p, 'scheduled') &&
        (p.accountId === undefined || short(p.accountId)) &&
        short(p.id) &&
        short(p.name) &&
        money(p.amount) &&
        p.amount > 0 &&
        between(p.cat, 0, 5) &&
        between(p.person, 1, 3) &&
        between(p.count, 1, 120) &&
        typeof p.start === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(p.start) &&
        Number.isFinite(Date.parse(p.start)) &&
        new Date(p.start).toISOString().slice(0, 10) === p.start,
    ),
}
// Keep existing lira limits and manual plans in place. A different budget gets
// its own financial preferences, while appearance stays personal across budgets.
const financial = new Set(['limits', 'cuts', 'targets', 'plans'])
export function preferences(db, email, patch, { budget, accounts, defaultAccountId } = {}) {
  const { byBudget = {}, ...primary } = JSON.parse(
    db.prepare('SELECT prefs FROM users WHERE email=?').get(email).prefs || '{}',
  )
  const current = () => {
    const prefs = budget
      ? {
          ...Object.fromEntries(Object.entries(primary).filter(([key]) => !financial.has(key))),
          ...byBudget[budget],
        }
      : { ...primary }
    if (accounts && prefs.plans) {
      prefs.plans = prefs.plans.filter(included).map((p) => {
        const account = accounts.find((a) => a.id === (p.accountId ?? defaultAccountId))
        return { ...p, accountId: account.id, account: account.name }
      })
    }
    return prefs
  }
  // Older manual simulations had no account. Retain them under the default
  // card only. Editing visible plans must preserve every other account's plans.
  const included = (p) => accounts.some((a) => a.id === (p.accountId ?? defaultAccountId))
  if (patch === undefined) return current()
  if (
    !patch ||
    typeof patch !== 'object' ||
    Array.isArray(patch) ||
    !Object.entries(patch).every(([key, value]) => Object.hasOwn(fields, key) && fields[key](value))
  )
    return null
  if (accounts && patch.plans) {
    if (patch.plans.some((p) => !p.accountId || !included(p))) return null
    const old = (budget ? byBudget[budget] : primary)?.plans || []
    const plans = [...old.filter((p) => !included(p)), ...patch.plans]
    if (plans.length > 150 || new Set(plans.map((p) => p.id)).size !== plans.length) return null
    patch = { ...patch, plans }
  }
  for (const [key, value] of Object.entries(patch)) {
    if (budget && financial.has(key)) (byBudget[budget] ??= {})[key] = value
    else primary[key] = value
  }
  db.prepare('UPDATE users SET prefs=? WHERE email=?').run(JSON.stringify({ ...primary, byBudget }), email)
  return current()
}
