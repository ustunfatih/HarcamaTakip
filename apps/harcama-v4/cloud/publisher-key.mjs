import { createPublicKey, generateKeyPairSync } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const keyFile = new URL('../.private.local/publisher.pem', import.meta.url)
export function publisherKey(initialize = false) {
  let signing
  try {
    signing = readFileSync(keyFile, 'utf8')
  } catch (e) {
    if (!initialize || e.code !== 'ENOENT') throw e
    mkdirSync(new URL('.', keyFile), { mode: 0o700, recursive: true })
    signing = generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })
    writeFileSync(keyFile, signing, { mode: 0o600, flag: 'wx' })
  }
  return { signing, verify: createPublicKey(signing).export({ type: 'spki', format: 'pem' }) }
}
