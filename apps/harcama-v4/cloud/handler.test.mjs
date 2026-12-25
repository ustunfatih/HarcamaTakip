import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import { generateKeyPair, SignJWT } from 'jose'
import { origin, run } from './handler.mjs'

// The publisher, Google verifier and private object store all run in memory.
const publisher = generateKeyPairSync('ed25519')
const key = publisher.publicKey.export({ type: 'spki', format: 'pem' })
const google = await generateKeyPair('RS256')
const start = Date.UTC(2026, 11, 21, 10)
const host = new URL(origin).host
const clientId = 'fixture.apps.googleusercontent.com'
const emails = [1, 2, 3].map((i) => 'synthetic_member_' + i + '@gmail.com')
const updatedAt = new Date(start).toISOString()
const data = {
  from: '2025-01-01',
  until: '2026-12-21',
  updatedAt,
  entries: [
    {
      id: 'fixture-entry',
      date: '2026-12-19',
      person: 3,
      name: 'Örnek market',
      cat: 0,
      amount: 24.95,
      account: '🟩 Bonus',
    },
  ],
  installments: [
    {
      id: 'fixture-plan',
      start: '2027-01-01',
      person: 2,
      name: 'Örnek telefon',
      cat: 2,
      amount: 120,
      count: 3,
      scheduled: true,
      account: '🟩 Bonus',
    },
  ],
}

function signed(patch = {}, time = start, signer = publisher.privateKey) {
  const body = gzipSync(JSON.stringify({ origin, emails, clientId, data, ...patch }))
  const message = Buffer.concat([Buffer.from('HT4:' + time + ':'), body])
  const headers = {
    host,
    'content-type': 'application/octet-stream',
    'x-ht4-at': String(time),
    'x-ht4-signature': sign(null, message, signer).toString('base64url'),
  }
  return { method: 'POST', headers, body }
}

