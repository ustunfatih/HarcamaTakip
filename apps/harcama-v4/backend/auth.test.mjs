import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Readable } from 'node:stream'
import test from 'node:test'
import { generateKeyPair, SignJWT } from 'jose'
import { createApp } from '../server.mjs'
import { ledger } from './ledger.mjs'

const { privateKey, publicKey } = await generateKeyPair('RS256')
const clientId = 'unit-test.apps.googleusercontent.com'
const start = Date.UTC(2026, 11, 20) / 1000
const day = 86400

function cookie(response, kind, lifetime, secure = true) {
  const prefix = (secure ? '__Host-' : '') + 'ht4_' + kind + '='
  const raw = response.cookies.find((c) => c.startsWith(prefix))
  assert.ok(raw, kind + ' çerezi bekleniyordu')
  const [pair, ...attributes] = raw.split('; ')
  for (const attribute of ['HttpOnly', 'SameSite=Lax', 'Path=/']) assert.ok(attributes.includes(attribute))
  assert.equal(attributes.includes('Secure'), secure)
  assert.equal(
    attributes.some((a) => a.startsWith('Domain=')),
    false,
  )
  assert.equal(
    attributes.find((a) => a.startsWith('Max-Age=')),
    lifetime == null ? undefined : 'Max-Age=' + lifetime,
  )
  assert.equal(pair === prefix, lifetime === 0)
  return pair
}

function memory(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return db
}

function setup(t, options = {}, refresh, db = memory(t)) {
  let now = start
  const config = {
    clientId,
    origin: 'https://test.invalid',
    planId: 'synthetic',
    emails: ['one@example.test', 'two@example.test', 'three@example.test'],
    ...options,
  }
  const server = createApp({
    db,
    config,
    html: '',
    refresh,
    verification: { keys: publicKey, clock: () => now * 1000 },
  })
  // Invoke the same HTTP handler as production, without a socket, .env files or external requests.
  const [handler] = server.listeners('request')
  const secure = config.origin.startsWith('https://')
  async function post(path, body = {}, session = '', headers = {}) {
    const req = Readable.from([Buffer.from(JSON.stringify(body))])
    req.method = 'POST'
    req.url = '/api/' + path
    req.headers = {
      host: new URL(config.origin).host,
      origin: config.origin,
      cookie: session,
      'content-type': 'application/json',
      'x-harcama': 'v4',
      ...headers,
    }
    const output = new Map()
    let status, payload
    await handler(req, {
      setHeader(name, value) {
        output.set(name.toLowerCase(), value)
      },
      writeHead(code) {
        status = code
      },
      end(value) {
        payload = JSON.parse(value)
      },
    })
    assert.equal(output.get('cache-control'), 'private, no-store')
    return { status, payload, cookies: output.get('set-cookie') ?? [] }
  }
  async function challenge() {
    const response = await post('session')
    assert.equal(response.status, 200)
    assert.equal(response.payload.clientId, clientId)
    const login = cookie(response, 'login', 600, secure)
    const { nonce } = response.payload
    assert.ok(nonce && !login.includes(nonce))
    return { login, nonce }
  }
  async function token(nonce, profile = 1, overrides = {}, key = privateKey) {
    return new SignJWT({
      aud: clientId,
      iss: 'https://accounts.google.com',
      sub: 'subject-' + profile,
      nonce,
      iat: now,
      exp: now + 3600,
      email: config.emails[profile - 1],
      email_verified: true,
      ...overrides,
    })
      .setProtectedHeader({ alg: 'RS256' })
      .sign(key)
  }
  async function signIn(profile = 1, remember = true) {
    const { login, nonce } = await challenge()
    const response = await post('google', { credential: await token(nonce, profile), remember }, login)
    assert.equal(response.status, 200)
    cookie(response, 'login', 0, secure)
    return cookie(response, 'session', remember ? 365 * day : null, secure)
  }
  return {
    post,
    challenge,
    token,
    signIn,
    advance: (seconds) => {
      now += seconds
    },
    store: ledger(db),
    config,
  }
}

