// Install a private, self-contained snapshot publisher, independent of the active Git branch.
import { homedir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { settings } from '../backend/config.mjs'
import { ledger } from '../backend/ledger.mjs'

process.umask(0o077)
const base = resolve(homedir(), 'Library/Application Support/HarcamaTakip-v4')
const label = 'com.ustunfatih.harcamatakip-v4.sync'
const plist = resolve(homedir(), 'Library/LaunchAgents/' + label + '.plist')
if (existsSync(base) || existsSync(plist)) throw Error('Existing v4 installation. Do not overwrite.')
const source = fileURLToPath(new URL('../', import.meta.url))
const { emails, clientId, linkId, planId, secondaryPlanId } = settings()
if (!clientId || !planId || emails.length !== 3) throw Error('Missing settings')
function put(file, content) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  writeFileSync(file, content, { flag: 'wx', mode: 0o600 })
}
const env = {
  HT4_GOOGLE_CLIENT_ID: clientId,
  HT4_FATIH: emails[0],
  HT4_SENGUL: emails[1],
  HT4_BARIS: emails[2],
  HT4_GOOGLE_ALLOWED_EMAILS: emails.join(','),
  HT4_YNAB_PLAN: planId,
  HT4_YNAB_SECONDARY_PLAN: secondaryPlanId || '',
  HT4_YNAB_LINK: linkId || '',
}
put(
  resolve(base, '.env.local'),
  Object.entries(env)
    .map(([k, v]) => k + '=' + JSON.stringify(v))
    .join('\n') + '\n',
)
for (const file of [
  'backend/config.mjs',
  'backend/ledger.mjs',
  'backend/codex.mjs',
  'backend/installments.mjs',
  'backend/normalize.mjs',
  'sync.mjs',
  'cloud/publish.mjs',
  'cloud/publisher-key.mjs',
  'cloud/refresh.mjs',
  '.private.local/publisher.pem',
]) {
  put(resolve(base, file), readFileSync(resolve(source, file)))
}
// Seed the incremental sync only. Local session cookies, Google subjects and account preferences stay local.
const location = '.private.local/.env.ledger.local'
const original = new DatabaseSync(resolve(source, location), { readOnly: true })
const copy = new DatabaseSync(resolve(base, location))
const data = original.prepare('SELECT data FROM snapshots WHERE plan=?').get(planId)
if (!data?.data) throw Error('missing snapshot')
ledger(copy).put(planId, JSON.parse(data.data))
original.close()
copy.close()
const entity = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
put(
  plist,
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array>
<string>/opt/homebrew/bin/node</string><string>${entity(base)}/cloud/refresh.mjs</string>
</array>
<key>WorkingDirectory</key><string>${entity(base)}</string>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
<key>RunAtLoad</key><true/>
<key>ProcessType</key><string>Background</string>
<key>StartInterval</key><integer>30</integer>
</dict></plist>`,
)
execFileSync('/usr/bin/plutil', ['-lint', plist])
console.log('V4 veri aktarım servisi hazır. Henüz başlatılmadı.')
