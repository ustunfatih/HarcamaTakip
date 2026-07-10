import { applyCredentialCors, handleCorsPreflight, sendJson, sendJsonError } from '../../../_shared/httpSecurity.js';
import { requireMobileSession } from '../../../../server/mobileAuth.js';
import { buildMobileReportBootstrap } from '../../../../server/mobileReportBootstrap.js';

export default async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'GET,OPTIONS' })) return;
  if (!applyCredentialCors(req, res, { methods: 'GET,OPTIONS' })) {
    sendJsonError(res, 403, 'ORIGIN_NOT_ALLOWED', 'Request origin is not allowed');
    return;
  }
  if (req.method !== 'GET') {
    sendJsonError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET is supported');
    return;
  }

  const session = requireMobileSession(req, res);
  if (!session) return;

  try {
    res.setHeader('X-Mobile-Schema-Version', '1');
    res.setHeader('Cache-Control', 'private, max-age=60, stale-while-revalidate=300');
    sendJson(res, 200, await buildMobileReportBootstrap(session));
  } catch (error) {
    sendJsonError(
      res,
      500,
      'REPORT_BOOTSTRAP_FAILED',
      error instanceof Error ? error.message : 'Mobil rapor özeti oluşturulamadı',
    );
  }
}
