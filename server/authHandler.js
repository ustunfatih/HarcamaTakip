import {
  createSession,
  deleteSession,
  getSessionFromCookie,
  createSessionCookie,
  createLogoutCookie,
  validateSession,
} from './sessionManager.js';
import { logAuthEvent, logError } from './logger.js';
import { isAccessGateEnabled, getAuthMode } from './authConfig.js';

/**
 * Authentication handlers for login/logout/status
 */

/**
 * Read request body (for POST requests)
 * @param {object} req
 * @returns {Promise<string>}
 */
function readBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(JSON.stringify(req.body));
  }
  if (typeof req.body === 'string') {
    return Promise.resolve(req.body);
  }

  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/**
 * Handle login request
 * POST /api/auth/login
 * Body: { "accessCode": "YOUR_CODE" }
 */
export async function handleLogin(req, res) {
  // Only accept POST
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Method not allowed',
      message: 'Use POST for this endpoint',
    }));
    return;
  }

  try {
    if (!isAccessGateEnabled()) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        success: true,
        message: 'Access gate is disabled. No login required.',
        authenticated: true,
        authMode: getAuthMode(),
      }));
      return;
    }

    // Read request body
    const body = await readBody(req);
    const data = JSON.parse(body);

    // Get access code from environment
    const correctCode = process.env.ACCESS_CODE;
    const sessionSecret = process.env.SESSION_SECRET;

    if (!correctCode) {
      logError(new Error('ACCESS_CODE not configured'), { context: 'login' });
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        error: 'Server configuration error',
        message: 'Authentication not configured',
      }));
      return;
    }

    if (!sessionSecret) {
      logError(new Error('SESSION_SECRET not configured'), { context: 'login' });
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        error: 'Server configuration error',
        message: 'Session configuration is missing',
      }));
      return;
    }

    // Validate access code
    if (data.accessCode !== correctCode) {
      logAuthEvent('login_failure', {
        ip: req.socket?.remoteAddress,
        userAgent: req.headers?.['user-agent'],
      });
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        error: 'Invalid access code',
        message: 'The access code you entered is incorrect',
      }));
      return;
    }

    // Access code correct - create session
    const sessionId = createSession();
    const sessionCookie = createSessionCookie(sessionId);

    logAuthEvent('login_success', {
      sessionId,
      ip: req.socket?.remoteAddress,
      userAgent: req.headers?.['user-agent'],
    });

    res.statusCode = 200;
    res.setHeader('Set-Cookie', sessionCookie);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: true,
      message: 'Login successful',
      expiresIn: 30 * 24 * 60 * 60, // 30 days in seconds
      authMode: getAuthMode(),
    }));
  } catch (error) {
    logError(error, { context: 'login', ip: req.socket?.remoteAddress });
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Invalid request',
      message: 'Could not process login request',
    }));
  }
}

/**
 * Handle logout request
 * POST /api/auth/logout
 */
export async function handleLogout(req, res) {
  // Only accept POST
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Method not allowed',
      message: 'Use POST for this endpoint',
    }));
    return;
  }

  if (!isAccessGateEnabled()) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: true,
      message: 'Access gate is disabled. No logout required.',
      authenticated: true,
      authMode: getAuthMode(),
    }));
    return;
  }

  // Get session from cookie
  const sessionId = getSessionFromCookie(req.headers);

  if (sessionId) {
    deleteSession(sessionId);
    logAuthEvent('logout', { sessionId, ip: req.socket?.remoteAddress });
  }

  // Clear session cookie
  const logoutCookie = createLogoutCookie();

  res.statusCode = 200;
  res.setHeader('Set-Cookie', logoutCookie);
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    success: true,
    message: 'Logout successful',
    authMode: getAuthMode(),
  }));
}

/**
 * Handle auth status check
 * GET /api/auth/status
 * Returns whether user is authenticated
 */
export function handleAuthStatus(req, res) {
  if (!isAccessGateEnabled()) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      authenticated: true,
      authMode: getAuthMode(),
    }));
    return;
  }

  const sessionId = getSessionFromCookie(req.headers);
  const isValid = sessionId && validateSession(sessionId);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    authenticated: Boolean(isValid),
    authMode: getAuthMode(),
  }));
}
