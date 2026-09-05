import { get } from '@vercel/blob';
import { Readable } from 'node:stream';
import { verifyReportToken } from '../../server/reports/reportLink.js';

const sendText = (res, statusCode, body, extraHeaders = {}) => {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  res.end(body);
};

const noStoreHeaders = (res) => {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
};

export default async function handler(req, res) {
  noStoreHeaders(res);

  if (req.method !== 'GET') {
    sendText(res, 405, 'Method not allowed', { Allow: 'GET' });
    return;
  }

  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const token = req.query?.token || requestUrl.searchParams.get('token');
  const verified = verifyReportToken(token);
  if (!verified) {
    sendText(res, 404, 'Not found');
    return;
  }

  try {
    const blob = await get(verified.pathname, { access: 'private' });
    if (!blob?.stream) {
      sendText(res, 404, 'Not found');
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
    if (Number.isSafeInteger(blob.size)) res.setHeader('Content-Length', String(blob.size));

    const stream = Readable.fromWeb(blob.stream);
    stream.on('error', (error) => {
      console.error('[ReportView] Private report stream failed:', error.message);
      if (!res.headersSent) sendText(res, 500, 'Internal server error');
      else res.destroy(error);
    });
    stream.pipe(res);
  } catch (error) {
    console.error('[ReportView] Private report lookup failed:', error.message);
    sendText(res, 404, 'Not found');
  }
}
