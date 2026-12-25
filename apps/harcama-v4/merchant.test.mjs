import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { brands, aliases, localBrand } from './merchant.ts'

test('Marka kataloğundaki her kayıt tek bir yerel görsele bağlı', () => {
  const files = readdirSync(new URL('./assets/brands/', import.meta.url)).filter(
    (file) => !file.startsWith('.'),
  )
  const sources = readFileSync(new URL('./assets/BRANDS.md', import.meta.url), 'utf8')
  const ids = new Set(brands.map(([slug]) => slug))
  assert.equal(ids.size, brands.length)
  assert.deepEqual(files.map((file) => file.split('.')[0]).sort(), [...ids].sort())
  for (const [slug, , size] of brands) {
    assert.ok(sources.includes('[' + slug + ']('), slug)
    assert.ok(size > 0 && size <= 100)
    const name = files.find((file) => file.startsWith(slug + '.'))
    const data = readFileSync(new URL('./assets/brands/' + name, import.meta.url))
    if (name.endsWith('.webp')) assert.equal(data.toString('ascii', 8, 12), 'WEBP')
    if (name.endsWith('.svg')) assert.doesNotMatch(data.toString(), /<script|<image|href=|onload=/i)
  }
  for (const [alias, slug] of Object.entries(aliases)) assert.equal(localBrand(alias)?.[0], slug, alias)
})

test('Türkçe yazımlar, boşluklar, uygulama adları ve şubeler tanınır', () => {
  for (const [name, id] of [
    ['MARTI', 'marti'],
    ['Martı TAG', 'marti'],
    ['GetirBüyük', 'getir'],
    ['getir su', 'getir'],
    ['getirYemek', 'getir'],
    ['BiTaksi', 'bitaksi'],
    ['ŞOK', 'sok'],
    ['LCW', 'lcwaikiki'],
    ['KAHVE DÜNYASI', 'kahvedunyasi'],
    ['Köfteci Yusuf', 'kofteciyusuf'],
    ['Simit Sarayi', 'simitsarayi'],
    ['iTunes', 'itunes'],
    ['Kronotrop • Kadıköy', 'kronotrop'],
    ['ZARA HOME', 'zarahome'],
    ['G Lingerie', 'glingerie'],
    ['Talabat Mart', 'talabat'],
    ['LuLu Hypermarket', 'luluhypermarket'],
    ['Lean And Fit', 'leannfit'],
    ['Qatar Airways', 'qatarairways'],
    ['German Döner Kebab', 'gdk'],
    ['Nando’s', 'nandos'],
    ['OAKBERRY Açaí', 'oakberry'],
    ['Bolt Food', 'boltfood'],
    ['Uber Eats', 'ubereats'],
    ['Starbucks Coffee', 'starbucks'],
  ])
    assert.equal(localBrand(name)?.[0], id, name)
})
test('Belirsiz adlar, yakın yazımlar ve bölgelere göre farklı markalar ayrılır', () => {
  for (const name of [
    'Mini Market',
    'Taksi',
    'Fırınca',
    'Beyaz İnci',
    'Kahve Evi',
    'Beyaz',
    'Mavi Fırın',
    'Martı Otel',
    'Subway Builder',
    'Lulu Pharmacy',
    'QNB Sigorta',
    'Migrosum',
    'Trendyolcu',
    'Getirilemedi',
    'constructor',
    '__proto__',
    '',
  ])
    assert.equal(localBrand(name), undefined, name)
  for (const [name, tr, qa] of [
    ['QNB', 'qnbtr', 'qnb'],
    ['Carrefour', 'carrefoursa', 'carrefour'],
    ['Starlink', undefined, 'starlinkqa'],
  ]) {
    assert.equal(localBrand(name, 'TRY')?.[0], tr)
    assert.equal(localBrand(name, 'QAR')?.[0], qa)
  }
})
