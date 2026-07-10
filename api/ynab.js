import { proxyRequest, writeNodeResponse, getClientId } from '../server/ynabProxy.js';
import { requireAuth } from '../server/authMiddleware.js';
import { applyCredentialCors, handleCorsPreflight, sendJsonError } from './_shared/httpSecurity.js';

export async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  await requireAuth(req, res, async () => {
    const clientId = getClientId(req.headers, req.socket?.remoteAddress);
    const response = await proxyRequest({
      method: req.method,
      url: req.url,
      headers: req.headers,
      clientId,
    });
    writeNodeResponse(res, response);
  });
}

export default handler;