test('Giriş ayarları olmadan kapalı kalır, özel uçlar oturum ister', async (t) => {
  const { post } = setup(t, { clientId: null, emails: [] })
  assert.deepEqual(await post('session'), { status: 200, payload: { clientId: null }, cookies: [] })
  assert.equal((await post('google', { credential: 'not-a-token', remember: true })).status, 403)
  for (const endpoint of ['expenses', 'preferences', 'remember']) {
    assert.equal((await post(endpoint, { profile: 1, remember: true, patch: { quiet: true } })).status, 401)
  }
})

test('API istekleri tam origin, host, uygulama başlığı ve JSON gerektirir', async (t) => {
  const { signIn, post } = setup(t)
  const sid = await signIn()
  for (const headers of [
    { origin: 'https://other.invalid' },
    { origin: undefined },
    { host: 'other.invalid' },
    { 'x-harcama': undefined },
    { 'content-type': 'text/plain' },
  ]) {
    assert.equal((await post('expenses', { profile: 1 }, sid, headers)).status, 403)
  }
  assert.equal((await post('preferences', [], sid)).status, 400)
  assert.equal((await post('preferences', { patch: { gameLine: 'x'.repeat(65536) } }, sid)).status, 400)
})

test('İmzalı kimlik bilgisi izin listesi, doğrulanmış e-posta, alıcı ve süre denetiminden geçer', async (t) => {
  const { post, challenge, token } = setup(t)
  const unrelated = await generateKeyPair('RS256')
  for (const override of [
    { email: 'outside@example.test' },
    { email_verified: false },
    { email_verified: 'true' },
    { email: undefined },
    { sub: '' },
    { aud: 'other-app' },
    { azp: 'other-app' },
    { iss: 'https://other.invalid' },
    { nonce: 'wrong' },
    { exp: start - 60 },
    { iat: start - 660 },
    { iat: start + 60 },
    { exp: undefined },
    { nonce: undefined },
    null, // right claims, unrelated signing key
  ]) {
    const { nonce, login } = await challenge()
    const credential = await token(nonce, 1, override ?? {}, override ? privateKey : unrelated.privateKey)
    const res = await post('google', { credential, remember: true }, login)
    assert.equal(res.status, 403, JSON.stringify(override))
    assert.deepEqual(res.cookies, [])
  }
})

test('Giriş kodu tek kullanımlıktır ve 10 dakika sonunda geçersizleşir', async (t) => {
  const { challenge, token, post, advance } = setup(t)
  const first = await challenge()
  const body = { credential: await token(first.nonce), remember: true }
  assert.equal((await post('google', body)).status, 403)
  assert.equal((await post('google', body, first.login)).status, 200)
  assert.equal((await post('google', body, first.login)).status, 403)
  const last = await challenge()
  advance(600)
  const fresh = { credential: await token(last.nonce), remember: false }
  assert.equal((await post('google', fresh, last.login)).status, 403)
})

function sharedOrigins(t) {
  const db = memory(t)
  const local = setup(t, { origin: 'http://localhost:5173' }, undefined, db)
  const tailnet = setup(t, { origin: 'https://family.tailnet.invalid' }, undefined, db)
  return [
    { source: local, other: tailnet, rename: (pair) => '__Host-' + pair },
    { source: tailnet, other: local, rename: (pair) => pair.replace(/^__Host-/, '') },
  ]
}

test('Ortak veritabanında giriş kodunu yalnız onu üreten köken kullanabilir', async (t) => {
  for (const { source, other, rename } of sharedOrigins(t)) {
    const { nonce, login } = await source.challenge()
    const body = { credential: await source.token(nonce), remember: true }
    const rejected = await other.post('google', body, rename(login))
    assert.equal(rejected.status, 403)
    assert.deepEqual(rejected.cookies, [])
    assert.equal((await other.post('logout', {}, rename(login))).status, 200)
    assert.equal((await source.post('google', body, login)).status, 200)
    assert.equal((await source.post('google', body, login)).status, 403)
  }
})

