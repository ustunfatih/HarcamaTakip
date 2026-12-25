import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPair, SignJWT } from 'jose'
import { account } from './account.mjs'

// No OAuth endpoint, Blob client, deployment credentials or real identities.
const { publicKey, privateKey } = await generateKeyPair('RS256')
const day = 86400
const config = {
  clientId: 'fixture.apps.googleusercontent.com',
  origin: 'https://example.invalid',
  secret: 'synthetic-secret-'.repeat(3),
  emails: ['first', 'second', 'third'].map((name) => name + '@example.invalid'),
}
const pair = (r, key) => r.cookies.find((c) => c.startsWith('__Host-ht4_' + key + '='))?.split(';')[0]
const empty = (status) => ({ status, payload: {}, cookies: [] })

function setup() {
  let time = Date.UTC(2026, 11, 20) / 1000
  let value = null,
    version = 0
  const store = {
    async read() {
      return value
    },
    async write(key, bytes, expected) {
      assert.equal(key, 'accounts-v1.json')
      assert.ok(Buffer.isBuffer(bytes))
      if (expected !== (value?.etag ?? null)) return false
      value = { bytes, etag: String(++version) }
      return true
    },
  }
  const post = (route, input = {}, cookie = '', cfg = config) =>
    account(route, { headers: { cookie } }, input, cfg, store, { keys: publicKey, clock: () => time * 1000 })
  async function challenge() {
    const r = await post('session')
    assert.equal(r.status, 200)
    assert.equal(r.payload.clientId, config.clientId)
    assert.ok(r.payload.nonce)
    assert.match(r.cookies[0], /^__Host-ht4_login=.*; Path=\/; HttpOnly; SameSite=Lax; Secure; Max-Age=600$/)
    assert.equal(r.cookies[0].includes(r.payload.nonce), false)
    return { cookie: pair(r, 'login'), nonce: r.payload.nonce }
  }
  async function token(nonce, profile = 1, claims = {}) {
    return new SignJWT({
      iss: 'https://accounts.google.com',
      aud: config.clientId,
      sub: 'subject-' + profile,
      nonce,
      email: config.emails[profile - 1],
      email_verified: true,
      iat: time,
      exp: time + 3600,
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256' })
      .sign(privateKey)
  }
  async function login(profile = 1, remember = true) {
    const { nonce, cookie } = await challenge()
    const r = await post('google', { credential: await token(nonce, profile), remember }, cookie)
    assert.equal(r.status, 200)
    assert.match(r.cookies[0], /Max-Age=0$/)
    assert.match(r.cookies[1], /^__Host-ht4_session=.*; Path=\/; HttpOnly; SameSite=Lax; Secure/)
    assert.equal(r.cookies[1].includes('Max-Age='), remember)
    if (remember) assert.match(r.cookies[1], /Max-Age=31536000$/)
    return pair(r, 'session')
  }
  return {
    store,
    post,
    token,
    challenge,
    login,
    advance: (seconds) => {
      time += seconds
    },
    version: () => version,
  }
}

test('Anonymous challenges and bad identity proofs never write to Blob', async () => {
  const { post, token, challenge, advance, version } = setup()
  const { cookie, nonce } = await challenge()
  const request = { credential: await token(nonce), remember: true }
  for (const bad of ['', cookie + '.', cookie.replace('=', '=A'), (await challenge()).cookie]) {
    assert.deepEqual(await post('google', request, bad), empty(403))
  }
  for (const claims of [
    { email: 'unlisted@example.invalid' },
    { email_verified: false },
    { nonce: 'other' },
    { aud: 'other' },
  ]) {
    assert.deepEqual(
      await post('google', { ...request, credential: await token(nonce, 1, claims) }, cookie),
      empty(403),
    )
  }
  assert.deepEqual(
    await post('google', request, cookie, { ...config, origin: 'https://other.invalid' }),
    empty(403),
  )
  advance(600)
  assert.deepEqual(await post('google', request, cookie), empty(403))
  assert.equal(version(), 0)
})

test('Only one instance can redeem a challenge, even after immediate logout', async () => {
  const { post, token, challenge, store, version } = setup()
  const { cookie, nonce } = await challenge()
  const request = { credential: await token(nonce), remember: true }
  const results = await Promise.all([post('google', request, cookie), post('google', request, cookie)])
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 403])
  assert.equal(version(), 1)
  const sid = pair(
    results.find((r) => r.status === 200),
    'session',
  )
  const stored = (await store.read()).bytes.toString('utf8')
  for (const secret of [
    config.emails[0],
    config.secret,
    nonce,
    request.credential,
    sid.split('=')[1],
    cookie.split('=')[1],
  ]) {
    assert.equal(stored.includes(secret), false)
  }
  assert.deepEqual(await post('expenses', { profile: 1 }, sid), empty(200))
  assert.equal(version(), 1)
  const loggedOut = await post('logout', {}, sid)
  assert.equal(loggedOut.status, 200)
  assert.ok(loggedOut.cookies.every((c) => c.endsWith('Max-Age=0')))
  assert.deepEqual(await post('expenses', { profile: 1 }, sid), empty(401))
  assert.deepEqual(await post('google', request, cookie), empty(403))
})

