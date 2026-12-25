import { createHash, createHmac, verify, randomUUID } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { CompactEncrypt, compactDecrypt } from 'jose'
import { account } from './account.mjs'
import { privateStore } from './store.mjs'

export const origin = 'https://butce.ustunfatih.com'
const legacyPath = 'family-v1.bin'
const catalogPath = 'family-v2.bin'
const max = 3_000_000
const buffer = (value) => Buffer.from(JSON.stringify(value))
const digest = (key) => createHash('sha256').update(key).digest('hex')
const ok = (status, payload = {}) => ({ status, payload })
const day = /^\d{4}-\d{2}-\d{2}$/

function checkConfig(data) {
  const { emails, clientId } = data
  return (
    typeof clientId === 'string' &&
    clientId.endsWith('.apps.googleusercontent.com') &&
    Array.isArray(emails) &&
    emails.length === 3 &&
    new Set(emails).size === 3 &&
    emails.every((e) => typeof e === 'string' && /^[^@\s]+@gmail\.com$/.test(e))
  )
}
function checkData(data) {
  return (
    data &&
    day.test(data.from) &&
    day.test(data.until) &&
    new Date(data.updatedAt).toISOString() === data.updatedAt &&
    Array.isArray(data.entries) &&
    Array.isArray(data.installments)
  )
}

function secretKey(secret, purpose) {
  return createHmac('sha256', secret)
    .update('harcamatakip/v4/' + purpose)
    .digest()
}
async function seal(bytes, secret, path) {
  const serialized = await new CompactEncrypt(bytes)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .encrypt(secretKey(secret, path))
  return Buffer.from(serialized)
}

async function unseal(record, secret, path) {
  const { plaintext } = await compactDecrypt(record.bytes.toString(), secretKey(secret, path), {
    keyManagementAlgorithms: ['dir'],
    contentEncryptionAlgorithms: ['A256GCM'],
  })
  return JSON.parse(gunzipSync(plaintext, { maxOutputLength: max }).toString())
}

// Old deployments may only read the single-budget record. Never publish a
// catalog into that slot, including while upgrading the hourly publisher.
async function currentFamily(store, secret) {
  const current = await store.read(catalogPath)
  const record = current || (await store.read(legacyPath))
  return record && unseal(record, secret, current ? catalogPath : legacyPath)
}

async function ingest(req, body, { store, key, secret, now }) {
  const timestamp = req.headers['x-ht4-at']
  const proof = req.headers['x-ht4-signature']
  if (
    req.headers['content-type'] !== 'application/octet-stream' ||
    !Buffer.isBuffer(body) ||
    body.length > max ||
    !/^\d{13}$/.test(timestamp) ||
    Math.abs(now() - Number(timestamp)) > 180000 ||
    !/^[\w-]{86}$/.test(proof) ||
    !verify(
      null,
      Buffer.concat([Buffer.from('HT4:' + timestamp + ':'), body]),
      key,
      Buffer.from(proof, 'base64url'),
    )
  )
    return ok(403)
  const signed = JSON.parse(gunzipSync(body, { maxOutputLength: max }).toString())
  if (signed.origin !== origin || !checkConfig(signed) || !checkData(signed.data)) return ok(400)
  const path = signed.data.source ? catalogPath : legacyPath
  if (path === legacyPath && (signed.data.alternatives || (await store.read(catalogPath)))) return ok(409)
  const current = await store.read(path)
  if (current) {
    const last = await unseal(current, secret, path)
    if (last.data.updatedAt > signed.data.updatedAt || last.data.until > signed.data.until) return ok(409)
    if (
      last.data.updatedAt === signed.data.updatedAt &&
      last.clientId === signed.clientId &&
      last.emails.every((e, i) => e === signed.emails[i])
    )
      return ok(200, { saved: true, updatedAt: last.data.updatedAt })
    if (last.data.updatedAt === signed.data.updatedAt) return ok(409)
  }
  if (!(await store.write(path, await seal(body, secret, path), current?.etag ?? null))) return ok(409)
  const stored = await store.read(path)
  if (!stored || (await unseal(stored, secret, path)).data.updatedAt !== signed.data.updatedAt) return ok(503)
  return ok(200, { saved: true, updatedAt: signed.data.updatedAt })
}

