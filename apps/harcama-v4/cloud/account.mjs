// The HTTP layer validates origin, host, POST, JSON, body size and no-store.
// Every authenticated operation reads the private snapshot, including revocations
// committed by a different instance. No database or user state survives a request.
import { createHash, createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { CompactEncrypt, compactDecrypt } from 'jose'
import { auth } from '../backend/auth.mjs'
import { preferences } from '../backend/preferences.mjs'
import { changeSource, familyView, savedSource, storeSource } from '../backend/sources.mjs'

const key = 'accounts-v1.json'
const loginCookie = '__Host-ht4_login='
const sessionCookie = '__Host-ht4_session='
const reply = (status, payload = {}, cookies = []) => ({ status, payload, cookies })
const cookie = (req, name) =>
  (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((c) => c.startsWith(name))
    ?.slice(name.length)

// Keep anonymous challenge issuance stateless. The login secret remains HttpOnly.
// Bind it to the intended site, Google client and original expiry, then hand the
// original cookie back to auth.login for Google signature, subject and nonce checks.
function signature(config, ticket) {
  return createHmac('sha256', config.secret)
    .update(['ht4-login-v1', config.origin, config.clientId, ticket].join('\0'))
    .digest('base64url')
}

function challenge(db, google, config) {
  const { data, cookies } = google.challenge()
  const { expires } = db.prepare('SELECT expires FROM challenges WHERE hash=?').get(data.nonce)
  const raw = cookies[0].split(';')[0].slice(loginCookie.length)
  const ticket = raw + '.' + expires
  return reply(200, data, [cookies[0].replace(raw, ticket + '.' + signature(config, ticket))])
}

function checkTicket(req, config, now) {
  const match = /^([\w-]{43})\.(\d{1,12})\.([\w-]{43})$/.exec(cookie(req, loginCookie) || '')
  if (!match || +match[2] <= now) return null
  const [, raw, expires, proof] = match
  const expected = signature(config, raw + '.' + expires)
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(proof))) return null
  const nonce = createHash('sha256')
    .update(config.origin + '\0')
    .update(raw)
    .digest('hex')
  return { raw, expires: Number(expires), nonce }
}

// Persist only the logical auth tables. No SQLite files on disk, no session bearer
// tokens and no plaintext identities in Blob. Each update gets a fresh JWE IV.
function stateKey(secret) {
  return Buffer.from(hkdfSync('sha256', secret, 'ht4-v4', 'account-state-v1', 32))
}

async function restore(db, bytes, secret, now) {
  const { plaintext } = await compactDecrypt(JSON.parse(bytes.toString('utf8')).sealed, stateKey(secret), {
    keyManagementAlgorithms: ['dir'],
    contentEncryptionAlgorithms: ['A256GCM'],
  })
  const { users, sessions, used, selection } = JSON.parse(Buffer.from(plaintext).toString('utf8'))
  if (selection) storeSource(db, selection)
  const addUser = db.prepare('INSERT INTO users VALUES (?,?,?)')
  const addSession = db.prepare('INSERT INTO sessions VALUES (?,?,?,?,?)')
  for (const u of users) addUser.run(u.email, u.subject, u.prefs)
  for (const s of sessions) {
    if (s.expires > now) addSession.run(s.hash, s.email, s.client, s.expires, s.remembered)
  }
  return used.filter((item) => item.expires > now)
}

async function snapshot(db, used, secret) {
  const state = {
    selection: savedSource(db),
    users: db.prepare('SELECT email, subject, prefs FROM users').all(),
    sessions: db.prepare('SELECT hash, email, client, expires, remembered FROM sessions').all(),
    used,
  }
  const sealed = await new CompactEncrypt(Buffer.from(JSON.stringify(state)))
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .encrypt(stateKey(secret))
  return Buffer.from(JSON.stringify({ sealed }))
}