test('One-year sliding sessions, browser-only sessions and consent changes', async () => {
  const { post, login, advance } = setup()
  const sid = await login()
  advance(364 * day)
  const session = await post('session', {}, sid)
  assert.deepEqual(session.payload, { profile: 1, remember: true, prefs: {} })
  assert.match(session.cookies[0], /Max-Age=31536000$/)
  advance(364 * day)
  assert.deepEqual(await post('expenses', { profile: 1 }, sid), empty(200))
  const short = await post('remember', { profile: 1, remember: false }, sid)
  assert.equal(short.cookies[0].includes('Max-Age'), false)
  advance(12 * 3600)
  assert.deepEqual(await post('expenses', { profile: 1 }, sid), empty(401))
  const sessionOnly = await login(2, false)
  assert.deepEqual((await post('session', {}, sessionOnly)).cookies, [])
  const long = await post('remember', { profile: 2, remember: true }, sessionOnly)
  assert.match(long.cookies[0], /Max-Age=31536000$/)
  advance(365 * day)
  assert.deepEqual(await post('expenses', { profile: 2 }, sessionOnly), empty(401))
})

test('Authorized members share expense access and keep preferences separate across instances', async () => {
  const { post, login } = setup()
  const [first, second, third] = await Promise.all([login(), login(2), login(3)])
  for (const [i, sid] of [first, second, third].entries()) {
    assert.deepEqual(await post('expenses', { profile: i + 1 }, sid), empty(200))
    assert.deepEqual(
      await post('preferences', { profile: ((i + 1) % 3) + 1, patch: { theme: 'ink' } }, sid),
      empty(409),
    )
    assert.deepEqual(await post('preferences', { profile: i + 1, patch: { entries: [] } }, sid), empty(400))
  }
  const results = await Promise.all([
    post('preferences', { profile: 1, patch: { theme: 'lagoon' } }, first),
    post('preferences', { profile: 1, patch: { quiet: true } }, first),
    post('preferences', { profile: 3, patch: { theme: 'forest' } }, third),
  ])
  assert.ok(results.every((r) => r.status === 200))
  assert.deepEqual((await post('session', {}, first)).payload.prefs, { theme: 'lagoon', quiet: true })
  assert.deepEqual((await post('session', {}, second)).payload.prefs, {})
  assert.deepEqual((await post('session', {}, third)).payload.prefs, { theme: 'forest' })
})

