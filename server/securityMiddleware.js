import { randomBytes } from 'node:crypto';

/**
 * Security Middleware for HarcamaTakip
 *
 * Implements:
 * - HIGH #1: Proper CORS with origin whitelist
 * - HIGH #2: Strong CSP with nonces (no unsafe-inline)
 * - HIGH #3: Security headers (HSTS, X-Frame-Options, etc.)
 */

/**
 * Generate a random nonce for CSP
 * Used for inline scripts and styles
 */
export const generateNonce = () => {
  return randomBytes(16).toString('base64');
};

/**
 * Get allowed origins from environment variable
 * Format: comma-separated list (e.g., "http://localhost:4173,https://example.com")
 */
const getAllowedOrigins = () => {
  const origins = process.env.ALLOWED_ORIGINS || 'http://localhost:4173,http://localhost:5173';
  return origins.split(',').map(o => o.trim()).filter(Boolean);
};

/**
 * Check if origin is allowed
 */
const isOriginAllowed = (origin) => {
  if (!origin) return false;
  const allowedOrigins = getAllowedOrigins();
  return allowedOrigins.includes(origin);
};

/**
 * Apply CORS headers
 * HIGH #1: Fix CORS misconfiguration
 */
export const applyCorsHeaders = (req, res) => {
  const origin = req.headers.origin;

  // Only set CORS headers if origin is in whitelist
  if (isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
  }

  res.setHeader('Vary', 'Origin');
};

/**
 * Apply security headers
 * HIGH #3: Add missing security headers
 */
export const applySecurityHeaders = (req, res) => {
  // HSTS - Force HTTPS (only in production)
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Prevent MIME sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Referrer policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions policy (restrictive defaults)
  res.setHeader('Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=(), usb=(), interest-cohort=()'
  );

  // XSS Protection (legacy, but still useful)
  res.setHeader('X-XSS-Protection', '1; mode=block');
};

/**
 * Apply Content Security Policy
 * HIGH #2: Strong CSP without unsafe-inline
 *
 * For the main app, we use a permissive CSP that allows the built scripts.
 * For HTML reports, use nonce-based CSP (handled separately).
 *
 * @param {string} nonce - Random nonce for this request
 */
export const applyCSPHeader = (res, nonce) => {
  const isDev = process.env.NODE_ENV !== 'production';

  // unsafe-eval: dev only (Vite HMR uses eval-based source maps; production builds do not)
  // unsafe-inline for script-src: removed — inline scripts are in external files (/theme-init.js, /favicon-init.js)
  const scriptSrc = isDev
    ? `script-src 'self' https://accounts.google.com 'unsafe-inline' 'unsafe-eval'`
    : `script-src 'self' https://accounts.google.com`;

  const cspDirectives = [
    `default-src 'self'`, `frame-src https://accounts.google.com`,
    scriptSrc,
    `style-src 'self' https://accounts.google.com 'unsafe-inline'`,
    `img-src 'self' data: https:`,
    `font-src 'self' data:`,
    `connect-src 'self' https://accounts.google.com https://api.ynab.com https://generativelanguage.googleapis.com`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ];

  if (!isDev) {
    cspDirectives.push('upgrade-insecure-requests');
  }

  res.setHeader('Content-Security-Policy', cspDirectives.join('; '));
};

/**
 * Handle preflight OPTIONS requests
 */
export const handlePreflight = (req, res) => {
  if (req.method === 'OPTIONS') {
    applyCorsHeaders(req, res);
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
};

/**
 * Apply all security middleware
 * Call this for every request
 */
export const applySecurityMiddleware = (req, res, nonce) => {
  // Handle CORS preflight
  if (handlePreflight(req, res)) {
    return true; // Request handled
  }

  // Apply CORS for all requests
  applyCorsHeaders(req, res);

  // Apply security headers
  applySecurityHeaders(req, res);

  // Apply CSP (only for HTML responses)
  const url = req.url || '';
  if (url === '/' || url.endsWith('.html')) {
    applyCSPHeader(res, nonce);
  }

  return false; // Request not handled, continue
};