async function attempt(route, req, input, config, store, verification) {
  const now = Math.floor((verification?.clock || Date.now)() / 1000)
  const db = new DatabaseSync(':memory:')
  try {
    const google = auth(db, config, verification)
    const sid = cookie(req, sessionCookie)
    const ticket = route === 'google' ? checkTicket(req, config, now) : null
    if (route === 'google' && !ticket) return reply(403)
    if (!ticket && !/^[\w-]{43}$/.test(sid || '')) {
      if (route === 'session') return challenge(db, google, config)
      if (route === 'logout') return reply(200, {}, google.logout(req))
      return reply(401)
    }
    const prior = await store.read(key)
    if (prior !== null && (typeof prior?.etag !== 'string' || !prior.etag)) return reply(503)
    const used = prior ? await restore(db, prior.bytes, config.secret, now) : []
    const changes = () => db.prepare('SELECT total_changes() AS n').get().n
    const before = changes()
    let result
    if (ticket) {
      if (used.some((item) => item.nonce === ticket.nonce)) return reply(403)
      db.prepare('INSERT INTO challenges VALUES (?,?)').run(ticket.nonce, ticket.expires)
      const original = loginCookie + ticket.raw + '; ' + sessionCookie + (sid || '')
      const cookies = await google.login({ headers: { cookie: original } }, input)
      if (!cookies) return reply(403)
      // Commit nonce consumption and the new session together. A concurrent
      // redemption must retry and see the spent nonce, even after logout.
      used.push({ nonce: ticket.nonce, expires: ticket.expires })
      result = reply(200, {}, cookies)
    } else if (route === 'logout') {
      result = reply(200, {}, google.logout(req))
    } else {
      const user = google.session(req)
      const view = user && familyView(db, config.data, user.profile)
      if (!user) {
        // Issuing a challenge modifies only the in-memory challenges table. Check
        // for a revoked membership before issuing it, so only revocation persists.
        const revoked = changes() !== before
        result = route === 'session' ? challenge(db, google, config) : reply(401)
        if (!revoked) return result
      } else if (route === 'session') {
        const cookies = user.remember ? [google.remember(user, true)] : []
        result = reply(
          200,
          {
            profile: user.profile,
            remember: user.remember,
            ...view.session,
            prefs: preferences(db, user.email, undefined, view),
          },
          cookies,
        )
      } else if (input.profile !== user.profile) {
        return reply(409)
      } else if (route === 'sources' && user.profile !== 1) {
        return reply(403)
      } else if (route !== 'remember' && input.sourceKey !== view.session.sourceKey) {
        return reply(409)
      } else if (route === 'sources') {
        result = reply(changeSource(db, config.data, user.profile, input.selection))
      } else if (route === 'remember') {
        if (typeof input.remember !== 'boolean') return reply(400)
        result = reply(200, {}, [google.remember(user, input.remember)])
      } else if (route === 'preferences') {
        if (!input.patch || !preferences(db, user.email, input.patch, view)) return reply(400)
        result = reply(200)
      } else {
        return reply(200, config.data ? view.expenses() : {})
      }
    }
    if (changes() === before) return result
    const bytes = await snapshot(db, used, config.secret)
    const written = await store.write(key, bytes, prior?.etag ?? null)
    return written === true ? result : null
  } finally {
    db.close()
  }
}

export async function account(route, req, input, config, store, verification) {
  if (!['session', 'google', 'logout', 'remember', 'preferences', 'expenses', 'sources'].includes(route))
    return reply(404)
  if (!input || typeof input !== 'object' || Array.isArray(input)) return reply(400)
  try {
    if (
      !config.origin.startsWith('https://') ||
      new URL(config.origin).origin !== config.origin ||
      config.privateProxy ||
      typeof config.secret !== 'string' ||
      Buffer.byteLength(config.secret) < 32
    ) {
      return reply(503)
    }
    if (
      !config.clientId ||
      config.emails?.length !== 3 ||
      new Set(config.emails).size !== 3 ||
      !config.emails.every((email) => typeof email === 'string' && email)
    ) {
      return route === 'session' ? reply(200, { clientId: null }) : reply(route === 'google' ? 403 : 401)
    }
    // Never release the generated cookie for a failed conditional write.
    for (let i = 0; i < 5; i++) {
      const result = await attempt(route, req, input, config, store, verification)
      if (result) return result
    }
  } catch {
    // Storage errors and invalid snapshots are neither authentication nor a fresh database.
  }
  return reply(503)
}
