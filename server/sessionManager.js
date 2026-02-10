import crypto from 'node:crypto';

const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;
const SESSION_COOKIE_NAME = 'harcama_session';

function base64urlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64urlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET not configured');
  }
  return secret;
}

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
}

function safeCompare(a, b) {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);

  if (aBuffer.length !== bBuffer.length) return false;
  return crypto.timingSafeEqual(aBuffer, bBuffer);
}

function parseSessionToken(token) {
  if (!token || typeof token !== 'string') return null;

  const [payloadB64, signature] = token.split('.');
  if (!payloadB64 || !signature) return null;

  const expectedSignature = signPayload(payloadB64);
  if (!safeCompare(signature, expectedSignature)) return null;

  const payloadRaw = base64urlDecode(payloadB64);
  const payload = JSON.parse(payloadRaw);

  if (!payload.exp || typeof payload.exp !== 'number') return null;
  return payload;
}

/**
 * Create a new stateless signed session token.
 * @returns {string}
 */
export function createSession() {
  const now = Date.now();
  const payload = {
    sid: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + SESSION_DURATION,
  };

  const payloadB64 = base64urlEncode(JSON.stringify(payload));
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

/**
 * Validate a signed session token.
 * @param {string} sessionIdOrToken
 * @returns {boolean}
 */
export function validateSession(sessionIdOrToken) {
  try {
    const payload = parseSessionToken(sessionIdOrToken);
    if (!payload) return false;
    return Date.now() <= payload.exp;
  } catch {
    return false;
  }
}

/**
 * Stateless sessions do not require server-side deletion.
 */
export function deleteSession() {
  return;
}

/**
 * Parse session cookie from request headers.
 * @param {object} headers
 * @returns {string|null}
 */
export function getSessionFromCookie(headers) {
  const cookieHeader = headers.cookie;
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';');
  let rawValue = null;

  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (trimmed.startsWith(`${SESSION_COOKIE_NAME}=`)) {
      rawValue = trimmed.slice(SESSION_COOKIE_NAME.length + 1);
      break;
    }
  }

  if (!rawValue) return null;

  try {
    return decodeURIComponent(rawValue);
  } catch {
    return rawValue;
  }
}

/**
 * Create session cookie header.
 * @param {string} sessionToken
 * @returns {string}
 */
export function createSessionCookie(sessionToken) {
  const maxAge = SESSION_DURATION / 1000;
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? 'None' : 'Lax';
  const encoded = encodeURIComponent(sessionToken);

  return [
    `${SESSION_COOKIE_NAME}=${encoded}`,
    'HttpOnly',
    ...(isProduction ? ['Secure'] : []),
    `SameSite=${sameSite}`,
    `Max-Age=${maxAge}`,
    'Path=/',
  ].join('; ');
}

/**
 * Create logout cookie (expires immediately).
 * @returns {string}
 */
export function createLogoutCookie() {
  const isProduction = process.env.NODE_ENV === 'production';
  const sameSite = isProduction ? 'None' : 'Lax';

  return [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    ...(isProduction ? ['Secure'] : []),
    `SameSite=${sameSite}`,
    'Max-Age=0',
    'Path=/',
  ].join('; ');
}