function fixture() {
  const objects = new Map()
  let version = 0
  let time = start
  const now = () => time
  const store = {
    async read(path) {
      return objects.get(path) ?? null
    },
    async write(path, bytes, expected) {
      if ((objects.get(path)?.etag ?? null) !== expected) return false
      objects.set(path, { bytes: Buffer.from(bytes), etag: 'v' + ++version })
      return true
    },
  }
  const options = {
    key,
    now,
    store,
    secret: randomBytes(32).toString('base64url'),
    verification: { keys: google.publicKey, clock: now },
  }
  const publish = (request = signed({}, now())) => run('publish', request, options)
  const ready = (patch = {}) => run('ready', { method: 'GET', headers: { host } }, { ...options, ...patch })
  const api = (route, body = {}, cookie = '', headers = {}) =>
    run(
      route,
      {
        method: 'POST',
        headers: { host, origin, 'x-harcama': 'v4', 'content-type': 'application/json', cookie, ...headers },
        body,
      },
      options,
    )

  async function identity(profile, claims = {}) {
    const challenge = await api('session')
    assert.equal(challenge.status, 200)
    assert.equal(challenge.payload.clientId, clientId)
    assert.deepEqual(Object.keys(challenge.payload).sort(), ['clientId', 'nonce'])
    const cookie = challenge.cookies[0].split(';')[0]
    const iat = Math.floor(now() / 1000)
    const credential = await new SignJWT({
      sub: 'synthetic-subject-' + profile,
      aud: clientId,
      iss: 'https://accounts.google.com',
      iat,
      exp: iat + 3600,
      nonce: challenge.payload.nonce,
      email: emails[profile - 1],
      email_verified: true,
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256' })
      .sign(google.privateKey)
    return () => api('google', { credential, remember: true }, cookie)
  }
  async function login(profile) {
    const send = await identity(profile)
    const response = await send()
    assert.equal(response.status, 200)
    assert.deepEqual(response.payload, {})
    const sid = response.cookies.find((c) => c.startsWith('__Host-ht4_session='))
    assert.match(sid, /HttpOnly; SameSite=Lax; Secure; Max-Age=31536000$/)
    assert.equal((await send()).status, 403)
    return sid.split(';')[0]
  }
  return {
    objects,
    store,
    publish,
    ready,
    api,
    identity,
    login,
    options,
    version: () => version,
    advance: (ms) => {
      time += ms
    },
  }
}

test('Hazırlık kontrolü ilk yüklemeyi ayırt eder ve yalnızca dağıtım bilgisini verir', async () => {
  const { ready, publish, api, version } = fixture()
  assert.deepEqual(await ready({ secret: '' }), { status: 503, payload: { version: 4, ready: false } })
  const publicInfo = {
    version: 4,
    sourceVersion: 2,
    catalogReady: false,
    ready: true,
    keyId: createHash('sha256').update(key).digest('hex'),
    time: start,
  }
  assert.deepEqual(await ready(), { status: 200, payload: { ...publicInfo, initialized: false } })
  assert.equal((await api('session')).status, 503)
  assert.deepEqual(await publish(), { status: 200, payload: { saved: true, updatedAt } })
  assert.deepEqual(await ready(), { status: 200, payload: { ...publicInfo, initialized: true } })
  assert.equal(version(), 1)
})

test('İmza, zaman, alan adı, gövde ve tür doğrulanmadan kayıt yapılmaz', async () => {
  const { publish, version } = fixture()
  const original = signed()
  const wrongKey = generateKeyPairSync('ed25519').privateKey
  for (const request of [
    signed({}, start - 180001),
    signed({}, start + 180001),
    signed({}, start, wrongKey),
    { ...original, body: signed({ clientId: 'another.apps.googleusercontent.com' }).body },
    ...[
      { host: 'other.invalid' },
      { 'content-type': 'application/json' },
      { 'x-ht4-at': String(start - 1) },
      { 'x-ht4-signature': undefined },
    ].map((headers) => ({ ...original, headers: { ...original.headers, ...headers } })),
  ]) {
    assert.deepEqual(await publish(request), { status: 403, payload: {} })
  }
  for (const patch of [
    { origin: 'https://other.invalid' },
    { emails: [emails[0], emails[1], emails[1]] },
    { clientId: '' },
    { data: { ...data, installments: null } },
  ]) {
    assert.deepEqual(await publish(signed(patch)), { status: 400, payload: {} })
  }
  assert.equal(version(), 0)
})

test('Aynı aktarım tekrarlanabilir, eski sürüm ve eksik dönem geçerli veriyi değiştiremez', async () => {
  const { publish, version, advance } = fixture()
  const request = signed()
  const first = await publish(request)
  assert.equal(first.status, 200)
  assert.deepEqual(await publish(request), first)
  assert.equal((await publish(signed({ emails: [...emails].reverse() }))).status, 409)
  assert.equal((await publish(signed({ clientId: 'other.apps.googleusercontent.com' }))).status, 409)
  assert.equal(version(), 1)
  const later = new Date(start + 1000).toISOString()
  const next = signed({ data: { ...data, updatedAt: later } }, start + 1000)
  assert.equal((await publish(next)).status, 200)
  assert.equal((await publish(request)).status, 409)
  assert.equal(
    (await publish(signed({ data: { ...data, updatedAt: later, until: '2026-12-20' } }))).status,
    409,
  )
  advance(182000)
  assert.equal((await publish(next)).status, 403)
  assert.equal(version(), 2)
})

test('Koşullu yazma çatışması ve okunamayan yeni kayıt başarı sayılmaz', async () => {
  const { store, publish } = fixture()
  store.write = async () => false
  assert.equal((await publish()).status, 409)
  store.write = async () => true
  assert.equal((await publish()).status, 503)
})

test('Tarayıcı uçları yalnızca doğru kaynaktan ve doğru boyutta JSON isteği kabul eder', async () => {
  const { options, api, version } = fixture()
  assert.equal((await run('session', { method: 'GET' }, options)).status, 405)
  for (const headers of [
    { origin: undefined },
    { origin: 'https://other.invalid' },
    { host: 'other.invalid' },
    { 'x-harcama': undefined },
    { 'content-type': 'text/plain' },
  ])
    assert.equal((await api('session', {}, '', headers)).status, 403)
  assert.equal((await api('refresh')).status, 401)
  for (const body of [null, [], 'text', { oversized: 'ü'.repeat(33000) }]) {
    assert.equal((await api('session', body)).status, 400)
  }
  assert.equal(version(), 0)
})

test('Yalnız doğrulanmış Google aile üyeleri özel harcamalara ulaşır', async () => {
  const { publish, api, identity, login, version, objects } = fixture()
  await publish()
  for (const cookie of ['', '__Host-ht4_session=invalid']) {
    const denied = await api('expenses', { profile: 1 }, cookie)
    assert.equal(denied.status, 401)
    assert.deepEqual(denied.payload, {})
  }
  for (const claims of [{ email: 'stranger@example.invalid' }, { email_verified: false }, { aud: 'other' }]) {
    const send = await identity(1, claims)
    assert.equal((await send()).status, 403)
  }
  assert.equal(version(), 1)
  for (const profile of [1, 2, 3]) {
    const sid = await login(profile)
    const user = await api('session', {}, sid)
    assert.deepEqual(user.payload, { profile, remember: true, prefs: {} })
    assert.deepEqual(await api('expenses', { profile }, sid), { status: 200, payload: data, cookies: [] })
    assert.equal((await api('expenses', { profile: (profile % 3) + 1 }, sid)).status, 409)
    assert.equal((await api('preferences', { profile, patch: { theme: 'ink' } }, sid)).status, 200)
    assert.deepEqual((await api('session', {}, sid)).payload.prefs, { theme: 'ink' })
    assert.equal((await api('remember', { profile, remember: false }, sid)).status, 200)
    assert.equal((await api('session', {}, sid)).payload.remember, false)
    assert.equal((await api('logout', {}, sid)).status, 200)
    assert.equal((await api('expenses', { profile }, sid)).status, 401)
  }
  assert.equal(objects.size, 2)
  for (const { bytes } of objects.values()) {
    for (const marker of [...emails, clientId, data.entries[0].id, data.installments[0].id]) {
      assert.equal(bytes.includes(marker), false)
    }
  }
})

test('Yeni anlık görüntü aynı oturuma yansır, kaldırılan aile üyesi erişimini kaybeder', async () => {
  const { publish, api, login, advance } = fixture()
  await publish()
  const sid = await login(2)
  advance(1000)
  const newer = { ...data, entries: [], updatedAt: new Date(start + 1000).toISOString() }
  assert.equal((await publish(signed({ data: newer }, start + 1000))).status, 200)
  assert.deepEqual((await api('expenses', { profile: 2 }, sid)).payload, newer)
  advance(1000)
  const next = {
    data: { ...newer, updatedAt: new Date(start + 2000).toISOString() },
    emails: [emails[0], 'synthetic_replacement@gmail.com', emails[2]],
  }
  assert.equal((await publish(signed(next, start + 2000))).status, 200)
  assert.equal((await api('expenses', { profile: 2 }, sid)).status, 401)
})

test('Sadece Fatih bütçe ve hesapları değiştirebilir. Seçim tüm ailede, her yeni aktarımda ve taksitlerde geçerlidir', async () => {
  const { publish, api, login, objects, ready } = fixture()
  const card = { id: 'card', name: '🟩 Bonus', type: 'creditCard' }
  const bank = { id: 'bank', name: 'Diğer banka', type: 'checking' }
  const other = { id: 'other', name: '🟩 Bonus Ek', type: 'creditCard' }
  const source = { id: 'tr', name: '🇹🇷 Bütçe', currency: 'TRY', accounts: [bank, card, other] }
  const secondary = { id: 'qa', name: 'İkinci bütçe', currency: 'QAR', accounts: [{ ...card, id: 'qcard' }] }
  const items = (values) =>
    values.map((account, i) => ({ id: 'private-' + i, account: account.name, person: 2 }))
  const family = {
    ...data,
    source,
    entries: items([bank, card, other]),
    installments: items([other, card, bank]),
    alternatives: [
      { ...data, source: secondary, entries: [{ id: 'qa-row', account: card.name }], installments: [] },
    ],
  }
  assert.equal((await publish()).status, 200)
  const previous = objects.get('family-v1.bin')
  assert.equal((await publish(signed({ data: family }))).status, 200)
  assert.equal(objects.get('family-v1.bin'), previous)
  assert.ok(objects.get('family-v2.bin'))
  assert.equal((await ready()).payload.catalogReady, true)
  assert.equal((await publish()).status, 409)
  const sessions = await Promise.all([1, 2, 3].map(login))
  const send = (profile, route, options = {}) => api(route, { profile, ...options }, sessions[profile - 1])
  async function load(profile) {
    const {
      payload: { sourceKey, prefs },
    } = await send(profile, 'session')
    const res = await send(profile, 'expenses', { sourceKey })
    assert.equal(res.status, 200)
    return { ...res.payload, prefs }
  }
  const { sourceKey, sources } = await load(1)
  const initial = { planId: 'tr', accountIds: ['card'] }
  assert.deepEqual(sources.defaultSelection, initial)
  assert.deepEqual(sources.budgets, [source, secondary])
  const both = { planId: 'tr', accountIds: ['bank', 'card'] }
  for (const profile of [1, 2, 3]) {
    const view = await load(profile)
    assert.deepEqual(view.sources.selection, initial)
    assert.deepEqual(view.entries, [family.entries[1]])
    assert.deepEqual(view.installments, [family.installments[1]])
    assert.equal(view.sources.canEdit, profile === 1)
    assert.equal(view.alternatives, undefined)
    if (profile !== 1) {
      assert.deepEqual(view.sources.budgets, [{ ...source, accounts: [card] }])
      assert.equal((await send(profile, 'sources', { sourceKey, selection: both })).status, 403)
      assert.equal((await send(profile, 'sources', { sourceKey, profile: 1, selection: both })).status, 409)
      assert.doesNotMatch(JSON.stringify(view), /İkinci bütçe|Diğer banka|qa-row|Bonus Ek/)
    }
    assert.equal((await send(profile, 'preferences', { sourceKey, patch: { selection: both } })).status, 400)
  }
  for (const selection of [
    null,
    {},
    { planId: 'qa', accountIds: ['card'] },
    { planId: 'tr', accountIds: [] },
    { planId: 'tr', accountIds: ['bank', 'bank'] },
    { planId: 'xx', accountIds: ['bank'] },
  ]) {
    assert.equal((await send(1, 'sources', { sourceKey, selection })).status, 400)
  }
  const limits = [0, 1, 2, 3]
  assert.equal((await send(2, 'preferences', { sourceKey, patch: { font: 'Allo', limits } })).status, 200)
  assert.equal((await send(1, 'sources', { sourceKey, selection: both })).status, 200)
  assert.equal((await send(2, 'expenses', { sourceKey })).status, 409)
  assert.equal((await send(1, 'sources', { sourceKey, selection: initial })).status, 409)
  assert.equal(
    (await publish(signed({ data: { ...family, updatedAt: new Date(start + 1000).toISOString() } }))).status,
    200,
  )
  for (const profile of [1, 2, 3]) {
    const view = await load(profile)
    assert.deepEqual(view.sources.selection, both)
    assert.deepEqual(view.entries, family.entries.slice(0, 2))
    assert.deepEqual(view.installments, family.installments.slice(1))
  }
  const q = { planId: 'qa', accountIds: ['qcard'] }
  const select = async (selection) => {
    const { sourceKey } = await load(1)
    assert.equal((await send(1, 'sources', { sourceKey, selection })).status, 200)
  }
  await select(q)
  const qa = await load(2)
  assert.deepEqual(qa.prefs, { font: 'Allo' })
  assert.deepEqual(qa.sources.budgets, [secondary])
  assert.deepEqual(qa.entries, family.alternatives[0].entries)
  assert.deepEqual(qa.installments, [])
  assert.equal(
    (await send(2, 'preferences', { sourceKey: qa.sourceKey, patch: { limits: [0, 9, 8, 7] } })).status,
    200,
  )
  await select(initial)
  assert.deepEqual((await load(2)).prefs, { font: 'Allo', limits })
  assert.deepEqual((await load(1)).prefs, {})
  assert.deepEqual((await load(3)).sources.selection, initial)
  await select(q)
  assert.deepEqual((await load(2)).prefs.limits, [0, 9, 8, 7])
})

test('Üç oturum tek aktarımı paylaşır, yalnız yeni ve eşleşen imzalı veri isteği tamamlar', async () => {
  const { api, publish, login, advance, options } = fixture()
  await publish()
  const cookies = await Promise.all([1, 2, 3].map(login))
  const request = (profile) => api('refresh', { profile }, cookies[profile - 1])
  const poll = (at = start) =>
    run(
      'pending',
      {
        method: 'POST',
        headers: {
          host,
          'x-ht4-at': String(at),
          'x-ht4-signature': sign(null, Buffer.from('HT4:pending:' + at), publisher.privateKey).toString(
            'base64url',
          ),
        },
      },
      options,
    )
  assert.equal((await api('pending')).status, 403)
  assert.equal((await api('refresh', { profile: 1 }, cookies[2])).status, 409)
  assert.equal((await api('refresh', { profile: 2, sourceKey: 'wrong' }, cookies[1])).status, 409)
  const concurrent = await Promise.all([1, 2, 3].map(request))
  const { id } = concurrent[0].payload
  assert.ok(id)
  assert.ok(concurrent.every((r) => r.status === 202 && r.payload.id === id))
  assert.equal((await poll()).payload.id, id)
  const check = () => api('refresh-status', { profile: 3, id }, cookies[2])
  advance(5000)
  const newer = { ...data, updatedAt: new Date(start + 5000).toISOString() }
  await publish(signed({ data: newer }, start + 5000))
  assert.equal((await check()).status, 202)
  advance(1000)
  const fresh = { ...data, updatedAt: new Date(start + 6000).toISOString() }
  await publish(signed({ data: fresh, refreshId: id }, start + 6000))
  assert.deepEqual((await check()).payload, fresh)
  assert.equal((await poll()).payload.id, null)
  assert.equal((await request(2)).status, 429)
  advance(61000)
  assert.equal((await poll()).status, 403)
  const retry = await request(2)
  assert.notEqual(retry.payload.id, id)
  advance(310000)
  assert.equal((await api('refresh-status', { profile: 2, id: retry.payload.id }, cookies[1])).status, 410)
  assert.equal((await request(3)).status, 202)
})