test('Localhost ile HTTPS aynı hesapları paylaşır, oturumları ayrı kalır', async (t) => {
  for (const { source, other, rename } of sharedOrigins(t)) {
    const sid = await source.signIn()
    const copied = rename(sid)
    assert.equal((await other.post('expenses', { profile: 1 }, copied)).status, 401)
    const guest = await other.post('session', {}, copied)
    assert.equal(guest.payload.profile, undefined)
    assert.ok(guest.payload.nonce)
    assert.equal((await other.post('logout', {}, copied)).status, 200)
    const patch = { theme: source.config.origin.startsWith('https:') ? 'night' : 'sky' }
    assert.equal((await source.post('preferences', { profile: 1, patch }, sid)).status, 200)
    const otherSid = await other.signIn()
    assert.deepEqual((await other.post('session', {}, otherSid)).payload.prefs, patch)
    await source.post('logout', {}, sid)
    assert.equal((await other.post('expenses', { profile: 1 }, otherSid)).status, 200)
  }
})

test('Üç kullanıcı aile harcamalarını görür, kişisel ayarlar ayrı kalır', async (t) => {
  const { post, signIn, store, config } = setup(t)
  const snapshot = {
    updatedAt: '2026-12-20T00:00:00Z',
    entries: [1, 2, 3].map((person) => ({
      id: 'test-' + person,
      date: '2026-12-18',
      name: 'Örnek',
      amount: person * 100,
      cat: 0,
      person,
      account: '🟩 Bonus',
    })),
  }
  const first = await signIn(1)
  assert.deepEqual((await post('expenses', { profile: 1 }, first)).payload, { entries: [], updatedAt: null })
  store.put(config.planId, snapshot)
  const sessions = [first, await signIn(2), await signIn(3)]
  for (const [i, sid] of sessions.entries()) {
    const profile = i + 1
    const current = await post('session', {}, sid)
    assert.deepEqual(current.payload, { profile, remember: true, prefs: {} })
    const expenses = await post('expenses', { profile }, sid)
    assert.equal(expenses.status, 200)
    assert.deepEqual(expenses.payload, snapshot)
    const patch = { theme: ['ink', 'night', 'lagoon'][i] }
    assert.equal((await post('preferences', { profile, patch }, sid)).status, 200)
  }
  for (const path of ['expenses', 'preferences', 'remember']) {
    assert.equal(
      (await post(path, { profile: 2, patch: { theme: 'sky' }, remember: false }, first)).status,
      409,
    )
  }
  for (const patch of [{ entries: [] }, { theme: 'unknown' }, { cuts: [0, 1, 2, 29] }, { large: 'true' }]) {
    assert.equal((await post('preferences', { profile: 1, patch }, first)).status, 400)
  }
  assert.equal((await post('preferences', { profile: 1, patch: { quiet: true } }, first)).status, 200)
  const again = await signIn(1)
  assert.deepEqual((await post('session', {}, again)).payload.prefs, { theme: 'ink', quiet: true })
  assert.deepEqual((await post('session', {}, sessions[1])).payload.prefs, { theme: 'night' })
  assert.deepEqual(store.get(config.planId), snapshot)
})

test('Hesap kimliği sabittir ve izin listesinden çıkarma oturumu sonlandırır', async (t) => {
  const { post, token, challenge, signIn, config } = setup(t)
  const sid = await signIn(1)
  const { nonce, login } = await challenge()
  const credential = await token(nonce, 1, { sub: 'different-subject' })
  assert.equal((await post('google', { credential, remember: true }, login)).status, 403)
  const original = config.emails[0]
  config.emails[0] = 'new@example.test'
  assert.equal((await post('expenses', { profile: 1 }, sid)).status, 401)
  config.emails[0] = original
  assert.equal((await post('expenses', { profile: 1 }, sid)).status, 401)
})

test('Hatırlanan oturum açılışta 365 gün uzar ve hareketsiz kalırsa sona erer', async (t) => {
  const { signIn, post, advance } = setup(t)
  const sid = await signIn(1, false)
  const enabled = await post('remember', { profile: 1, remember: true }, sid)
  assert.equal(enabled.status, 200)
  const saved = cookie(enabled, 'session', 365 * day)
  advance(364 * day)
  const renewed = await post('session', {}, saved)
  assert.equal(renewed.payload.remember, true)
  const active = cookie(renewed, 'session', 365 * day)
  advance(2 * day)
  assert.equal((await post('expenses', { profile: 1 }, active)).status, 200)
  advance(363 * day)
  assert.equal((await post('expenses', { profile: 1 }, active)).status, 401)
  assert.ok((await post('session', {}, active)).payload.nonce)
})

