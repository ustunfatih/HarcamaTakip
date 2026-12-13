import { getSessionFromCookie, validateSession } from '../server/sessionManager.js';
import { loadFamilySettings, saveFamilySettings, validateStatementDays } from '../server/familySettings.js';
import { applyCredentialCors, handleCorsPreflight, requireMutationOrigin, sendJson, sendJsonError } from './_shared/httpSecurity.js';

const MAX_BODY_BYTES = 8 * 1024;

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
  if (process.env.GOOGLE_CLIENT_ID && req.method !== 'OPTIONS' && !validateSession(getSessionFromCookie(req.headers))) {
    return sendJsonError(res,401,'Unauthorized','Giriş gerekli.');
  }
  if (handleCorsPreflight(req, res, { methods: 'GET,PUT,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'GET,PUT,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  if (req.method === 'GET') {
    const settings = await loadFamilySettings();
    sendJson(res, 200, { statementDays: settings.statementDays });
    return;
  }

  if (req.method === 'PUT') {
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

    const statementDays = validateStatementDays(body.statementDays);
    if (!statementDays) {
      sendJsonError(res, 400, 'Invalid statementDays', 'Her değer 1-28 arası tam sayı olmalı.');
      return;
    }

    const current = await loadFamilySettings();
    const saved = await saveFamilySettings({ statementDays: { ...current.statementDays, ...statementDays } });
    sendJson(res, 200, { statementDays: saved.statementDays });
    return;
  }

  sendJsonError(res, 405, 'Method not allowed', 'Only GET and PUT are supported');
}

export default handler;
