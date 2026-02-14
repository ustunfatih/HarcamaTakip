import { getSessionFromCookie, validateSession } from './sessionManager.js';
import { logAuthEvent } from './logger.js';
import { isAccessGateEnabled } from './authConfig.js';

/**
 * Authentication middleware
 * Checks if request has valid session cookie
 * Protects routes from unauthenticated access
 */

/**
 * Require authentication for a route handler
 * Returns 401 if not authenticated
 *
 * @param {object} req - HTTP request
 * @param {object} res - HTTP response
 * @param {function} handler - Route handler to call if authenticated
 */
export async function requireAuth(req, res, handler) {
  if (!isAccessGateEnabled()) {
    await handler(req, res);
    return;
  }

  // Extract session ID from cookie
  const sessionId = getSessionFromCookie(req.headers);

  // Validate session
  if (!sessionId || !validateSession(sessionId)) {
    logAuthEvent('unauthorized_access', {
      url: req.url,
      method: req.method,
      ip: req.socket?.remoteAddress,
      userAgent: req.headers?.['user-agent'],
    });

    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Authentication required',
      message: 'Please log in to access this resource',
    }));
    return;
  }

  // Session valid - call the handler
  await handler(req, res);
}

/**
 * Check if request is authenticated (non-blocking)
 * Returns true/false without sending response
 *
 * @param {object} req - HTTP request
 * @returns {boolean} true if authenticated
 */
export function isAuthenticated(req) {
  if (!isAccessGateEnabled()) {
    return true;
  }

  const sessionId = getSessionFromCookie(req.headers);
  return Boolean(sessionId && validateSession(sessionId));
}
