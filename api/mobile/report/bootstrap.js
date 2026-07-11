import { applyCredentialCors, handleCorsPreflight, sendJson, sendJsonError } from '../../_shared/httpSecurity.js';
import { requireMobileSession } from '../../../server/mobileAuth.js';
import { buildMobileReportBootstrap, MOBILE_SCHEMA_VERSION } from '../../../server/mobileReportBootstrap.js';

export default async function handler(req, res) {
  if (handleCorsPreflight(req, res, { methods: 'GET,OPTIONS' })) {
    return;
  }

  if (!applyCredentialCors(req, res, { methods: 'GET,OPTIONS' })) {
    sendJsonError(res, 403, 'Origin not allowed', 'Request origin is not allowed');
    return;
  }

  if (req.method !== 'GET') {
    sendJsonError(res, 405, 'Method not allowed', 'Only GET is supported');
    return;
  }

  const session = requireMobileSession(req, res);
  if (!session) return;

  try {
    res.setHeader('X-Mobile-Schema-Version', String(MOBILE_SCHEMA_VERSION));
    res.setHeader('Cache-Control', 'private, max-age=60, stale-while-revalidate=300');
    sendJson(res, 200, await buildMobileReportBootstrap(session, {
      budgetId: req.query?.budgetId,
      accountId: req.query?.accountId,
      flag: req.query?.flag,
      datePreset: req.query?.datePreset,
      start: req.query?.start,
      end: req.query?.end,
    }));
  } catch (error) {
    sendJsonError(
      res,
      500,
      'Report bootstrap failed',
      error instanceof Error ? error.message : 'Mobil rapor özeti oluşturulamadı',
    );
  }
}
