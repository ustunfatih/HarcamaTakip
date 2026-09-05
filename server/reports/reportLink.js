import { createHmac, timingSafeEqual } from 'node:crypto';

const DEFAULT_TTL_SECONDS = 7 * 24 * 60 * 60;
const PATH_PATTERN = /^reports\/[A-Za-z0-9_-]{32}\.html$/;

const getSecret = () => process.env.REPORT_LINK_SECRET || '';

const getTtlSeconds = () => {
  const configured = Number.parseInt(process.env.REPORT_LINK_TTL_SECONDS || '', 10);
  if (!Number.isFinite(configured)) return DEFAULT_TTL_SECONDS;
  return Math.min(Math.max(configured, 60), 30 * 24 * 60 * 60);
};

const getBaseUrl = () => {
  const configured = process.env.REPORT_LINK_BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
  if (!configured) throw new Error('REPORT_LINK_BASE_URL or VERCEL_URL is required');

  const url = new URL(configured);
  if (url.protocol !== 'https:') {
    throw new Error('REPORT_LINK_BASE_URL must use HTTPS');
  }
  return url.origin;
};

const sign = (payload) => createHmac('sha256', getSecret()).update(payload).digest('base64url');

const encodePayload = (payload) => Buffer.from(payload).toString('base64url');

const decodePayload = (encoded) => Buffer.from(encoded, 'base64url').toString('utf8');

export const createReportLink = ({ pathname, now = Date.now() }) => {
  if (!getSecret()) throw new Error('REPORT_LINK_SECRET is required');
  if (!PATH_PATTERN.test(pathname)) throw new Error('Invalid report pathname');

  const expiresAt = Math.floor(now / 1000) + getTtlSeconds();
  const payload = `${expiresAt}.${pathname}`;
  const encodedPayload = encodePayload(payload);
  const token = `${encodedPayload}.${sign(payload)}`;
  return `${getBaseUrl()}/api/reports/view?token=${encodeURIComponent(token)}`;
};

export const verifyReportToken = (token, now = Date.now()) => {
  if (!getSecret() || typeof token !== 'string') return null;

  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;

  const encodedPayload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  let payload;
  try {
    payload = decodePayload(encodedPayload);
  } catch {
    return null;
  }

  const expectedSignature = sign(payload);
  const received = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  const match = /^(\d+)\.(reports\/[A-Za-z0-9_-]{32}\.html)$/.exec(payload);
  if (!match) return null;

  const expiresAt = Number(match[1]);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(now / 1000)) return null;

  return { pathname: match[2], expiresAt };
};

export const reportLinkTtlSeconds = getTtlSeconds;