test('Hatırlama kapanınca çerez kalıcı olmaz ve 12 saatlik sınır uzamaz', async (t) => {
  const { post, signIn, advance } = setup(t, { origin: 'http://localhost:5173' })
  const sid = await signIn()
  const disabled = await post('remember', { profile: 1, remember: false }, sid)
  const temp = cookie(disabled, 'session', null, false)
  advance(12 * 3600 - 1)
  const current = await post('session', {}, temp)
  assert.deepEqual(current.payload, { profile: 1, remember: false, prefs: {} })
  assert.deepEqual(current.cookies, [])
  advance(1)
  assert.equal((await post('expenses', { profile: 1 }, temp)).status, 401)
})

test('Çıkış çerezleri siler, sunucudaki oturumu ve bekleyen girişi iptal eder', async (t) => {
  const { post, signIn, challenge, token } = setup(t)
  const sid = await signIn()
  const { nonce, login } = await challenge()
  const logout = await post('logout', {}, sid + '; ' + login)
  assert.equal(logout.status, 200)
  cookie(logout, 'session', 0)
  cookie(logout, 'login', 0)
  assert.equal((await post('expenses', { profile: 1 }, sid)).status, 401)
  assert.equal((await post('google', { credential: await token(nonce), remember: true }, login)).status, 403)
})

test('Yerel yenileme sadece doğrulanmış birinci hesapta, sabit işlemle ve dakika sınırıyla çalışır', async (t) => {
  let calls = 0
  const { post, signIn } = setup(t, { origin: 'http://localhost:5173' }, async (...args) => {
    assert.deepEqual(args, [])
    calls++
  })
  assert.equal((await post('refresh', { profile: 1 })).status, 401)
  const other = await signIn(2)
  assert.equal((await post('refresh', { profile: 1 }, other)).status, 409)
  assert.equal((await post('refresh', { profile: 2 }, other)).status, 403)
  const owner = await signIn(1)
  assert.equal((await post('session', {}, owner)).payload.canSync, true)
  assert.equal((await post('refresh', { profile: 1, tool: 'unknown' }, owner)).status, 200)
  assert.equal((await post('refresh', { profile: 1 }, owner)).status, 429)
  assert.equal(calls, 1)
})
test('Paylaşılan sunucuda oturum sahibi yerel Codex çalıştıramaz', async (t) => {
  const { post, signIn } = setup(t, {}, async () => assert.fail())
  assert.equal((await post('refresh', { profile: 1 }, await signIn())).status, 403)
})
test('Tailscale HTTPS çerezi v4 API yoluna özeldir ve uzaktan MCP başlatılamaz', async (t) => {
  const { post, token } = setup(t, { origin: 'https://family.example.ts.net:45173', privateProxy: true })
  const call = (path, body, sid, headers) => post('harcama-v4/' + path, body, sid, headers)
  assert.equal((await post('session')).status, 404)
  const request = await call('session')
  const extract = (response, kind) => {
    const raw = response.cookies.find((c) => c.startsWith('__Secure-ht4_' + kind + '='))
    assert.match(raw, /; Path=\/api\/harcama-v4\/; HttpOnly; SameSite=Lax; Secure/)
    assert.doesNotMatch(raw, /; Domain=/i)
    return raw.split(';')[0]
  }
  const credential = await token(request.payload.nonce)
  const result = await call('google', { credential, remember: true }, extract(request, 'login'))
  const sid = extract(result, 'session')
  assert.equal((await call('expenses', { profile: 1 }, sid)).status, 200)
  assert.equal((await call('refresh', { profile: 1 }, sid)).status, 403)
  assert.equal(
    (await call('expenses', { profile: 1 }, sid, { origin: 'https://family.example.ts.net:8443' })).status,
    403,
  )
  await call('logout', {}, sid)
  assert.equal((await call('expenses', { profile: 1 }, sid)).status, 401)
})
test('Özel dosyalar ve ayarlar doğrudan sunulmaz, canlı HTML istek başına ayrı nonce alır', async (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const app = createApp({
    db,
    config: { origin: 'http://localhost:5173' },
    html: '<html lang="tr"><script></script></html>',
  })
  const [get] = app.listeners('request')
  async function render(url) {
    let status = 200,
      body,
      headers = {}
    await get(
      { url, method: 'GET', headers: { host: 'localhost:5173' } },
      {
        setHeader(k, v) {
          headers[k] = v
        },
        writeHead(value) {
          status = value
        },
        end(s) {
          body = s
        },
      },
    )
    return { body, headers, status }
  }
  for (const url of [
    '/.env.local',
    '/.private.local/.env.ledger.local',
    '/api/expenses',
    '/preview/index.html',
    '/server.mjs',
  ]) {
    assert.equal((await render(url)).status, 404)
  }
  const page = await render('/?telefon')
  assert.match(page.body, /data-live="\d{4}-\d\d-\d\d"/)
  const n = page.body.match(/<script nonce="([^"]+)"/)[1]
  assert.ok(page.headers['Content-Security-Policy'].includes("'nonce-" + n + "'"))
  assert.ok(!(await render('/')).body.includes(n))
  assert.equal(page.headers['Cache-Control'], 'private, no-store')
})

