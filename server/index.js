import 'dotenv/config';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proxyRequest, writeNodeResponse, getClientId } from './ynabProxy.js';
import { requireAuth } from './authMiddleware.js';
import { handleLogin, handleLogout, handleAuthStatus } from './authHandler.js';
import { applySecurityMiddleware, generateNonce } from './securityMiddleware.js';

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

const server = createServer((req, res) => {
  if (!req.url) {
    sendNotFound(res);
    return;
  }

  // Apply security middleware (CORS, CSP, security headers)
  const nonce = generateNonce();
  const handled = applySecurityMiddleware(req, res, nonce);
  if (handled) return; // Preflight request was handled

  // Authentication routes (public - no auth required)
  if (req.url === '/api/auth/login') {
    handleLogin(req, res);
    return;
  }

  if (req.url === '/api/auth/logout') {
    handleLogout(req, res);
    return;
  }

  if (req.url === '/api/auth/status') {
    handleAuthStatus(req, res);
    return;
  }

  // Protected routes - require authentication
  if (req.url.startsWith('/api/ynab')) {
    requireAuth(req, res, handleProxy);
    return;
  }

  // Serve static files (public)
  serveStatic(req, res);
});

const port = Number(process.env.PORT || 4173);
server.listen(port, () => {
  console.log(`[server] listening on http://localhost:${port}`);
});
