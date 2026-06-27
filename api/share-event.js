import logger from '../server/logger.js';
import { applyCredentialCors, handleCorsPreflight, sendJson, sendJsonError } from './_shared/httpSecurity.js';

const ALLOWED_EVENTS = new Set(['share_clicked', 'invite_accepted']);
const ALLOWED_MODES = new Set(['full', 'summary']);
const MAX_BODY_BYTES = 8 * 1024;

const toSafeString = (value, maxLength = 80) => {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  if (!normalized) return undefined;
  return normalized.slice(0, maxLength);
};

const isValidShareId = (value) => (
  typeof value === 'string' && /^[A-Za-z0-9_-]{6,80}$/.test(value)
);

const readRawBody = async (req) => {
  if (typeof req.body === 'string') {
    return req.body;
  }
  if (req.body && typeof req.body === 'object') {
    return JSON.stringify(req.body);
  }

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

const parsePayload = async (req) => {
  const raw = await readRawBody(req);
  if (!raw) return {};
  return JSON.parse(raw);
};

export async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'POST,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'POST,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  if (req.method !== 'POST') {
    sendJsonError(res, 405, 'Method not allowed', 'Only POST is supported');
    return;
  }

  let body;
  try {
    body = await parsePayload(req);
  } catch (error) {
    sendJsonError(res, 400, 'Invalid payload', 'Request body must be valid JSON');
    return;
  }

  const eventName = toSafeString(body?.event, 40);
  if (!eventName || !ALLOWED_EVENTS.has(eventName)) {
    sendJsonError(res, 400, 'Invalid event', 'Unsupported event name');
    return;
  }

  const shareId = isValidShareId(body?.shareId) ? body.shareId : undefined;
  const mode = typeof body?.mode === 'string' && ALLOWED_MODES.has(body.mode) ? body.mode : undefined;
  const source = toSafeString(body?.source, 60);
  const timestamp = toSafeString(body?.timestamp, 40) || new Date().toISOString();

  logger.info(
    {
      type: 'share_event',
      event: eventName,
      shareId,
      mode,
      source,
      timestamp,
      userAgent: req.headers?.['user-agent'],
    },
    'Share event tracked'
  );

  sendJson(res, 202, { ok: true });
}

export default handler;
