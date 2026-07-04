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

export function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

export function sendJsonError(res, statusCode, error, message) {
  sendJson(res, statusCode, { error, message });
}
