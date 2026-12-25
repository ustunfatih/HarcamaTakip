import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { DatabaseSync } from 'node:sqlite'

const root = new URL('../', import.meta.url)
function optionalEnv(file) {
  try {
    return parseEnv(readFileSync(new URL(file, root), 'utf8'))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
    return {}
  }
}
export const members = [
  { person: 1, flag: 'blue' },
  { person: 1, flag: 'green' },
  { person: 2, flag: 'purple' },
  { person: 3, flag: 'orange' },
]
export function settings() {
  // A missing v4 configuration must never select the v3 OAuth client.
  const env = { ...optionalEnv('.env.local'), ...process.env }
  const origin = new URL(env.HT4_ORIGIN || 'http://localhost:5173')
  const tailnet = env.HT4_TAILNET_ORIGIN ? new URL(env.HT4_TAILNET_ORIGIN) : null
  if (
    tailnet &&
    (tailnet.protocol !== 'https:' ||
      !tailnet.hostname.endsWith('.ts.net') ||
      tailnet.origin !== env.HT4_TAILNET_ORIGIN)
  )
    throw Error('Geçersiz Tailscale adresi')
  if (origin.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(origin.hostname))
    throw Error('HTTPS gerekli')
  const planId =
    env.HT4_YNAB_PLAN ||
    JSON.parse(readFileSync(new URL('../../config/users.json', root), 'utf8')).reportSettings.budgetId
  const allowed = (env.HT4_GOOGLE_ALLOWED_EMAILS || '')
    .toLowerCase()
    .split(',')
    .map((e) => e.trim())
  const emails = [env.HT4_FATIH, env.HT4_SENGUL, env.HT4_BARIS].map((e) => e?.trim().toLowerCase())
  const clientId = env.HT4_GOOGLE_CLIENT_ID?.trim()
  const valid =
    clientId?.endsWith('.apps.googleusercontent.com') &&
    new Set(emails).size === 3 &&
    emails.every((e) => e && /^[^@\s]+@gmail\.com$/.test(e) && allowed.includes(e))
  return {
    origin: origin.origin,
    tailnetOrigin: tailnet?.origin,
    clientId: valid ? clientId : null,
    emails: valid ? emails : [],
    planId,
    secondaryPlanId: env.HT4_YNAB_SECONDARY_PLAN || undefined,
    linkId: env.HT4_YNAB_LINK,
  }
}
export function database() {
  const dir = new URL('.private.local/', root)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  return new DatabaseSync(fileURLToPath(new URL('.env.ledger.local', dir)), { timeout: 3000 })
}
export function localDay() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date())
}
