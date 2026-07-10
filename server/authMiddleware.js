import { getSessionFromCookie, validateSession } from './sessionManager.js';

export async function requireAuth(req, res, handler) {
  if (!validateSession(getSessionFromCookie(req.headers))) {
    const payload = JSON.stringify({ error: 'Authentication required', message: 'Lütfen giriş yapın.' });
    if (typeof res.status === 'function' && typeof res.json === 'function') {
      res.status(401).json(JSON.parse(payload));
    } else {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(payload);
    }
    return;
  }
  await handler(req, res);
}
