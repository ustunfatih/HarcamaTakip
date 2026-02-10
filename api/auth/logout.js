import { handleLogout } from '../../server/authHandler.js';
import { applyCredentialCors, handleCorsPreflight, sendJsonError } from '../_shared/httpSecurity.js';

export default async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'POST,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'POST,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  try {
    await handleLogout(req, res);
  } catch {
    sendJsonError(res, 500, 'Internal server error', 'Unexpected error while processing logout');
  }
}