test('Yerel sunucu da tek kartla başlar, diğer hesapları ve planları göndermeden aile seçimini uygular', async (t) => {
  const { post, signIn, store, config } = setup(t)
  const owner = await signIn(1),
    member = await signIn(2)
  const accounts = [
    { id: 'a', name: '🟩 Bonus', type: 'creditCard' },
    { id: 'b', name: 'Nakit', type: 'cash' },
  ]
  const rows = accounts.map((a) => ({ account: a.name, person: 2 }))
  const data = { entries: rows, installments: rows }
  store.put(config.planId, data)
  assert.deepEqual((await post('expenses', { profile: 2 }, member)).payload.entries, [rows[0]])
  const source = { id: 'tr', currency: 'TRY', name: 'Aile', accounts }
  store.put(config.planId, { ...data, source })
  const key = async () => (await post('session', {}, member)).payload.sourceKey
  const input = { sourceKey: await key(), selection: { planId: 'tr', accountIds: ['b'] } }
  assert.equal((await post('sources', { ...input, profile: 2 }, member)).status, 403)
  assert.equal((await post('sources', { ...input, profile: 1 }, owner)).status, 200)
  const load = async () => (await post('expenses', { profile: 2, sourceKey: await key() }, member)).payload
  assert.deepEqual((await load()).entries, [rows[1]])
  assert.deepEqual((await load()).installments, [rows[1]])
  store.put(config.planId, { ...data, source: { ...source, accounts: [accounts[0]] } })
  assert.deepEqual((await load()).entries, [])
  assert.deepEqual((await load()).installments, [])
})

test('Elle eklenen taksitlerde hesap değiştirmek görünmeyen planları silmez', async (t) => {
  const { post, signIn, store, config } = setup(t)
  const sid = await signIn(1)
  const call = async (route, body) =>
    post(route, { profile: 1, sourceKey: (await session()).sourceKey, ...body }, sid)
  const session = async () => (await post('session', {}, sid)).payload
  const plan = { id: 'old', name: 'Telefon', start: '2027-03-01', amount: 120, count: 6, person: 1, cat: 0 }
  const save = (plans) => call('preferences', { patch: { plans } })
  assert.equal((await save([plan])).status, 200)
  const accounts = [
    { id: 'a', name: '🟩 Bonus', type: 'creditCard' },
    { id: 'b', name: 'Nakit', type: 'cash' },
  ]
  const source = { id: 'tr', currency: 'TRY', name: 'Aile', accounts }
  store.put(config.planId, { entries: [], installments: [], source })
  const choose = (accountIds) => call('sources', { selection: { planId: 'tr', accountIds } })
  assert.equal((await session()).prefs.plans[0].accountId, 'a')
  await choose(['b'])
  assert.deepEqual((await session()).prefs.plans, [])
  assert.equal((await save([{ ...plan, id: 'copy', accountId: 'a' }])).status, 400)
  assert.equal((await save([{ ...plan, id: 'other', accountId: 'b' }])).status, 200)
  await choose(['a', 'b'])
  assert.deepEqual(
    (await session()).prefs.plans.map((p) => p.id),
    ['old', 'other'],
  )
  await choose(['a'])
  await save([])
  await choose(['b'])
  assert.equal((await session()).prefs.plans[0].id, 'other')
})
