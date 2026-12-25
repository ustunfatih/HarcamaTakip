import { createHash, randomBytes } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const random = () => randomBytes(32).toString('base64url')
const day = 86400
const longLife = 365 * day
const shortLife = 12 * 3600
const loginLife = 600

export function auth(
  db,
  { clientId, emails, origin, privateProxy },
  { keys = googleKeys, clock = Date.now } = {},
) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS challenges (hash TEXT PRIMARY KEY, expires INTEGER);
    CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, subject TEXT UNIQUE NOT NULL, prefs TEXT);
    CREATE TABLE IF NOT EXISTS family (id INTEGER PRIMARY KEY CHECK(id=1), selection TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, email TEXT NOT NULL, client TEXT NOT NULL, expires INTEGER, remembered INTEGER);
  `)
  const secure = origin.startsWith('https://')
  // Keep established localhost sessions. Every other origin has its own namespace.
  const scope = origin === 'http://localhost:5173' ? '' : origin + '\0'
  const digest = (value) => createHash('sha256').update(scope).update(value).digest('hex')
  // HTTPS cookies are shared across ports. Keep the tailnet cookie off unrelated app paths.
  const path = privateProxy ? '/api/harcama-v4/' : '/'
  const now = () => Math.floor(clock() / 1000)
  const name = (key) => (privateProxy ? '__Secure-' : secure ? '__Host-' : '') + 'ht4_' + key
  function cookie(key, value, lifetime) {
    return (
      name(key) +
      '=' +
      value +
      '; Path=' +
      path +
      '; HttpOnly; SameSite=Lax' +
      (secure ? '; Secure' : '') +
      (lifetime == null ? '' : '; Max-Age=' + lifetime)
    )
  }
  function value(req, key) {
    const prefix = name(key) + '='
    return (
      (req.headers.cookie || '')
        .split(';')
        .map((c) => c.trim())
        .find((s) => s.startsWith(prefix))
        ?.slice(prefix.length) || ''
    )
  }
  function challenge() {
    if (!clientId) return { data: { clientId: null }, cookies: [] }
    db.prepare('DELETE FROM challenges WHERE expires <= ?').run(now())
    db.prepare('DELETE FROM sessions WHERE expires <= ?').run(now())
    const secret = random()
    const nonce = digest(secret)
    db.prepare('INSERT INTO challenges VALUES (?,?)').run(nonce, now() + loginLife)
    return { data: { clientId, nonce }, cookies: [cookie('login', secret, loginLife)] }
  }
  function session(req) {
    const sid = value(req, 'session')
    if (!clientId || !sid) return null
    const hash = digest(sid)
    const data = db
      .prepare('SELECT email,remembered FROM sessions WHERE hash=? AND expires>? AND client=?')
      .get(hash, now(), clientId)
    if (!data) return null
    const profile = emails.indexOf(data.email) + 1
    if (!profile) {
      db.prepare('DELETE FROM sessions WHERE hash=?').run(hash)
      return null
    }
    return { profile, email: data.email, remember: !!data.remembered, hash, sid }
  }
  function logout(req) {
    db.prepare('DELETE FROM sessions WHERE hash=?').run(digest(value(req, 'session')))
    db.prepare('DELETE FROM challenges WHERE hash=?').run(digest(value(req, 'login')))
    return [cookie('session', '', 0), cookie('login', '', 0)]
  }
  function remember(user, enabled) {
    db.prepare('UPDATE sessions SET expires=?,remembered=? WHERE hash=?').run(
      now() + (enabled ? longLife : shortLife),
      Number(enabled),
      user.hash,
    )
    return cookie('session', user.sid, enabled ? longLife : null)
  }
  async function login(req, { credential, remember }) {
    if (
      !clientId ||
      typeof credential !== 'string' ||
      credential.length > 8192 ||
      typeof remember !== 'boolean'
    )
      return null
    const nonce = digest(value(req, 'login'))
    if (!db.prepare('DELETE FROM challenges WHERE hash=? AND expires>?').run(nonce, now()).changes)
      return null
    let claims
    try {
      const result = await jwtVerify(credential, keys, {
        algorithms: ['RS256'],
        audience: clientId,
        issuer: ['accounts.google.com', 'https://accounts.google.com'],
        requiredClaims: ['exp', 'iat', 'sub', 'nonce', 'email', 'email_verified'],
        currentDate: new Date(clock()),
        maxTokenAge: loginLife,
        clockTolerance: 5,
      })
      claims = result.payload
    } catch {
      return null
    }
    const email = typeof claims.email === 'string' && claims.email.trim().toLowerCase()
    if (
      !email ||
      !emails.includes(email) ||
      claims.email_verified !== true ||
      claims.nonce !== nonce ||
      typeof claims.sub !== 'string' ||
      !claims.sub ||
      claims.sub.length > 255 ||
      (claims.azp != null && claims.azp !== clientId)
    )
      return null
    // Pin the verified Google account ID. A new subject cannot inherit an old account.
    db.prepare('INSERT OR IGNORE INTO users (email,subject) VALUES (?,?)').run(email, claims.sub)
    if (!db.prepare('SELECT 1 FROM users WHERE email=? AND subject=?').get(email, claims.sub)) return null
    logout(req)
    const sid = random()
    db.prepare('INSERT INTO sessions VALUES (?,?,?,?,?)').run(
      digest(sid),
      email,
      clientId,
      now() + (remember ? longLife : shortLife),
      Number(remember),
    )
    return [cookie('login', '', 0), cookie('session', sid, remember ? longLife : null)]
  }
  return { challenge, session, login, logout, remember }
}