// One outstanding request for the whole household. Contains no user or ledger data.
const queuePath = 'refresh-v1.json'
const ttl = 300000
async function queue(store) {
  const record = await store.read(queuePath)
  return { job: record && JSON.parse(record.bytes.toString()), tag: record?.etag ?? null }
}
async function poll(req, store, key, now) {
  const at = req.headers['x-ht4-at'],
    proof = req.headers['x-ht4-signature']
  if (
    !/^\d{13}$/.test(at) ||
    Math.abs(now() - Number(at)) > 60000 ||
    !/^[\w-]{86}$/.test(proof) ||
    !verify(null, Buffer.from('HT4:pending:' + at), key, Buffer.from(proof, 'base64url'))
  )
    return ok(403)
  const { job } = await queue(store)
  return ok(200, { id: job && !job.done && now() - job.at < ttl ? job.id : null })
}
async function refresh(route, input, store, now, stored, view) {
  for (let i = 0; i < 3; i++) {
    const { job, tag } = await queue(store)
    const complete = job && (job.done || stored.refreshId === job.id)
    if (route === 'refresh-status') {
      if (!job || job.id !== input.id) return ok(410)
      if (complete && stored.data.updatedAt > job.before) return view
      return now() - job.at < ttl ? ok(202, { pending: true, id: job.id }) : ok(410)
    }
    if (job && !complete && now() - job.at < ttl) return ok(202, { pending: true, id: job.id })
    if (job && now() - job.at < 60000) return ok(429)
    const next = { id: randomUUID(), at: now(), before: stored.data.updatedAt }
    if (await store.write(queuePath, buffer(next), tag)) return ok(202, { pending: true, id: next.id })
  }
  return ok(503)
}

// Vercel parses JSON and application/octet-stream into an object and a Buffer respectively.
export async function run(route, req, { key, store, secret, now = Date.now, verification }) {
  const hasSecret = typeof secret === 'string' && Buffer.byteLength(secret) >= 24
  if (route === 'ready' && req.method === 'GET') {
    if (!hasSecret) return ok(503, { version: 4, ready: false })
    const doc = await currentFamily(store, secret)
    return ok(200, {
      version: 4,
      sourceVersion: 2,
      catalogReady: !!doc?.data?.source,
      ready: true,
      initialized: !!doc,
      keyId: digest(key),
      time: now(),
    })
  }
  if (req.method !== 'POST') return ok(405)
  if (req.headers.host !== new URL(origin).host) return ok(403)
  if (!hasSecret) return ok(503)
  if (route === 'pending') return poll(req, store, key, now)
  if (route === 'publish') {
    const result = await ingest(req, req.body, { store, key, secret, now })
    if (result.status === 200) {
      const { job, tag } = await queue(store)
      if (job && !job.done && result.payload.updatedAt > job.before) {
        const latest = await currentFamily(store, secret)
        if (latest.refreshId === job.id) await store.write(queuePath, buffer({ ...job, done: true }), tag)
      }
    }
    return result
  }
  if (
    req.headers.origin !== origin ||
    req.headers['x-harcama'] !== 'v4' ||
    req.headers['content-type'] !== 'application/json'
  )
    return ok(403)
  const syncing = route === 'refresh' || route === 'refresh-status'
  if (
    !syncing &&
    !['session', 'google', 'logout', 'preferences', 'remember', 'expenses', 'sources'].includes(route)
  )
    return ok(404)
  const input = req.body
  if (!input || typeof input !== 'object' || Array.isArray(input) || buffer(input).length > 65536)
    return ok(400)
  if (
    !['session', 'google', 'logout'].includes(route) &&
    !req.headers.cookie?.includes('__Host-ht4_session=')
  )
    return ok(401)
  const stored = await currentFamily(store, secret)
  if (!stored) return ok(503)
  const { data, emails, clientId } = stored
  const cfg = { origin, emails, clientId, secret: secretKey(secret, 'session').toString('base64url') }
  if (!checkConfig(cfg) || !checkData(data)) return ok(503)
  const result = await account(
    syncing ? 'expenses' : route,
    req,
    input,
    { ...cfg, data },
    store,
    verification,
  )
  if (syncing && result.status === 200) return refresh(route, input, store, now, stored, result)
  return result
}

export function production(key) {
  return async (req, res, route) => {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      const result = await run(route, req, {
        key,
        store: privateStore(),
        secret: process.env.HT4_SESSION_SECRET || process.env.SESSION_SECRET,
      })
      if (result.cookies?.length) res.setHeader('Set-Cookie', result.cookies)
      res.statusCode = result.status
      res.end(JSON.stringify(result.payload))
    } catch {
      res.statusCode = 503
      res.end('{"unavailable":true}')
    }
  }
}
