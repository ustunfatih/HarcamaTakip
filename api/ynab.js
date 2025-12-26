import { proxyRequest, writeNodeResponse, getClientId } from '../server/ynabProxy.js';

export async function handler(req, res) {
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
