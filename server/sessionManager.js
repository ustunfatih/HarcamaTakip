import crypto from 'node:crypto';

/**
 * Simple session manager for access code authentication
 * Sessions stored in memory (for 3 users, this is fine)
 * In production with many users, use Redis or similar
 */

// Session store: sessionId -> { createdAt, expiresAt, lastActivity }
const sessions = new Map();

// Session configuration
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
const SESSION_COOKIE_NAME = 'harcama_session';

/**
 * Generate a secure random session ID
 */
function generateSessionId() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Create a new session
 * @returns {string} sessionId
 */
export function createSession() {
  const sessionId = generateSessionId();
  const now = Date.now();

  sessions.set(sessionId, {
    createdAt: now,
    expiresAt: now + SESSION_DURATION,
    lastActivity: now,
  });

  console.log('[session] Created new session:', sessionId.substring(0, 8) + '...');
  return sessionId;
}

/**
 * Validate a session
 * @param {string} sessionId
 * @returns {boolean} true if session is valid
 */
export function validateSession(sessionId) {
  if (!sessionId) return false;

  const session = sessions.get(sessionId);
  if (!session) return false;

  const now = Date.now();

  // Check if session expired
  if (now > session.expiresAt) {
    sessions.delete(sessionId);
    console.log('[session] Expired session:', sessionId.substring(0, 8) + '...');
    return false;
  }

  // Update last activity
  session.lastActivity = now;
  return true;
}

/**
 * Delete a session (logout)
 * @param {string} sessionId
 */
export function deleteSession(sessionId) {
  sessions.delete(sessionId);
  console.log('[session] Deleted session:', sessionId.substring(0, 8) + '...');
}

/**
 * Clean up expired sessions (run periodically)
 */
export function cleanupExpiredSessions() {
  const now = Date.now();
  let cleaned = 0;

  for (const [sessionId, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(sessionId);
      cleaned++;
    }
  }

  if (cleaned > 0) {
    console.log(`[session] Cleaned up ${cleaned} expired session(s)`);
  }
}

/**
 * Parse session cookie from request headers
 * @param {object} headers
 * @returns {string|null} sessionId or null
 */
export function getSessionFromCookie(headers) {
  const cookieHeader = headers.cookie;
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';').map(c => c.trim());
  const sessionCookie = cookies.find(c => c.startsWith(`${SESSION_COOKIE_NAME}=`));

  if (!sessionCookie) return null;

  return sessionCookie.split('=')[1];
}

/**
 * Create session cookie header
 * @param {string} sessionId
 * @returns {string} Set-Cookie header value
 */
export function createSessionCookie(sessionId) {
  const maxAge = SESSION_DURATION / 1000; // Convert to seconds

  return [
    `${SESSION_COOKIE_NAME}=${sessionId}`,
    'HttpOnly', // Prevent JavaScript access (XSS protection)
    'Secure', // Only send over HTTPS (in production)
    'SameSite=Strict', // CSRF protection
    `Max-Age=${maxAge}`,
    'Path=/',
  ].join('; ');
}

/**
 * Create logout cookie (expires immediately)
 * @returns {string} Set-Cookie header value
 */
export function createLogoutCookie() {
  return [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    'Max-Age=0',
    'Path=/',
  ].join('; ');
}

// Clean up expired sessions every hour
setInterval(cleanupExpiredSessions, 60 * 60 * 1000);

// Log session stats on startup
console.log('[session] Session manager initialized');
console.log('[session] Session duration:', SESSION_DURATION / (24 * 60 * 60 * 1000), 'days');
