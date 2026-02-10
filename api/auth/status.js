import { handleAuthStatus } from '../../server/authHandler.js';
import { applyCredentialCors, handleCorsPreflight, sendJsonError } from '../_shared/httpSecurity.js';

export default async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'GET,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'GET,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  if (req.method !== 'GET') {
    sendJsonError(res, 405, 'Method not allowed', 'Use GET for this endpoint');
    return;
  }

  try {
    handleAuthStatus(req, res);
  } catch {
    sendJsonError(res, 500, 'Internal server error', 'Unexpected error while checking auth status');
  }
}
