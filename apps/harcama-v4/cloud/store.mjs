import { buffer } from 'node:stream/consumers'
import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from '@vercel/blob'

function pathname(key) {
  if (
    typeof key !== 'string' ||
    key.length > 946 ||
    !key.split('/').every((part) => /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(part))
  )
    throw new TypeError('Geçersiz depolama anahtarı')
  return 'ht4/' + key
}

// Never pass an empty ETag to put: the SDK would omit ifMatch and overwrite unconditionally.
function isTag(tag) {
  return typeof tag === 'string' && /^[\x21-\x7e]+$/.test(tag) && !/[*,]/.test(tag)
}

export function privateStore(blob = { get, head, put }) {
  return {
    async read(key) {
      const result = await blob.get(pathname(key), { access: 'private', useCache: false })
      if (result === null) return null
      if (result?.statusCode !== 200 || !result.stream || !isTag(result.blob?.etag)) {
        await result?.stream?.cancel?.()
        throw new Error('Depolama yanıtı eksik veya sürüm bilgisi geçersiz')
      }
      return { bytes: await buffer(result.stream), etag: result.blob.etag }
    },

    // null creates, an ETag replaces that specific version, omission replaces any version.
    async write(key, bytes, etag) {
      const path = pathname(key)
      if (!(bytes instanceof Uint8Array)) throw new TypeError('Beklenen veri türü Uint8Array')
      if (etag !== null && etag !== undefined && !isTag(etag)) throw new TypeError('Geçersiz ETag')
      try {
        // The private download's HTTP ETag and the Blob API's write token can
        // use different encodings. Sample the API version first, then recheck
        // that the downloaded object is still the version we transformed.
        // An intervening write after head() still fails the put precondition.
        let version = etag
        if (typeof etag === 'string' && blob.head) {
          version = (await blob.head(path)).etag
          if (!isTag(version)) throw new Error('Geçersiz depolama sürümü')
          if (version !== etag) {
            const check = await blob.get(path, { access: 'private', useCache: false })
            await check?.stream?.cancel?.()
            if (!check || check.statusCode !== 200 || check.blob?.etag !== etag) return false
          }
        }
        await blob.put(path, Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes), {
          access: 'private',
          addRandomSuffix: false,
          contentType: 'application/octet-stream',
          allowOverwrite: etag !== null,
          ...(typeof version === 'string' ? { ifMatch: version } : {}),
        })
        return true
      } catch (error) {
        if (etag !== undefined && error instanceof BlobPreconditionFailedError) return false
        if (typeof etag === 'string' && error instanceof BlobNotFoundError) return false
        // @vercel/blob 2.9 has no distinct class for an existing pathname on create.
        if (etag === null && error instanceof BlobError && /\balready exists\b/i.test(error.message)) {
          return false
        }
        throw error
      }
    },
  }
}
