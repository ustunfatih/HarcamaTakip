import { proxyRequest, writeNodeResponse, getClientId } from '../server/ynabProxy.js';
import { getSessionFromCookie, validateSession } from '../server/sessionManager.js';
import { applyCredentialCors, handleCorsPreflight, sendJsonError } from './_shared/httpSecurity.js';
import { isAccessGateEnabled } from '../server/authConfig.js';

export async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  if (isAccessGateEnabled()) {
    const sessionToken = getSessionFromCookie(req.headers);
    if (!sessionToken || !validateSession(sessionToken)) {
      sendJsonError(res, 401, 'Authentication required', 'Please log in to access this resource');
      return;
    }
  }

  const clientId = getClientId(req.headers, req.socket?.remoteAddress);
  const response = await proxyRequest({
    method: req.method,
    url: req.url,
    headers: req.headers,
    clientId,
  });
  writeNodeResponse(res, response);
}

export default handler;
