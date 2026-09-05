/**
 * Mac Mini iMessage Relay Server.
 * Receives webhooks from Vercel and sends report links via iMessage.
 *
 * Usage:
 *   RELAY_AUTH_TOKEN=your-secret node mac-relay/server.js
 *
 * Endpoints:
 *   POST /send-report  — Send a report link via iMessage
 *   GET  /health       — Health check
 */

import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { sendReport } from './imessage.js';

const PORT = parseInt(process.env.RELAY_PORT || '3847', 10);
const AUTH_TOKEN = process.env.RELAY_AUTH_TOKEN;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_USER_NAME_LENGTH = 120;
const MAX_SUMMARY_LENGTH = 4000;
const MAX_URL_LENGTH = 2048;
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/;
const REPORT_FIELDS = new Set(['userName', 'phone', 'reportUrl', 'summaryText']);

if (!AUTH_TOKEN || AUTH_TOKEN.length < 32) {
  console.error('[Relay] RELAY_AUTH_TOKEN must be at least 32 characters');
  process.exit(1);
}

// Rate limiting: max 10 requests per hour. This is deliberately conservative:
// the endpoint only sends scheduled reports, not interactive chat messages.
const requestLog = [];
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 10;

const checkRateLimit = () => {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  while (requestLog.length > 0 && requestLog[0] < cutoff) {
    requestLog.shift();
  }
  if (requestLog.length >= RATE_LIMIT_MAX) {
    return false;
  }
  requestLog.push(now);
  return true;
};

class PayloadTooLargeError extends Error {}

/**
 * Parse JSON body from an incoming request.
 */
const parseBody = (req) =>
  new Promise((resolve, reject) => {
    const declaredLength = Number.parseInt(req.headers['content-length'] || '', 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      reject(new PayloadTooLargeError('Request body too large'));
      req.resume();
      return;
    }

    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    const fail = (error) => {
      if (settled) return;
      settled = true;
      req.resume();
      reject(error);
    };

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        fail(new PayloadTooLargeError('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      if (totalBytes > MAX_BODY_BYTES) {
        fail(new PayloadTooLargeError('Request body too large'));
        return;
      }

      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString());
        settled = true;
        resolve(parsed);
      } catch {
        fail(new Error('Invalid JSON'));
      }
    });
    req.on('error', fail);
  });

/**
 * Send JSON response.
 */
const sendJson = (res, statusCode, data) => {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
};

/**
 * Verify authorization token.
 */
const isAuthorized = (req) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;

  const received = Buffer.from(authHeader.slice('Bearer '.length));
  const expected = Buffer.from(AUTH_TOKEN);
  return received.length === expected.length && timingSafeEqual(received, expected);
};

const assertRequest = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new Error('Invalid JSON body');
  }

  if (Object.keys(body).some((field) => !REPORT_FIELDS.has(field))) {
    throw new Error('Invalid report payload');
  }

  const { userName, phone, reportUrl, summaryText } = body;
  if (
    typeof userName !== 'string' ||
    userName.trim().length === 0 ||
    userName.length > MAX_USER_NAME_LENGTH ||
    CONTROL_CHARACTER_PATTERN.test(userName) ||
    typeof phone !== 'string' ||
    !PHONE_PATTERN.test(phone) ||
    typeof reportUrl !== 'string' ||
    reportUrl.length > MAX_URL_LENGTH ||
    typeof summaryText !== 'string' ||
    summaryText.trim().length === 0 ||
    summaryText.length > MAX_SUMMARY_LENGTH ||
    CONTROL_CHARACTER_PATTERN.test(summaryText)
  ) {
    throw new Error('Invalid report payload');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(reportUrl);
  } catch {
    throw new Error('Invalid report URL');
  }

  if (parsedUrl.protocol !== 'https:') {
    throw new Error('Report URL must use HTTPS');
  }

  return {
    userName: userName.trim(),
    phone,
    reportUrl,
    summaryText: summaryText.trim(),
  };
};

// ── HTTP Server ─────────────────────────────────────────────────────────────
const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Health check
  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
    return;
  }

  // Send report
  if (req.method === 'POST' && url.pathname === '/send-report') {
    // Auth check
    if (!isAuthorized(req)) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }

    // Rate limit check
    if (!checkRateLimit()) {
      res.setHeader('Retry-After', String(RATE_LIMIT_WINDOW_MS / 1000));
      sendJson(res, 429, { error: 'Rate limit exceeded (max 10/hour)' });
      return;
    }

    if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      sendJson(res, 415, { error: 'Content-Type must be application/json' });
      return;
    }

    let body;
    try {
      body = await parseBody(req);
      body = assertRequest(body);
    } catch (error) {
      if (error instanceof PayloadTooLargeError) {
        sendJson(res, 413, { error: 'Request body too large' });
        return;
      }
      sendJson(res, 400, { error: error.message || 'Invalid report payload' });
      return;
    }

    const { userName, phone, reportUrl, summaryText } = body;

    try {
      await sendReport(phone, summaryText, reportUrl);
      console.log(`[Relay] Report link sent to ${userName}`);
      sendJson(res, 200, { success: true, userName });
    } catch (error) {
      console.error(`[Relay] Failed to send report to ${userName}:`, error.message);
      sendJson(res, 500, { error: 'Failed to send report' });
    }
    return;
  }

  // 404
  sendJson(res, 404, { error: 'Not found' });
});

server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Relay] iMessage relay server running on port ${PORT}`);
  console.log(`[Relay] Health check: http://localhost:${PORT}/health`);
  console.log(`[Relay] Send report: POST http://localhost:${PORT}/send-report`);
});
