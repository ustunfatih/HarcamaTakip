import { handleLogin, handleLogout, handleAuthStatus } from '../server/authHandler.js';
import { handleCorsPreflight, applyCredentialCors, sendJsonError } from './_shared/httpSecurity.js';

export default async function handler(req, res) {
  const action = req.query?.action || new URL(req.url || '/', 'http://localhost').searchParams.get('action');
  const methods = action === 'login' ? 'POST,OPTIONS' : action === 'logout' ? 'POST,OPTIONS' : 'GET,OPTIONS';
  if (handleCorsPreflight(req, res, { methods })) return;
  if (!applyCredentialCors(req, res, { methods })) return sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');

  if (action === 'login') return handleLogin(req, res);
  if (action === 'logout') return handleLogout(req, res);
  if (action === 'status') return handleAuthStatus(req, res);
  return sendJsonError(res, 404, 'Not found', 'Unknown authentication action');
}
