/**
 * MacBook iMessage Relay Server.
 * Receives webhooks from Vercel, downloads PDFs, and sends via iMessage.
 *
 * Usage:
 *   RELAY_AUTH_TOKEN=your-secret node mac-relay/server.js
 *
 * Endpoints:
 *   POST /send-report  — Send a report via iMessage
 *   GET  /health       — Health check
 */

import { createServer } from 'node:http';
import { writeFile, unlink, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sendReport } from './imessage.js';

const PORT = parseInt(process.env.RELAY_PORT || '3847', 10);
const AUTH_TOKEN = process.env.RELAY_AUTH_TOKEN;

if (!AUTH_TOKEN) {
  console.error('[Relay] RELAY_AUTH_TOKEN environment variable is required');
  process.exit(1);
}

// Rate limiting: max 10 requests per hour
const requestLog = [];
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 10;

const checkRateLimit = () => {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  // Remove old entries
  while (requestLog.length > 0 && requestLog[0] < cutoff) {
    requestLog.shift();
  }
  if (requestLog.length >= RATE_LIMIT_MAX) {
    return false;
  }
  requestLog.push(now);
  return true;
};

/**
 * Parse JSON body from an incoming request.
 */
const parseBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });

/**
 * Download a file from a URL and save it to a temp directory.
 */
const downloadFile = async (url, fileName) => {
  const tmpDir = await mkdtemp(join(tmpdir(), 'harcama-relay-'));
  const filePath = join(tmpDir, fileName);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  await writeFile(filePath, Buffer.from(arrayBuffer));

  return filePath;
};

/**
 * Send JSON response.
 */
const sendJson = (res, statusCode, data) => {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

/**
 * Verify authorization token.
 */
const isAuthorized = (req) => {
  const authHeader = req.headers.authorization || '';
  return authHeader === `Bearer ${AUTH_TOKEN}`;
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
      sendJson(res, 429, { error: 'Rate limit exceeded (max 10/hour)' });
      return;
    }

    let body;
    try {
      body = await parseBody(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body' });
      return;
    }

    const { userName, phone, pdfUrl, summaryText } = body;

    if (!phone || !pdfUrl || !summaryText) {
      sendJson(res, 400, { error: 'Missing required fields: phone, pdfUrl, summaryText' });
      return;
    }

    let pdfPath = null;
    try {
      // Download PDF
      const fileName = `rapor-${(userName || 'user').toLowerCase()}-${Date.now()}.pdf`;
      pdfPath = await downloadFile(pdfUrl, fileName);
      console.log(`[Relay] Downloaded PDF for ${userName}: ${pdfPath}`);

      // Send via iMessage
      await sendReport(phone, summaryText, pdfPath);
      console.log(`[Relay] Report sent successfully to ${userName} (${phone})`);

      sendJson(res, 200, { success: true, userName, phone });
    } catch (error) {
      console.error(`[Relay] Failed to send report to ${userName}:`, error.message);
      sendJson(res, 500, { error: error.message });
    } finally {
      // Cleanup temp file
      if (pdfPath) {
        unlink(pdfPath).catch(() => {});
      }
    }
    return;
  }

  // 404
  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`[Relay] iMessage relay server running on port ${PORT}`);
  console.log(`[Relay] Health check: http://localhost:${PORT}/health`);
  console.log(`[Relay] Send report: POST http://localhost:${PORT}/send-report`);
});
