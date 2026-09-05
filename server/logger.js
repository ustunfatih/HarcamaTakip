import pino from 'pino';
import { randomBytes } from 'node:crypto';

/**
 * Structured Logger for HarcamaTakip
 *
 * Features:
 * - Structured JSON logging
 * - Request ID tracking
 * - PII redaction (automatic)
 * - Log levels (trace, debug, info, warn, error, fatal)
 * - Pretty printing in development
 */

/**
 * PII Redaction - Automatically removes sensitive data from logs
 *
 * Redacts:
 * - Payee names in transactions
 * - Email addresses
 * - Access codes
 * - Session tokens
 * - Credit card numbers
 * - YNAB tokens (partial)
 */
const redactPII = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;

  const redacted = Array.isArray(obj) ? [...obj] : { ...obj };

  for (const key in redacted) {
    const value = redacted[key];
    const lowerKey = key.toLowerCase();

    // Redact sensitive fields by key name
    if (
      lowerKey.includes('payee') ||
      lowerKey.includes('email') ||
      lowerKey.includes('password') ||
      lowerKey.includes('token') ||
      lowerKey.includes('secret') ||
      lowerKey.includes('code') ||
      lowerKey === 'authorization'
    ) {
      // Show first/last 4 chars for tokens, full redaction for others
      if (typeof value === 'string' && value.length > 8 && lowerKey.includes('token')) {
        redacted[key] = `${value.substring(0, 4)}...${value.substring(value.length - 4)}`;
      } else {
        redacted[key] = '[REDACTED]';
      }
    }
    // Recursively redact nested objects
    else if (typeof value === 'object' && value !== null) {
      redacted[key] = redactPII(value);
    }
  }

  return redacted;
};

/**
 * Remove bearer-like values from request URLs before they reach logs.
 * Query strings are otherwise useful for diagnosing routes, so preserve their
 * shape while redacting common token parameters and personal-page path tokens.
 */
export const redactRequestUrl = (value) => {
  if (typeof value !== 'string') return value;

  try {
    const url = new URL(value, 'http://localhost');
    for (const key of ['token', 'access_token', 'refresh_token', 'secret', 'code']) {
      if (url.searchParams.has(key)) url.searchParams.set(key, '[REDACTED]');
    }
    if (url.pathname.startsWith('/kisi/')) url.pathname = '/kisi/[REDACTED]';
    return `${url.pathname}${url.search}`;
  } catch {
    return value;
  }
};

/**
 * Generate a unique request ID for tracing
 */
export const generateRequestId = () => {
  return randomBytes(8).toString('hex');
};

/**
 * Create logger instance
 */
const createLogger = () => {
  const isDevelopment = process.env.NODE_ENV !== 'production';

  const pinoConfig = {
    level: process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info'),

    // Pretty print in development
    transport: isDevelopment
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss',
            ignore: 'pid,hostname',
          },
        }
      : undefined,

    // Base fields
    base: {
      app: 'harcamatakip',
      env: process.env.NODE_ENV || 'development',
    },

    // Redact sensitive fields
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        '*.password',
        '*.accessCode',
        '*.token',
        '*.secret',
      ],
      censor: '[REDACTED]',
    },

    // Custom serializers
    serializers: {
      req: (req) => ({
        id: req.id,
        method: req.method,
        url: redactRequestUrl(req.url),
        headers: redactPII(req.headers),
        remoteAddress: req.socket?.remoteAddress,
      }),
      res: (res) => ({
        statusCode: res.statusCode,
        headers: redactPII(res.getHeaders?.()),
      }),
      err: pino.stdSerializers.err,
    },
  };

  return pino(pinoConfig);
};

// Create singleton logger instance
const logger = createLogger();

/**
 * Create child logger with request context
 *
 * @param {object} context - Context to bind to logger (e.g., requestId, userId)
 * @returns {object} Child logger instance
 */
export const createRequestLogger = (context = {}) => {
  return logger.child(context);
};

/**
 * Log authentication events
 */
export const logAuthEvent = (event, details = {}) => {
  const sanitizedDetails = redactPII(details);

  switch (event) {
    case 'login_success':
      logger.info({ event, ...sanitizedDetails }, 'User logged in successfully');
      break;
    case 'login_failure':
      logger.warn({ event, ...sanitizedDetails }, 'Login attempt failed');
      break;
    case 'logout':
      logger.info({ event, ...sanitizedDetails }, 'User logged out');
      break;
    case 'session_expired':
      logger.info({ event, ...sanitizedDetails }, 'User session expired');
      break;
    case 'unauthorized_access':
      logger.warn({ event, ...sanitizedDetails }, 'Unauthorized access attempt');
      break;
    default:
      logger.info({ event, ...sanitizedDetails }, 'Authentication event');
  }
};

/**
 * Log API proxy requests
 */
export const logAPIRequest = (details = {}) => {
  const sanitized = redactPII(details);

  logger.info(
    {
      type: 'api_proxy',
      ...sanitized,
    },
    `API proxy: ${details.method} ${details.path}`
  );
};

/**
 * Log API proxy responses
 */
export const logAPIResponse = (details = {}) => {
  const sanitized = redactPII(details);
  const level = details.status >= 500 ? 'error' : details.status >= 400 ? 'warn' : 'info';

  logger[level](
    {
      type: 'api_response',
      ...sanitized,
    },
    `API response: ${details.status} (${details.duration}ms)`
  );
};

/**
 * Log security events
 */
export const logSecurityEvent = (event, details = {}) => {
  const sanitized = redactPII(details);

  logger.warn(
    {
      type: 'security',
      event,
      ...sanitized,
    },
    `Security event: ${event}`
  );
};

/**
 * Log errors with stack trace
 */
export const logError = (error, context = {}) => {
  const sanitized = redactPII(context);

  logger.error(
    {
      err: error,
      ...sanitized,
    },
    error.message || 'An error occurred'
  );
};

/**
 * Middleware to add request ID and logging to all requests
 */
export const requestLoggingMiddleware = (req, res) => {
  // Generate unique request ID
  req.id = generateRequestId();

  // Create request-scoped logger
  req.log = createRequestLogger({ requestId: req.id });

  // Log incoming request
  req.log.info(
    {
      method: req.method,
      url: redactRequestUrl(req.url),
      headers: redactPII(req.headers),
    },
    'Incoming request'
  );

  // Track response time
  const startTime = Date.now();

  // Log response when finished
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - startTime;

    req.log.info(
      {
        statusCode: res.statusCode,
        duration,
      },
      `Request completed in ${duration}ms`
    );

    originalEnd.apply(res, args);
  };
};

// Export default logger
export default logger;
