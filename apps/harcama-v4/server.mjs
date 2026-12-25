import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { auth } from './backend/auth.mjs'
import { database, localDay, settings } from './backend/config.mjs'
import { ledger } from './backend/ledger.mjs'
import { preferences } from './backend/preferences.mjs'
import { changeSource, familyView } from './backend/sources.mjs'

async function body(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 65536) return null
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return null
  }
}

export function createApp({ db, config, html, verification, refresh }) {
  const { origin, planId } = config
  const { host } = new URL(origin)
  const google = auth(db, config, verification)
  const data = ledger(db)
  let refreshing = false,
    lastAttempt = 0
  const maySync = (user) =>
    !!refresh && user.profile === 1 && ['localhost', '127.0.0.1'].includes(new URL(origin).hostname)
  return createServer(async (req, res) => {
    const send = (status, payload = {}, cookies = []) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      if (cookies.length) res.setHeader('Set-Cookie', cookies)
      res.writeHead(status)
      res.end(JSON.stringify(payload))
    }
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
    res.setHeader('X-Frame-Options', 'DENY')
    try {
      if (req.headers.host !== host) return send(403)
      let path = req.url.split('?')[0]
      const prefix = config.privateProxy ? '/api/harcama-v4/' : '/api/'
      if (req.method === 'GET' && ['/', '/index.html'].includes(path)) {
        const nonce = randomBytes(18).toString('base64')
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.setHeader(
          'Content-Security-Policy',
          `default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; script-src 'nonce-${nonce}' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; font-src 'self' data:; img-src 'self' data: https://*.googleusercontent.com; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/`,
        )
        return res.end(
          html
            .replace(
              '<html lang="tr">',
              '<html lang="tr" data-live="' + localDay() + '" data-api="' + prefix + '">',
            )
            .replace('<script>', '<script nonce="' + nonce + '">'),
        )
      }
      // Every API call has an exact browser origin and custom header. No cross-origin API.
      if (req.method !== 'POST' || !path.startsWith(prefix)) return send(404)
      path = '/api/' + path.slice(prefix.length)
      if (
        req.headers.origin !== origin ||
        req.headers['x-harcama'] !== 'v4' ||
        req.headers['content-type'] !== 'application/json'
      )
        return send(403)
      const input = await body(req)
      if (!input || typeof input !== 'object' || Array.isArray(input)) return send(400)
      if (path === '/api/logout') return send(200, {}, google.logout(req))
      if (path === '/api/google') {
        const cookies = await google.login(req, input)
        return cookies ? send(200, {}, cookies) : send(403)
      }
      const user = google.session(req)
      const snapshot = user && data.get(planId)
      const view = user && familyView(db, snapshot, user.profile)
      if (path === '/api/session') {
        if (!user) {
          const challenge = google.challenge()
          return send(200, challenge.data, challenge.cookies)
        }
        const cookies = user.remember ? [google.remember(user, true)] : []
        return send(
          200,
          {
            profile: user.profile,
            remember: user.remember,
            ...view.session,
            prefs: preferences(db, user.email, undefined, view),
            ...(maySync(user) ? { canSync: true } : {}),
          },
          cookies,
        )
      }
      if (!user) return send(401)
      if (user.profile !== input.profile) return send(409)
      if (path === '/api/remember' && typeof input.remember === 'boolean')
        return send(200, {}, [google.remember(user, input.remember)])
      if (path === '/api/sources' && user.profile !== 1) return send(403)
      if (input.sourceKey !== view.session.sourceKey) return send(409)
      if (path === '/api/sources') return send(changeSource(db, snapshot, user.profile, input.selection))
      if (path === '/api/preferences' && input.patch)
        return send(preferences(db, user.email, input.patch, view) ? 200 : 400)
      if (path === '/api/refresh') {
        if (!maySync(user)) return send(403)
        if (refreshing || Date.now() - lastAttempt < 60000) return send(429)
        refreshing = true
        lastAttempt = Date.now()
        try {
          await refresh()
        } catch {
          return send(502)
        } finally {
          refreshing = false
        }
        if (!google.session(req)) return send(401)
      }
      if (path === '/api/refresh') return send(200, familyView(db, data.get(planId), user.profile).expenses())
      if (path === '/api/expenses') return send(200, view.expenses())
      return send(404)
    } catch {
      if (!res.headersSent) send(500)
      else res.destroy()
    }
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.umask(0o077)
  const config = settings()
  const html = readFileSync(new URL('./preview/index.html', import.meta.url), 'utf8')
  if (!config.clientId) console.warn('Google giriş ayarları eksik. Aile verilerine erişim kapalı.')
  const url = new URL(config.origin)
  const db = database()
  const refresh = async () => {
    const { withYnab } = await import('./backend/codex.mjs')
    const { readBudgets } = await import('./backend/ledger.mjs')
    const store = ledger(db)
    const { planId, linkId } = config
    const next = await withYnab(linkId, (call) =>
      readBudgets(call, planId, localDay(), store.get(planId), config.secondaryPlanId),
    )
    store.put(planId, next)
  }
  createApp({ db, config, html, refresh }).listen(+(url.port || 5173), '127.0.0.1', () => {
    console.log('HarcamaTakip v4 · ' + config.origin)
  })
  if (config.tailnetOrigin) {
    const proxy = { ...config, origin: config.tailnetOrigin, privateProxy: true }
    createApp({ db, config: proxy, html }).listen(15173, '127.0.0.1', () => {
      console.log('HarcamaTakip v4 · ' + proxy.origin)
    })
  }
}
