import { build } from 'vite'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('.', import.meta.url))
process.chdir(root)
const result = await build({
  root,
  logLevel: 'error',
  configFile: false,
  envDir: false,
  publicDir: false,
  css: { postcss: { plugins: [] } },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false,
    lib: { entry: 'main.tsx', formats: ['iife'], name: 'HarcamaTakipV4' },
    minify: true,
    cssMinify: true,
  },
})
const files = (result[0] || result).output
const script = files.find((f) => f.type === 'chunk').code.replaceAll('</script', '<\\/script')
const css = files.find((f) => f.fileName.endsWith('.css')).source
const licenseFiles = [
  ...['react', 'react-dom', 'lucide-react'].map((name) => '../../node_modules/' + name + '/LICENSE'),
  '../../components/vendor/onemorethink/LICENSE',
  './assets/Winkfold-MIT.txt',
  './assets/Fonts-OFL.txt',
  '../../public/fonts/Allo-OFL.txt',
]
const notices = licenseFiles
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')
  .replaceAll('--', '—')
mkdirSync('preview', { recursive: true })
writeFileSync(
  'preview/index.html',
  `<!doctype html>
<html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>HarcamaTakip 4 · Aile bütçesi</title><link rel="icon" href="data:,">
<style>${css}</style></head>
<body><div id="root"></div><script>${script}</script><!--${notices}--></body></html>`,
)
console.log('HarcamaTakip v4 → apps/harcama-v4/preview/index.html')
