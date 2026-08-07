import { updateTransactionPayee } from '../../server/reports/reportData.js';
import { applyCredentialCors, handleCorsPreflight, requireMutationOrigin, sendJson, sendJsonError } from '../_shared/httpSecurity.js';
import { getMobileSessionFromRequest } from '../../server/mobileAuth.js';
import { getSessionFromCookie, validateSession } from '../../server/sessionManager.js';

const MAX_BODY_BYTES = 8 * 1024;

// Accept a logged-in web session (cookie) or a mobile bearer token. Without
// this the endpoint allows unauthenticated writes to YNAB.
const isAuthenticated = (req) => (
  Boolean(getMobileSessionFromRequest(req)) ||
  validateSession(getSessionFromCookie(req.headers))
);

const readRawBody = async (req) => {
  if (typeof req.body === 'string') return req.body;
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return await new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
};

export async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'PUT,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'PUT,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  if (req.method !== 'PUT') {
    sendJsonError(res, 405, 'Method not allowed', 'Only PUT is supported');
    return;
  }

  if (!isAuthenticated(req)) {
    sendJsonError(res, 401, 'Unauthorized', 'Bu işlem için oturum gerekli.');
    return;
  }

  if (!requireMutationOrigin(req)) {
    sendJsonError(res, 403, 'Origin required', 'İstek bu uygulamadan gelmeli.');
    return;
  }

  let body;
  try {
    const raw = await readRawBody(req);
    body = raw ? JSON.parse(raw) : {};
  } catch (error) {
    sendJsonError(res, 400, 'Invalid payload', 'Request body must be valid JSON');
    return;
  }

  const { budgetId, transactionId, payeeName } = body;
  if (!budgetId || !transactionId || typeof payeeName !== 'string' || !payeeName.trim()) {
    sendJsonError(res, 400, 'Invalid payload', 'budgetId, transactionId ve payeeName gerekli.');
    return;
  }

  try {
    await updateTransactionPayee(budgetId, transactionId, payeeName.trim());
    sendJson(res, 200, { ok: true });
  } catch (error) {
    const status = error?.status === 409 ? 409 : 502;
    sendJsonError(res, status, status === 409 ? 'Conflict' : 'YNAB error', error.message);
  }
}

export default handler;
