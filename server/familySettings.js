/**
 * Family settings store: one Blob-backed JSON object shared by Phases 1-3
 * (statement cut-off days, personal page tokens). Private access — never
 * expose personalTokens to the client.
 */
import { get, put } from '@vercel/blob';

const BLOB_PATHNAME = 'family-settings.json';
const CACHE_TTL_MS = 60 * 1000;

const MIN_STATEMENT_DAY = 1;
const MAX_STATEMENT_DAY = 28;
const VALID_FLAGS = new Set(['orange', 'purple', 'fatih']);

const defaults = () => ({ statementDays: {}, personalTokens: {} });

let cache = null; // { data, cachedAt }

const readBlobJson = async () => {
  const blob = await get(BLOB_PATHNAME, { access: 'private' });
  if (!blob) return defaults();
  const text = await new Response(blob.stream).text();
  return { ...defaults(), ...JSON.parse(text) };
};

export async function loadFamilySettings({ bypassCache = false } = {}) {
  if (!bypassCache && cache && Date.now() - cache.cachedAt < CACHE_TTL_MS) {
    return cache.data;
  }

  try {
    const data = await readBlobJson();
    cache = { data, cachedAt: Date.now() };
    return data;
  } catch (error) {
    if (cache) return cache.data; // serve stale data on a transient blob error
    cache = { data: defaults(), cachedAt: Date.now() };
    return cache.data;
  }
}

/** Shallow-merges `partial` into the stored settings and persists the result. */
export async function saveFamilySettings(partial) {
  const current = await loadFamilySettings({ bypassCache: true });
  const next = { ...current, ...partial, updatedAt: new Date().toISOString() };
  await put(BLOB_PATHNAME, JSON.stringify(next), {
    access: 'private',
    addRandomSuffix: false,
    contentType: 'application/json',
  });
  cache = { data: next, cachedAt: Date.now() };
  return next;
}

/**
 * Validates a `{ flag: day }` map. Returns the normalized map, or null if any
 * entry is invalid (unknown flag, non-integer, or outside 1-28).
 */
export function validateStatementDays(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const result = {};
  for (const [flag, value] of Object.entries(input)) {
    if (!VALID_FLAGS.has(flag)) return null;
    const day = Number(value);
    if (!Number.isInteger(day) || day < MIN_STATEMENT_DAY || day > MAX_STATEMENT_DAY) return null;
    result[flag] = day;
  }
  return result;
}
