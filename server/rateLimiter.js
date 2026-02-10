/**
 * Rate Limiter Middleware for HarcamaTakip
 *
 * Protects against:
 * - Brute force login attempts
 * - API abuse
 * - DDoS attacks
 *
 * Features:
 * - In-memory rate limiting (suitable for single server)
 * - Configurable limits per endpoint
 * - Automatic cleanup of old entries
 * - Returns 429 with Retry-After header
 */

/**
 * Rate limit store
 * Structure: Map<clientId, Map<endpoint, { count, resetAt }>>
 */
const rateLimitStore = new Map();

/**
 * Get client identifier (IP address)
 */
const getClientId = (req) => {
  // Check for forwarded IP (behind proxy/CDN)
  const forwarded = req.headers?.['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
};

/**
 * Clean up expired rate limit entries
 * Runs periodically to prevent memory leaks
 */
const cleanup = () => {
  const now = Date.now();
  let cleaned = 0;

  for (const [clientId, endpoints] of rateLimitStore.entries()) {
    for (const [endpoint, data] of endpoints.entries()) {
      if (now >= data.resetAt) {
        endpoints.delete(endpoint);
        cleaned++;
      }
    }
    // Remove client entirely if no endpoints left
    if (endpoints.size === 0) {
      rateLimitStore.delete(clientId);
    }
  }

  if (cleaned > 0) {
    console.log(`[rateLimit] Cleaned ${cleaned} expired entries`);
  }
};

// Run cleanup every 5 minutes
setInterval(cleanup, 5 * 60 * 1000);

/**
 * Check if client is rate limited
 *
 * @param {string} clientId - Client identifier (IP)
 * @param {string} endpoint - Endpoint being accessed
 * @param {number} maxRequests - Maximum requests allowed
 * @param {number} windowMs - Time window in milliseconds
 * @returns {{ allowed: boolean, retryAfter: number }}
 */
const checkRateLimit = (clientId, endpoint, maxRequests, windowMs) => {
  const now = Date.now();

  // Get or create client's rate limit data
  if (!rateLimitStore.has(clientId)) {
    rateLimitStore.set(clientId, new Map());
  }

  const clientLimits = rateLimitStore.get(clientId);
  const endpointData = clientLimits.get(endpoint);

  // No previous requests or window expired - allow and reset
  if (!endpointData || now >= endpointData.resetAt) {
    clientLimits.set(endpoint, {
      count: 1,
      resetAt: now + windowMs,
    });
    return { allowed: true, retryAfter: 0 };
  }

  // Within window - check count
  if (endpointData.count >= maxRequests) {
    const retryAfter = Math.ceil((endpointData.resetAt - now) / 1000);
    return { allowed: false, retryAfter };
  }

  // Increment count
  endpointData.count++;
  clientLimits.set(endpoint, endpointData);
  return { allowed: true, retryAfter: 0 };
};

/**
 * Rate limiter middleware factory
 *
 * @param {object} options - Rate limit options
 * @param {number} options.maxRequests - Maximum requests per window
 * @param {number} options.windowMs - Time window in milliseconds
 * @param {string} options.message - Error message when rate limited
 * @returns {function} Middleware function
 */
export const createRateLimiter = (options = {}) => {
  const {
    maxRequests = 100,
    windowMs = 60 * 1000, // 1 minute
    message = 'Too many requests. Please try again later.',
  } = options;

  return (req, res, next) => {
    const clientId = getClientId(req);
    const endpoint = req.url;

    const { allowed, retryAfter } = checkRateLimit(
      clientId,
      endpoint,
      maxRequests,
      windowMs
    );

    if (!allowed) {
      res.statusCode = 429;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Retry-After', retryAfter.toString());
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Reset', Math.ceil(Date.now() / 1000 + retryAfter).toString());
      res.end(JSON.stringify({
        error: 'Too Many Requests',
        message,
        retryAfter,
      }));
      return;
    }

    // Add rate limit headers to response
    const clientLimits = rateLimitStore.get(clientId);
    const endpointData = clientLimits?.get(endpoint);
    if (endpointData) {
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', (maxRequests - endpointData.count).toString());
      res.setHeader('X-RateLimit-Reset', Math.ceil(endpointData.resetAt / 1000).toString());
    }

    // Call next handler
    if (next) {
      next();
    }
  };
};

/**
 * Predefined rate limiters for common scenarios
 */

// Login rate limiter: 5 attempts per 15 minutes
export const loginRateLimiter = createRateLimiter({
  maxRequests: 5,
  windowMs: 15 * 60 * 1000,
  message: 'Too many login attempts. Please try again in 15 minutes.',
});

// API rate limiter: 100 requests per minute
export const apiRateLimiter = createRateLimiter({
  maxRequests: 100,
  windowMs: 60 * 1000,
  message: 'API rate limit exceeded. Please slow down.',
});

// Strict rate limiter: 10 requests per minute (for sensitive endpoints)
export const strictRateLimiter = createRateLimiter({
  maxRequests: 10,
  windowMs: 60 * 1000,
  message: 'Rate limit exceeded. Please try again later.',
});

/**
 * Apply rate limiter to request
 * Returns true if rate limited (request handled), false otherwise
 *
 * @param {object} req - HTTP request
 * @param {object} res - HTTP response
 * @param {function} limiter - Rate limiter function
 * @returns {boolean} true if rate limited
 */
export const applyRateLimit = (req, res, limiter) => {
  let rateLimited = false;

  limiter(req, res, () => {
    rateLimited = false;
  });

  // If no next() was called, we're rate limited
  return rateLimited;
};

// Export for testing
export { checkRateLimit, getClientId, cleanup };
