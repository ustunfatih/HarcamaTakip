import 'dotenv/config';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proxyRequest, writeNodeResponse, getClientId } from './ynabProxy.js';
import { applySecurityMiddleware, generateNonce } from './securityMiddleware.js';
import logger, { requestLoggingMiddleware } from './logger.js';
import { apiRateLimiter } from './rateLimiter.js';
import aiSummaryHandler from './reports/aiSummaryHandler.js';
import previewHandler from './reports/previewHandler.js';
import meHandler from '../api/me.js';
import reportViewHandler from './reports/reportViewHandler.js';
import mobileReportBootstrapHandler from '../api/mobile/report/bootstrap.js';
import { getBudgets, saveBudgets } from './budgetStorage.js';
import { handler as handleShareEvent } from '../api/share-event.js';
import familySettingsHandler from '../api/family-settings.js';
import kisiHandler from '../api/kisi.js';
import transactionPayeeHandler from '../api/transactions/payee.js';
import { handleLogin, handleLogout, handleAuthStatus } from './authHandler.js';
import { requireAuth } from './authMiddleware.js';
import { isBlockedBetaWrite } from '../middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const distDir = normalize(join(__dirname, '..', 'dist'));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const sendNotFound = (res) => {
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('Not found');
};

const serveFile = async (filePath, res) => {
  const data = await readFile(filePath);
  const ext = extname(filePath);
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  if (filePath.includes('/assets/') || ['.woff', '.woff2'].includes(ext)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (ext === '.html' || ext === '.js') {
    res.setHeader('Cache-Control', 'no-cache');
  }
  res.end(data);
};

const resolveFilePath = (pathname) => {
  const sanitized = pathname.replace(/\/+/g, '/');
  const resolved = normalize(join(distDir, sanitized));
  if (!resolved.startsWith(distDir)) {
    return null;
  }
  return resolved;
};

const serveStatic = async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname;
  const filePath = resolveFilePath(pathname);

  if (!filePath) {
    sendNotFound(res);
    return;
  }

  try {
    const fileStats = await stat(filePath);
    if (fileStats.isDirectory()) {
      await serveFile(join(filePath, 'index.html'), res);
      return;
    }
    await serveFile(filePath, res);
  } catch (error) {
    if (pathname !== '/index.html') {
      try {
        await serveFile(join(distDir, 'index.html'), res);
        return;
      } catch (fallbackError) {
        sendNotFound(res);
        return;
      }
    }
    sendNotFound(res);
  }
};

const handleProxy = async (req, res) => {
  const clientId = getClientId(req.headers, req.socket?.remoteAddress);
  const response = await proxyRequest({
    method: req.method,
    url: req.url,
    headers: req.headers,
    clientId,
  });
  writeNodeResponse(res, response);
};

const handleProtectedProxy = async (req, res) => {
  await requireAuth(req, res, handleProxy);
};

const readRequestBody = (req, maxBytes = 128 * 1024) => new Promise((resolve, reject) => {
  let body = '';

  req.on('data', (chunk) => {
    if (Buffer.byteLength(body, 'utf8') + chunk.length > maxBytes) {
      reject(new Error('Payload too large'));
      req.destroy();
      return;
    }
    body += chunk;
  });

  req.on('end', () => resolve(body));
  req.on('error', reject);
});

const decorateResponse = (res) => {
  res.status = (statusCode) => {
    res.statusCode = statusCode;
    return res;
  };

  res.json = (payload) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(payload));
    return res;
  };

  return res;
};

const handleAiSummary = async (req, res) => {
  req.body = req.method === 'POST' ? await readRequestBody(req, 64 * 1024) : undefined;
  await aiSummaryHandler(req, decorateResponse(res));
};

const handleApiRoute = async (handler, req, res) => {
  req.body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readRequestBody(req) : undefined;
  await handler(req, decorateResponse(res));
};

