function getAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS || '';
  return raw.split(',').map(origin => origin.trim()).filter(Boolean);
}

function isSameOriginRequest(req, origin) {
  if (!origin) return false;

  try {
    const requestProto = req.headers?.['x-forwarded-proto'] || (process.env.NODE_ENV === 'production' ? 'https' : 'http');
    const requestHost = req.headers?.host;
    if (!requestHost) return false;

    const requestOrigin = `${requestProto}://${requestHost}`;
    return new URL(origin).origin === requestOrigin;
  } catch {
    return false;
  }
}

export function applyCredentialCors(req, res, options = {}) {
  const origin = req.headers?.origin;
  const allowedOrigins = getAllowedOrigins();

  if (!origin) {
    return true;
  }

  const originAllowed = allowedOrigins.includes(origin) || isSameOriginRequest(req, origin);
  if (!originAllowed) {
    return false;
  }

  const methods = options.methods || 'GET,POST,OPTIONS';
  const headers = options.headers || 'Content-Type, Authorization';

  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', headers);
  res.setHeader('Vary', 'Origin');

  return true;
}

export function handleCorsPreflight(req, res, options = {}) {
  if (req.method !== 'OPTIONS') {
    return false;
  }

  const corsOk = applyCredentialCors(req, res, options);
  if (!corsOk) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return true;
  }

  res.statusCode = 204;
  res.end();
  return true;
}

/**
 * Reject state-changing browser requests that did not come from this app.
 * This is deliberately origin-based instead of login-based: the app can run
 * in its simple family/device mode without asking users to handle tokens.
 */
export function requireMutationOrigin(req) {
  const origin = req.headers?.origin;
  if (origin) {
    const allowedOrigins = getAllowedOrigins();
    return allowedOrigins.includes(origin) || isSameOriginRequest(req, origin);
  }

  const referer = req.headers?.referer || req.headers?.referrer;
  if (!referer) return false;
  try {
    const parsed = new URL(referer);
    const requestProto = req.headers?.['x-forwarded-proto'] || (process.env.NODE_ENV === 'production' ? 'https' : 'http');
    return parsed.origin === `${requestProto}://${req.headers?.host}`;
  } catch {
    return false;
  }
}

export function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

export function sendJsonError(res, statusCode, error, message) {
  sendJson(res, statusCode, { error, message });
}
