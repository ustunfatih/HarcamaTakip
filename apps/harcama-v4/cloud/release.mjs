// Create a fresh, allow-listed Vercel package, keeping the old tree read-only.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { resolve, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { publisherKey } from './publisher-key.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const repo = resolve(root, '../..')
const base = '71b422b83d084ba6bdee748805fdf4facfb7216b'
process.umask(0o077)
const releases = resolve(root, '.private.local/releases')
mkdirSync(releases, { recursive: true })
const dest = mkdtempSync(releases + '/v4-')
const local = (p) => readFileSync(resolve(root, p))
const git = (...args) => execFileSync('git', args, { cwd: repo, maxBuffer: 4000000 })
const original = (p) => git('show', base + ':' + p)
function put(file, content) {
  const path = resolve(dest, file)
  if (!path.startsWith(dest + '/')) throw Error('path')
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}
const json = (v) => JSON.stringify(v, null, 2) + '\n'
const source = git('ls-tree', '-r', '--name-only', base, 'api', 'server').toString().trim().split('\n')
for (const file of source) {
  if (!file.endsWith('.js') || file.includes('.test.') || file === 'server/index.js') continue
  if (file === 'api/me.js') {
    // Keep the legacy mobile API, including its original authorization path.
    put(
      file,
      "import { production } from '../v4/cloud/handler.mjs'\nconst v4 = production(" +
        JSON.stringify(publisherKey(true).verify) +
        ')\n' +
        original(file)
          .toString()
          .replace(
            'handler(req, res) {',
            'handler(req, res) {\n  if (req.query?.ht4) return v4(req,res,req.query.ht4)',
          ),
    )
  } else put(file, original(file))
}
for (const file of ['config/users.json', 'utils/transactionSemantics.js', 'utils/scheduledDate.js'])
  put(file, original(file))
for (const file of [
  'cloud/store.mjs',
  'cloud/account.mjs',
  'cloud/handler.mjs',
  'backend/auth.mjs',
  'backend/preferences.mjs',
  'backend/sources.mjs',
])
  put('v4/' + file, local(file))
const lock = JSON.parse(original('package-lock.json'))
const deps = Object.fromEntries(
  ['@vercel/blob', 'pino', 'pino-pretty', 'resend', '@google/generative-ai'].map((name) => [
    name,
    lock.packages['node_modules/' + name].version,
  ]),
)
deps.jose = JSON.parse(local('package-lock.json')).packages['node_modules/jose'].version
const pkg = {
  name: 'harcama-takip-v4',
  private: true,
  version: '4.0.0',
  type: 'module',
  engines: { node: '24.x' },
  scripts: { build: 'node check.mjs' },
  dependencies: deps,
}
put('package.json', json(pkg))
const runtimeLock = local('cloud/runtime-lock.json')
const pinned = JSON.parse(runtimeLock).packages[''].dependencies
if (Object.entries(deps).some(([name, version]) => pinned[name] !== version))
  throw Error('V4 runtime lock mismatch')
put('package-lock.json', runtimeLock)
put(
  'check.mjs',
  `import {readFileSync} from 'node:fs'
if(!readFileSync('www/index.html','utf8').includes('data-live="cloud"'))throw Error('Missing production flag')
for (const route of ['me','auth','mobile/report/bootstrap','reports','kisi','ynab','share-event','family-settings','ai/generate','transactions/payee','reports/weekly','reports/yearly']) {
  const m=await import('./api/'+route+'.js')
  if(!m.default)throw Error(route)
}
process.exit(0)
`,
)
const legacy = JSON.parse(original('vercel.json'))
for (const name of [
  'duyurular.html',
  'duyurular-og.jpg',
  'apple-touch-icon.png',
  'icon-192x192.png',
  'icon-512x512.png',
  'favicon-32x32.png',
  'favicon-16x16.png',
  'favicon.svg',
]) {
  put('www/' + name, original('public/' + name))
}
const { icons } = JSON.parse(original('public/manifest.json'))
put(
  'www/manifest.json',
  json({
    name: 'HarcamaTakip 4',
    short_name: 'HarcamaTakip',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'tr',
    background_color: '#f4f6fa',
    theme_color: '#2257ed',
    icons,
  }),
)
put('www/sw.js', local('cloud/retire-sw.js'))
const html = local('preview/index.html').toString()
const code = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'))
if (code.length < 200000 || !html.includes('<script>' + code + '</script>')) throw Error('Invalid UI bundle')
const js =
  "document.documentElement.dataset.live=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());\n" +
  code
const digest = createHash('sha256').update(js).digest('hex').slice(0, 18)
put('www/assets/v4-' + digest + '.js', js)
put(
  'www/index.html',
  html
    .replace('<html lang="tr">', '<html lang="tr" data-live="cloud" data-sync="cloud" data-api="/api/harcama-v4/">')
    .replace('<script>' + code + '</script>', '<script src="/assets/v4-' + digest + '.js"></script>')
    .replace(
      '<link rel="icon" href="data:,">',
      '<link rel="icon" href="/favicon.svg"><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    ),
)
const headers = [
  ['Cache-Control', 'private, no-store'],
  ['X-Frame-Options', 'DENY'],
  ['X-Content-Type-Options', 'nosniff'],
  ['Cross-Origin-Opener-Policy', 'same-origin-allow-popups'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  [
    'Content-Security-Policy',
    "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; font-src 'self' data:; img-src 'self' data: https://*.googleusercontent.com; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/",
  ],
].map(([key, value]) => ({ key, value }))
put(
  'vercel.json',
  json({
    ...legacy,
    framework: null,
    outputDirectory: 'www',
    buildCommand: 'npm run build',
    headers: [
      ...legacy.headers,
      { source: '/sw.js', headers: [headers[0]] },
      { source: '/((?!api/|assets/|duyurular|kisi/).*)', headers },
    ],
    redirects: [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'harcama-takip-lake.vercel.app' }],
        destination: 'https://butce.ustunfatih.com/:path*',
        permanent: false,
      },
    ],
    rewrites: [{ source: '/api/harcama-v4/:action', destination: '/api/me?ht4=:action' }, ...legacy.rewrites],
  }),
)
const paths = readdirSync(dest, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => relative(dest, resolve(f.parentPath, f.name)))
if (paths.some((p) => /^(\.|.*\/(?:\.|node_modules))|\.pem$|\.sqlite$|\.test\./.test(p)))
  throw Error('Unexpected file')
console.log(dest)