test('Changing identity, site or client never transfers an account', async () => {
  const { post, challenge, token, login } = setup()
  const sid = await login()
  const { nonce, cookie } = await challenge()
  const credential = await token(nonce, 1, { sub: 'different-subject' })
  assert.deepEqual(await post('google', { credential, remember: true }, cookie), empty(403))
  for (const override of [
    { origin: 'https://other.invalid' },
    { clientId: 'other.apps.googleusercontent.com' },
  ]) {
    assert.deepEqual(await post('expenses', { profile: 1 }, sid, { ...config, ...override }), empty(401))
  }
  const changed = { ...config, emails: ['different@example.invalid', ...config.emails.slice(1)] }
  assert.deepEqual(await post('expenses', { profile: 1 }, sid, changed), empty(401))
  assert.deepEqual(await post('expenses', { profile: 1 }, sid), empty(401))
})

test('Private store failures, malformed snapshots and repeated CAS conflicts fail closed', async () => {
  const { post, store, challenge, token, version } = setup()
  const { nonce, cookie } = await challenge()
  const request = { credential: await token(nonce), remember: true }
  store.write = async () => false
  assert.deepEqual(await post('google', request, cookie), empty(503))
  store.read = async () => ({ bytes: Buffer.from('bad'), etag: '1' })
  assert.deepEqual(await post('google', request, cookie), empty(503))
  store.read = async () => {
    throw Error('private diagnostics')
  }
  assert.deepEqual(await post('google', request, cookie), empty(503))
  assert.equal(version(), 0)
})

test('The HTTP handler cannot authorize unknown routes or missing configuration', async () => {
  const { post } = setup()
  assert.deepEqual(await post('refresh'), empty(404))
  assert.deepEqual(await post('session', []), empty(400))
  assert.deepEqual(await post('expenses', { profile: 1 }), empty(401))
  assert.deepEqual(await post('session', {}, '', { ...config, secret: '' }), empty(503))
  assert.deepEqual(await post('session', {}, '', { ...config, clientId: null }), {
    ...empty(200),
    payload: { clientId: null },
  })
})

test('A preferences write racing a logout rechecks the session after the conflict', async () => {
  const { store, login, post } = setup()
  const sid = await login()
  const put = store.write
  store.write = async (...args) => {
    store.write = put
    await post('logout', {}, sid)
    return put(...args)
  }
  const r = await post('preferences', { profile: 1, patch: { theme: 'night' } }, sid)
  assert.deepEqual(r, empty(401))
  assert.deepEqual((await post('session', {}, await login())).payload.prefs, {})
})

test('A missing version or changed secret cannot overwrite existing credentials', async () => {
  const { store, post, login, version } = setup()
  const sid = await login()
  const prior = await store.read()
  const read = store.read
  const wrong = { ...config, secret: 'different-test-secret-'.repeat(3) }
  assert.deepEqual(await post('session', {}, sid, wrong), empty(503))
  store.read = async () => ({ bytes: prior.bytes })
  assert.deepEqual(await post('session', {}, sid), empty(503))
  assert.equal(version(), 1)
  store.read = read
  assert.deepEqual(await post('expenses', { profile: 1 }, sid), empty(200))
})

test('Görünüm ve kart sırası kişiye özeldir, eksik veya yinelenen kartlar reddedilir', async () => {
  const { post, login } = setup()
  const first = await login()
  const second = await login(2)
  const arrangement = ['categories', 'recent', 'upcoming', 'family']
  const patch = { theme: 'porcelain', font: 'Manrope', arrangement }
  assert.equal((await post('preferences', { profile: 1, patch }, first)).status, 200)
  assert.equal(
    (await post('preferences', { profile: 2, patch: { theme: 'powder', font: 'Sora' } }, second)).status,
    200,
  )
  for (const order of [
    [],
    arrangement.slice(1),
    [...arrangement, 'recent'],
    ['recent', ...arrangement.slice(1)],
    ['x', ...arrangement.slice(1)],
  ]) {
    assert.equal(
      (await post('preferences', { profile: 1, patch: { arrangement: order } }, first)).status,
      400,
    )
  }
  assert.deepEqual((await post('session', {}, await login())).payload.prefs, patch)
  assert.deepEqual((await post('session', {}, second)).payload.prefs, { theme: 'powder', font: 'Sora' })
})
