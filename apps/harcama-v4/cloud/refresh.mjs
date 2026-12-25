// launchd runs only this small, pinned copy. No shell or user-provided command.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import { sign } from 'node:crypto'
import { publisherKey } from './publisher-key.mjs'

process.umask(0o077)
async function pending() {
  const at = String(Date.now())
  const proof = sign(null, Buffer.from('HT4:pending:' + at), publisherKey().signing).toString('base64url')
  const res = await fetch('https://butce.ustunfatih.com/api/harcama-v4/pending', {
    method: 'POST',
    headers: { 'X-HT4-At': at, 'X-HT4-Signature': proof },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) return null
  const { id } = await res.json()
  return /^[a-f0-9-]{36}$/.test(id) ? id : null
}
function last(step) {
  try {
    return JSON.parse(readFileSync(new URL('../.private.local/' + step + '.txt', import.meta.url), 'utf8'))
  } catch {
    return {}
  }
}
const id = await pending().catch(() => null)
const sync = last('sync'),
  published = last('publish')
const recent = (item, ms) => Date.now() - Date.parse(item.at) < ms
if (!process.argv.includes('--force')) {
  if (!id && published.status === 'ok' && recent(published, 3600000)) process.exit(0)
  if ([sync, published].some((item) => item.status === 'failed' && recent(item, id ? 60000 : 300000)))
    process.exit(0)
}
for (const filename of ['../sync.mjs', './publish.mjs']) {
  const run = spawnSync(process.execPath, [fileURLToPath(new URL(filename, import.meta.url))], {
    env: { ...process.env, HT4_REFRESH_ID: id || '' },
    encoding: 'utf8',
    timeout: 240000,
    killSignal: 'SIGTERM',
    maxBuffer: 8192,
  })
  const step = filename.includes('publish') ? 'publish' : 'sync'
  const status = run.status === 0 ? 'ok' : 'failed'
  writeFileSync(
    new URL('../.private.local/' + step + '.txt', import.meta.url),
    JSON.stringify({
      at: new Date().toISOString(),
      status,
      ...(status === 'failed'
        ? {
            reason:
              run.stderr?.match(/(?:YNAB_|CODEX_|MCP_)[A-Z_]+|(?:ready|publish) \d{3}/)?.[0] || 'unknown',
          }
        : {}),
    }) + '\n',
    { mode: 0o600 },
  )
  if (run.status !== 0) process.exit(1)
}
