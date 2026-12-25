import assert from 'node:assert/strict'
import test from 'node:test'
import { BlobAccessError, BlobError, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob'
import { privateStore } from './store.mjs'

// Exercise the SDK contract without a token, store or network request.
function memoryBlob() {
  const objects = new Map()
  let version = 0
  return {
    objects,
    async get(path, options) {
      assert.deepEqual(options, { access: 'private', useCache: false })
      const obj = objects.get(path)
      if (!obj) return null
      return { statusCode: 200, stream: new Blob([obj.bytes]).stream(), blob: { etag: obj.etag } }
    },
    async put(path, bytes, options) {
      assert.ok(Buffer.isBuffer(bytes))
      assert.equal(options.access, 'private')
      assert.equal(options.addRandomSuffix, false)
      assert.equal(options.contentType, 'application/octet-stream')
      assert.equal(typeof options.allowOverwrite, 'boolean')
      const current = objects.get(path)
      if (!options.allowOverwrite) {
        assert.equal(options.ifMatch, undefined)
        if (current) throw new BlobError('This blob already exists. Use allowOverwrite to overwrite it.')
      }
      if (options.ifMatch !== undefined) {
        if (!current) throw new BlobNotFoundError()
        if (options.ifMatch !== current.etag) throw new BlobPreconditionFailedError()
      }
      const etag = '"v' + ++version + '"'
      objects.set(path, { bytes: Buffer.from(bytes), etag })
      return { etag }
    },
  }
}

test('HTTP ve yazma sürümleri farklı biçimdeyse yalnızca okunan kaydın üzerine yazar', async () => {
  const api = memoryBlob()
  api.head = async (path) => ({ etag: api.objects.get(path).etag })
  const download = api.get
  api.get = async (...args) => {
    const result = await download(...args)
    if (result) result.blob.etag = 'download-' + result.blob.etag
    return result
  }
  const store = privateStore(api)
  await store.write('test', Buffer.from('one'), null)
  const { etag } = await store.read('test')
  assert.equal(await store.write('test', Buffer.from('two'), etag), true)
  assert.equal(await store.write('test', Buffer.from('stale'), etag), false)
  assert.equal((await store.read('test')).bytes.toString(), 'two')
})

test('Özel okuma önbelleği atlar, ikili içeriği ve ETag değerini birlikte döndürür', async () => {
  const api = memoryBlob()
  const store = privateStore(api)
  const bytes = Buffer.from([0, 255, 8, 1, 137, 128])
  assert.equal(await store.read('data/ledger.bin'), null)
  assert.equal(await store.write('data/ledger.bin', bytes), true)
  assert.deepEqual([...api.objects.keys()], ['ht4/data/ledger.bin'])
  assert.deepEqual(await store.read('data/ledger.bin'), { bytes, etag: '"v1"' })
  assert.equal(await store.write('data/ledger.bin', new Uint8Array(), undefined), true)
  assert.deepEqual(await store.read('data/ledger.bin'), { bytes: Buffer.alloc(0), etag: '"v2"' })
})

test('Aynı anahtarı aynı anda oluşturmak isteyen iki istemciden biri yazabilir', async () => {
  const api = memoryBlob()
  const a = privateStore(api)
  const b = privateStore(api)
  const first = Buffer.from('ilk')
  const results = await Promise.all([
    a.write('auth', first, null),
    b.write('auth', Buffer.from('ikinci'), null),
  ])
  assert.deepEqual(results, [true, false])
  assert.deepEqual((await b.read('auth')).bytes, first)
})

test('Eski sürüm veya silinmiş kayıtla koşullu yazma yeni içeriği ezmez', async () => {
  const api = memoryBlob()
  const a = privateStore(api)
  const b = privateStore(api)
  await a.write('auth', Buffer.from('v1'), null)
  const { etag } = await a.read('auth')
  assert.equal(await b.write('auth', Buffer.from('v2'), etag), true)
  assert.equal(await a.write('auth', Buffer.from('eski'), etag), false)
  const latest = await a.read('auth')
  assert.deepEqual(latest.bytes, Buffer.from('v2'))
  assert.notEqual(latest.etag, etag)
  api.objects.clear()
  assert.equal(await a.write('auth', Buffer.from('eski'), latest.etag), false)
  assert.equal(await a.read('auth'), null)
})

test('Geçersiz yollar, boş veya joker ETag ve metin gövdeleri SDK çağrısından önce reddedilir', async () => {
  const store = privateStore({ get: assert.fail, put: assert.fail })
  const bytes = Buffer.from('x')
  for (const key of [
    '',
    null,
    '/x',
    'x/',
    'a//b',
    '../x',
    'a/../b',
    'x/./y',
    'x\\y',
    'x%2Fy',
    'x#y',
    'x?y',
    'https://other.invalid/data',
    'x\n',
    'a'.repeat(947),
  ]) {
    await assert.rejects(store.read(key), TypeError)
    await assert.rejects(store.write(key, bytes), TypeError)
  }
  for (const tag of ['', ' ', '*', 'a,b', 'a\nb', 0, false, {}]) {
    await assert.rejects(store.write('auth', bytes, tag), TypeError)
  }
  await assert.rejects(store.write('auth', 'json'), TypeError)
})

test('Eksik okuma yanıtı veya kesilen akış veri yokmuş gibi yorumlanmaz', async () => {
  for (const result of [
    { statusCode: 304, stream: null, blob: { etag: 'old' } },
    { statusCode: 200, stream: new Blob().stream(), blob: { etag: '' } },
    { statusCode: 200, stream: null, blob: { etag: 'tag' } },
    {
      statusCode: 200,
      stream: new ReadableStream({
        start(controller) {
          controller.error(new Error('interrupted'))
        },
      }),
      blob: { etag: 'tag' },
    },
  ]) {
    await assert.rejects(privateStore({ get: async () => result }).read('auth'))
  }
})

test('Erişim, bağlantı ve diğer hizmet hataları çakışma yanıtına dönüşmez', async () => {
  for (const error of [new BlobAccessError(), new BlobError('Bad request'), new Error('offline')]) {
    const fail = async () => {
      throw error
    }
    const store = privateStore({ get: fail, put: fail })
    await assert.rejects(store.read('auth'), (err) => err === error)
    for (const condition of [null, '"etag"', undefined]) {
      await assert.rejects(store.write('auth', Buffer.from('x'), condition), (err) => err === error)
    }
  }
})