const server = createServer((req, res) => {
  if (!req.url) {
    sendNotFound(res);
    return;
  }

  // Apply request logging middleware
  requestLoggingMiddleware(req, res);

  // Apply security middleware (CORS, CSP, security headers)
  const nonce = generateNonce();
  const handled = applySecurityMiddleware(req, res, nonce);
  if (handled) return; // Preflight request was handled

  // Beta channel (APP_CHANNEL=beta): same read-only rule as the Vercel middleware.
  if (isBlockedBetaWrite(req.method || 'GET', req.url.split('?')[0])) {
    res.writeHead(403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Beta sürümünde değişiklik kaydedilmez.' }));
    return;
  }

  if (req.url === '/api/auth/login') {
    handleLogin(req, decorateResponse(res)).catch((error) => {
      logger.error({ err: error }, 'Login route failed');
      if (!res.headersSent) res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }
  if (req.url === '/api/auth/status') {
    handleAuthStatus(req, decorateResponse(res));
    return;
  }
  if (req.url === '/api/auth/logout') {
    handleLogout(req, decorateResponse(res));
    return;
  }

  // Mobile-only API routes. These are intentionally separate from the legacy web API flow.
  if (req.url.startsWith('/api/mobile/v1/me')) {
    handleApiRoute(meHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Versioned mobile session route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/mobile/v1/report/bootstrap')) {
    handleApiRoute(mobileReportBootstrapHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Versioned mobile report bootstrap route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/me')) {
    handleApiRoute(meHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Mobile session route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/mobile/report/bootstrap')) {
    handleApiRoute(mobileReportBootstrapHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Mobile report bootstrap route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  // API routes - rate limited but no auth required
  if (req.url === '/api/budgets' && req.method === 'GET') {
    getBudgets().then((budgets) => {
      decorateResponse(res).status(200).json(budgets);
    }).catch((error) => {
      logger.error({ err: error }, 'GET /api/budgets failed');
      decorateResponse(res).status(500).json({ error: 'Failed to load budgets' });
    });
    return;
  }

  if (req.url === '/api/budgets' && req.method === 'PUT') {
    readRequestBody(req).then(async (body) => {
      const budgets = JSON.parse(body);
      if (!Array.isArray(budgets)) throw new Error('Invalid payload');
      await saveBudgets(budgets);
      decorateResponse(res).status(200).json({ ok: true });
    }).catch((error) => {
      logger.error({ err: error }, 'PUT /api/budgets failed');
      decorateResponse(res).status(500).json({ error: 'Failed to save budgets' });
    });
    return;
  }

  if (req.url.startsWith('/api/reports/ai-summary')) {
    handleAiSummary(req, res).catch((error) => {
      logger.error({ err: error }, 'AI summary route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ summary: null }));
    });
    return;
  }

  if (req.url.startsWith('/api/reports/preview')) {
    handleApiRoute(previewHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Report preview route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/reports/view')) {
    handleApiRoute(reportViewHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Report view route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      }
      res.end('Internal server error');
    });
    return;
  }

  if (req.url.startsWith('/api/share-event')) {
    let allowed = false;
    apiRateLimiter(req, res, () => { allowed = true; });
    if (!allowed) return;

    void handleShareEvent(req, res).catch((error) => {
      logger.error({ err: error }, 'Share event endpoint failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Internal error', message: 'Share event tracking failed' }));
      }
    });
    return;
  }

  if (req.url.startsWith('/kisi/')) {
    const token = decodeURIComponent(req.url.slice('/kisi/'.length).split('?')[0]);
    req.url = `/api/kisi?token=${encodeURIComponent(token)}`;
    handleApiRoute(kisiHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Personal page route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/kisi')) {
    handleApiRoute(kisiHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Personal page route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/transactions/payee')) {
    handleApiRoute(transactionPayeeHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Transaction payee route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/family-settings')) {
    handleApiRoute(familySettingsHandler, req, res).catch((error) => {
      logger.error({ err: error }, 'Family settings route failed');
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  if (req.url.startsWith('/api/ynab')) {
    // Apply rate limiting to API (100 req/min)
    let allowed = false;
    apiRateLimiter(req, res, () => { allowed = true; });
    if (!allowed) return; // Rate limited, response already sent

    handleProtectedProxy(req, res).catch((error) => {
      logger.error({ err: error }, 'Protected YNAB proxy failed');
      if (!res.headersSent) res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Internal server error' }));
    });
    return;
  }

  // Serve static files (public)
  serveStatic(req, res);
});

const port = Number(process.env.PORT || 4173);
server.listen(port, () => {
  logger.info({ port }, `Server listening on http://localhost:${port}`);
});
