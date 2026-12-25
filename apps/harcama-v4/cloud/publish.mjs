// Runs locally on the Mac that owns the read-only YNAB MCP connection.
import { createHash, sign } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { publisherKey } from './publisher-key.mjs'
import { database, settings } from '../backend/config.mjs'
import { ledger } from '../backend/ledger.mjs'

const origin = 'https://butce.ustunfatih.com'
const endpoint = origin + '/api/harcama-v4/'
process.umask(0o077)
async function request(route, options = {}) {
  const r = await fetch(endpoint + route, {
    ...options,
    signal: AbortSignal.timeout(30000),
    redirect: 'error',
    cache: 'no-store',
  })
  if (!r.ok || !r.headers.get('content-type')?.startsWith('application/json'))
    throw Error(route + ' ' + r.status)
  return r.json()
}
try {
  const { signing, verify } = publisherKey()
  const state = await request('ready')
  if (
    state.version !== 4 ||
    state.sourceVersion !== 2 ||
    !state.ready ||
    state.keyId !== createHash('sha256').update(verify).digest('hex')
  )
    throw Error('unknown deployment')
  const { planId, emails, clientId } = settings()
  const db = database()
  const data = ledger(db).get(planId)
  db.close()
  if (
    !clientId ||
    !data?.updatedAt ||
    !data.source ||
    !data.entries?.length ||
    !Array.isArray(data.installments)
  )
    throw Error('missing snapshot')
  const bytes = gzipSync(
    JSON.stringify({ origin, emails, clientId, data, refreshId: process.env.HT4_REFRESH_ID }),
  )
  const at = String(Date.now())
  const signature = sign(null, Buffer.concat([Buffer.from('HT4:' + at + ':'), bytes]), signing).toString(
    'base64url',
  )
  const ack = await request('publish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'X-HT4-At': at, 'X-HT4-Signature': signature },
    body: bytes,
  })
  if (ack.saved !== true || ack.updatedAt !== data.updatedAt) throw Error('not confirmed')
  console.log(
    'V4 aktarımı doğrulandı.',
    data.until,
    data.entries.length,
    'harcama',
    data.installments.length,
    'plan',
  )
} catch (error) {
  console.error(
    'V4 aktarımı doğrulanamadı.',
    /^(ready|publish) \d+$/.test(error.message) ? error.message : '',
  )
  process.exitCode = 1
}
